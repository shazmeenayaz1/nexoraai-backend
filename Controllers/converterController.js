import mammoth from "mammoth";
import PDFDocument from "pdfkit";
import { sendDownload } from "../Config/sendPayload.js";
import { Document, Paragraph, TextRun, HeadingLevel, Packer } from "docx";

// ─── Word to PDF ────────────────────────────────────────────
export const wordToPdf = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const buffer = req.file.buffer;

    // Extract raw text from .docx using mammoth
    let text;
    try {
      ({ value: text } = await mammoth.extractRawText({ buffer }));
    } catch {
      return res.status(400).json({ success: false, message: "Upload a readable .docx Word document." });
    }

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ success: false, message: "No readable text content found in document" });
    }

    // Create PDF using pdfkit
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => {
      const pdfBuffer = Buffer.concat(chunks);
      const filename = req.file.originalname.replace(/\.(docx|doc)$/i, "") + "_converted.pdf";

      sendDownload(res, pdfBuffer, "application/pdf", filename);
    });

    // Title
    const baseName = req.file.originalname.replace(/\.(docx|doc)$/i, "").replace(/_/g, " ");
    doc.fontSize(20).font("Helvetica-Bold").text(baseName, { align: "left" });
    doc.moveDown(0.3);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#ccccdd");
    doc.moveDown(0.8);

    // Body paragraphs
    doc.fontSize(11).font("Helvetica").fillColor("#1a1a1a");
    const paragraphs = text.split("\n").filter((p) => p.trim().length > 0);

    paragraphs.forEach((para) => {
      doc.text(para.trim(), { align: "left", lineGap: 4 });
      doc.moveDown(0.4);
    });

    doc.end();
  } catch (error) {
    console.error("Word to PDF conversion error:", error.code || error.name);
    res.status(500).json({ success: false, message: "Conversion failed. Please try again." });
  }
};

// ─── PDF to Word ────────────────────────────────────────────
export const pdfToWord = async (req, res) => {
  let parser = null;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    const buffer = req.file.buffer;
    if (!buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"))) {
      return res.status(400).json({ success: false, message: "Upload a valid PDF document." });
    }

    // Extract text from PDF using pdf-parse v2 PDFParse class
    const { PDFParse } = await import("pdf-parse");
    parser = new PDFParse({ data: buffer });
    const data = await parser.getText();
    await parser.destroy();
    parser = null;

    const rawText = data?.text || "";
    // Clean out potential page markers added by pdf-parse (e.g. "-- 1 of 1 --")
    const cleanText = rawText
      .split(/\r?\n/)
      .filter((line) => !line.match(/^--\s*\d+\s+of\s+\d+\s*--$/i))
      .join("\n");

    if (!cleanText.trim()) {
      return res.status(400).json({ 
        success: false, 
        message: "PDF contains no readable text (it may be scanned or an image)." 
      });
    }

    const baseName = req.file.originalname.replace(/\.pdf$/i, "").replace(/_/g, " ");

    // Split into paragraphs
    const paragraphs = cleanText
      .split(/\r?\n/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const docChildren = [];

    // Title heading
    docChildren.push(
      new Paragraph({
        text: baseName,
        heading: HeadingLevel.TITLE,
        spacing: { after: 240 },
      })
    );

    // Body paragraphs
    paragraphs.forEach((paraText) => {
      // Filter non-printable ASCII control characters
      const sanitized = paraText.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
      if (sanitized) {
        docChildren.push(
          new Paragraph({
            children: [
              new TextRun({
                text: sanitized,
                font: "Calibri",
                size: 24, // 12pt
                color: "222222",
              }),
            ],
            spacing: { after: 120, line: 280 },
          })
        );
      }
    });

    // Build DOCX document
    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
            },
          },
          children: docChildren,
        },
      ],
    });

    // Pack to buffer and send
    const docxBuffer = await Packer.toBuffer(doc);
    const filename = req.file.originalname.replace(/\.pdf$/i, "") + "_converted.docx";

    sendDownload(res, docxBuffer, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", filename);
  } catch (error) {
    if (parser) {
      try {
        await parser.destroy();
      } catch (_) {}
    }
    if (["InvalidPDFException", "PasswordException", "FormatError"].includes(error.name)) {
      return res.status(400).json({ success: false, message: "Upload a readable PDF without password protection." });
    }
    console.error("PDF to Word conversion error:", error.code || error.name);
    res.status(500).json({ success: false, message: "Conversion failed. Please try again." });
  }
};

// ─── Images to PDF ──────────────────────────────────────────
export const imageToPdf = async (req, res) => {
  try {
    let files = [];
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      files = req.files;
    } else if (req.file) {
      files = [req.file];
    }

    if (files.length === 0) {
      return res.status(400).json({ success: false, message: "No images provided. Please upload at least one image." });
    }
    if (files.reduce((total, file) => total + file.size, 0) > 100 * 1024 * 1024) {
      return res.status(413).json({ success: false, message: "Choose images totaling 100 MiB or less." });
    }

    const { default: sharp } = await import("sharp");
    const doc = new PDFDocument({ autoFirstPage: false, margin: 0 });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => {
      const pdfBuffer = Buffer.concat(chunks);
      const filename =
        files.length === 1
          ? files[0].originalname.replace(/\.[^/.]+$/, "") + "_converted.pdf"
          : "images_converted.pdf";

      sendDownload(res, pdfBuffer, "application/pdf", filename);
    });

    for (const file of files) {
      // Process with sharp: auto-orient via EXIF, convert to standard PNG buffer
      let image;
      try {
        image = await sharp(file.buffer, { limitInputPixels: 64_000_000 })
          .rotate().png().toBuffer({ resolveWithObject: true });
      } catch {
        doc.destroy();
        return res.status(400).json({
          success: false, message: "Each file must be a readable image with at most 64 megapixels.",
        });
      }
      const { data: pngBuffer, info: { width: imgWidth, height: imgHeight } } = image;

      // Full Page Cover: Zero margins, edge-to-edge
      const isLandscape = imgWidth > imgHeight;
      const a4Width = isLandscape ? 841.89 : 595.28;
      const a4Height = isLandscape ? 595.28 : 841.89;

      // If aspect ratio is close to standard A4 (within 12%), snap to exact A4
      const imgRatio = imgWidth / imgHeight;
      const a4Ratio = a4Width / a4Height;
      const ratioDiff = Math.abs(imgRatio - a4Ratio);

      let pageWidth, pageHeight;
      if (ratioDiff < 0.12) {
        pageWidth = a4Width;
        pageHeight = a4Height;
      } else {
        pageWidth = a4Width;
        pageHeight = (imgHeight / imgWidth) * a4Width;
      }

      // Add page with 0 margin so the image covers 100% of the page
      doc.addPage({
        size: [pageWidth, pageHeight],
        margin: 0,
      });

      doc.image(pngBuffer, 0, 0, {
        width: pageWidth,
        height: pageHeight,
      });
    }

    doc.end();
  } catch (error) {
    console.error("Image to PDF conversion error:", error.code || error.name);
    res.status(500).json({ success: false, message: "Failed to convert images to PDF. Please try again." });
  }
};

