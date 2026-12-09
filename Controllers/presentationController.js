import { sendDownload } from "../Config/sendPayload.js";
import pptxgen from "pptxgenjs";

const templateThemes = {
  modern: {
    name: "Modern Gradient",
    bg: "0B0F19",
    cardBg: "161F30",
    cardBorder: "2A3B5C",
    titleColor: "FFFFFF",
    textColor: "CBD5E1",
    mutedColor: "94A3B8",
    accentColor: "8B5CF6", // Purple
    secondaryAccent: "06B6D4", // Cyan
    bulletColor: "A78BFA",
    badgeBg: "2E1065",
    badgeColor: "C4B5FD",
    fontFace: "Calibri",
  },
  corporate: {
    name: "Corporate Executive",
    bg: "0F172A",
    cardBg: "1E293B",
    cardBorder: "334155",
    titleColor: "FFFFFF",
    textColor: "E2E8F0",
    mutedColor: "94A3B8",
    accentColor: "2563EB", // Royal Blue
    secondaryAccent: "F59E0B", // Gold
    bulletColor: "60A5FA",
    badgeBg: "1E3A8A",
    badgeColor: "93C5FD",
    fontFace: "Arial",
  },
  minimal: {
    name: "Minimal Clean",
    bg: "F8FAFC",
    cardBg: "FFFFFF",
    cardBorder: "E2E8F0",
    titleColor: "0F172A",
    textColor: "334155",
    mutedColor: "64748B",
    accentColor: "0284C7", // Slate Cyan
    secondaryAccent: "475569",
    bulletColor: "0284C7",
    badgeBg: "E0F2FE",
    badgeColor: "0369A1",
    fontFace: "Segoe UI",
  },
  creative: {
    name: "Creative Vibrant",
    bg: "18122B",
    cardBg: "261942",
    cardBorder: "442D6B",
    titleColor: "FFFFFF",
    textColor: "F1F5F9",
    mutedColor: "D8B4FE",
    accentColor: "F43F5E", // Rose
    secondaryAccent: "F59E0B", // Amber
    bulletColor: "FB7185",
    badgeBg: "4C0519",
    badgeColor: "FDA4AF",
    fontFace: "Calibri",
  },
  emerald: {
    name: "Emerald Tech",
    bg: "061E14",
    cardBg: "0B2E20",
    cardBorder: "164E35",
    titleColor: "FFFFFF",
    textColor: "D1FAE5",
    mutedColor: "6EE7B7",
    accentColor: "10B981", // Emerald
    secondaryAccent: "34D399", // Mint
    bulletColor: "34D399",
    badgeBg: "022C22",
    badgeColor: "6EE7B7",
    fontFace: "Calibri",
  },
};

export const generatePptx = async (req, res) => {
  try {
    const { slides, templateId, topic } = req.body || {};

    if (!Array.isArray(slides) || slides.length === 0 || slides.length > 100 ||
        slides.some((slide) => !slide || typeof slide !== "object" || Array.isArray(slide) ||
          ["badge", "title", "subtitle", "description", "author", "footerText", "highlight"].some(
            (key) => slide[key] != null && typeof slide[key] !== "string"
          ) || (slide.bulletPoints != null && (!Array.isArray(slide.bulletPoints) ||
            slide.bulletPoints.some((point) => typeof point !== "string")))) ||
        (topic != null && typeof topic !== "string")) {
      return res.status(400).json({ success: false, message: "No slide content provided" });
    }

    const themeKey = typeof templateId === "string" && Object.hasOwn(templateThemes, templateId) ? templateId : "modern";
    const theme = templateThemes[themeKey];

    const pres = new pptxgen();
    // Standard modern PowerPoint widescreen dimensions (13.333" x 7.5")
    pres.defineLayout({ name: "PPT_16x9", width: 13.333, height: 7.5 });
    pres.layout = "PPT_16x9";
    pres.author = "Nexora AI Presentation Studio";
    pres.company = "Nexora AI";
    pres.title = topic || (slides[0]?.title) || "Presentation";

    slides.forEach((slideData, index) => {
      const slide = pres.addSlide();
      slide.background = { color: theme.bg };

      const isFirst = index === 0;
      const isLast = index === slides.length - 1;

      if (isFirst) {
        // ─── TITLE / HERO SLIDE ──────────────────────────────
        // Top decorative accent pill
        slide.addShape(pres.ShapeType.rect, {
          x: 0.8,
          y: 0.8,
          w: 2.4,
          h: 0.36,
          fill: { color: theme.badgeBg },
          line: { color: theme.accentColor, width: 1 },
        });

        slide.addText(slideData.badge || "EXECUTIVE PRESENTATION", {
          x: 0.8,
          y: 0.8,
          w: 2.4,
          h: 0.36,
          fontSize: 10,
          bold: true,
          color: theme.badgeColor,
          fontFace: theme.fontFace,
          align: "center",
          valign: "middle",
        });

        // Main Title
        slide.addText(slideData.title || topic || "Presentation Title", {
          x: 0.8,
          y: 1.5,
          w: 11.7,
          h: 1.6,
          fontSize: 36,
          bold: true,
          color: theme.titleColor,
          fontFace: theme.fontFace,
          valign: "top",
        });

        // Subtitle / Overview
        if (slideData.subtitle || slideData.description) {
          slide.addText(slideData.subtitle || slideData.description, {
            x: 0.8,
            y: 3.3,
            w: 11.7,
            h: 1.2,
            fontSize: 18,
            color: theme.mutedColor,
            fontFace: theme.fontFace,
            valign: "top",
          });
        }

        // Meta Card at Bottom
        slide.addShape(pres.ShapeType.roundRect, {
          x: 0.8,
          y: 5.2,
          w: 11.7,
          h: 0.9,
          rectRadius: 0.1,
          fill: { color: theme.cardBg },
          line: { color: theme.cardBorder, width: 1 },
        });

        const authorText = slideData.author || "Created with Nexora AI";
        const dateText = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        slide.addText(`Presented by: ${authorText}   •   Date: ${dateText}   •   Design: ${theme.name}`, {
          x: 1.1,
          y: 5.2,
          w: 11.1,
          h: 0.9,
          fontSize: 12,
          color: theme.textColor,
          fontFace: theme.fontFace,
          valign: "middle",
        });
      } else if (isLast) {
        // ─── CONCLUSION / FINAL SLIDE ────────────────────────
        // Category Badge
        slide.addShape(pres.ShapeType.roundRect, {
          x: 0.8,
          y: 0.65,
          w: 2.0,
          h: 0.35,
          rectRadius: 0.1,
          fill: { color: theme.badgeBg },
          line: { color: theme.accentColor, width: 1 },
        });
        slide.addText(slideData.badge || "CONCLUSION", {
          x: 0.8,
          y: 0.65,
          w: 2.0,
          h: 0.35,
          fontSize: 10,
          bold: true,
          color: theme.badgeColor,
          fontFace: theme.fontFace,
          align: "center",
          valign: "middle",
        });

        // Slide Title
        slide.addText(slideData.title || "Key Takeaways & Next Steps", {
          x: 0.8,
          y: 1.15,
          w: 11.7,
          h: 0.75,
          fontSize: 26,
          bold: true,
          color: theme.titleColor,
          fontFace: theme.fontFace,
        });

        // Summary Bullets Box
        slide.addShape(pres.ShapeType.roundRect, {
          x: 0.8,
          y: 2.2,
          w: 11.7,
          h: 2.8,
          rectRadius: 0.12,
          fill: { color: theme.cardBg },
          line: { color: theme.cardBorder, width: 1 },
        });

        const bullets = Array.isArray(slideData.bulletPoints) && slideData.bulletPoints.length > 0
          ? slideData.bulletPoints
          : [
              "Summarized strategic objectives and high-impact deliverables.",
              "Established clear roadmap for cross-functional alignment.",
              "Ready to commence milestone execution according to schedule.",
            ];

        const textRuns = bullets.map((pt) => ({
          text: `  ${pt}\n`,
          options: {
            bullet: { type: "number", color: theme.bulletColor },
            fontSize: 14,
            color: theme.textColor,
            fontFace: theme.fontFace,
            lineSpacing: 26,
          },
        }));

        slide.addText(textRuns, {
          x: 1.1,
          y: 2.4,
          w: 11.1,
          h: 2.4,
          valign: "top",
        });

        // Call to action / Thank you banner
        slide.addShape(pres.ShapeType.roundRect, {
          x: 0.8,
          y: 5.3,
          w: 11.7,
          h: 1.1,
          rectRadius: 0.12,
          fill: { color: theme.accentColor },
        });

        slide.addText(slideData.footerText || "Thank you! Open for Questions & Discussion.", {
          x: 1.1,
          y: 5.3,
          w: 11.1,
          h: 1.1,
          fontSize: 16,
          bold: true,
          color: "FFFFFF",
          fontFace: theme.fontFace,
          align: "center",
          valign: "middle",
        });
      } else {
        // ─── STANDARD CONTENT SLIDES ─────────────────────────
        // Category Badge
        slide.addShape(pres.ShapeType.roundRect, {
          x: 0.8,
          y: 0.65,
          w: 2.2,
          h: 0.35,
          rectRadius: 0.1,
          fill: { color: theme.badgeBg },
          line: { color: theme.accentColor, width: 1 },
        });
        slide.addText(slideData.badge || `PILLAR 0${index}`, {
          x: 0.8,
          y: 0.65,
          w: 2.2,
          h: 0.35,
          fontSize: 10,
          bold: true,
          color: theme.badgeColor,
          fontFace: theme.fontFace,
          align: "center",
          valign: "middle",
        });

        // Slide Number Pill
        slide.addText(`Slide ${index + 1} of ${slides.length}`, {
          x: 10.5,
          y: 0.65,
          w: 2.0,
          h: 0.35,
          fontSize: 10,
          color: theme.mutedColor,
          fontFace: theme.fontFace,
          align: "right",
        });

        // Slide Title
        slide.addText(slideData.title || `Section ${index + 1}`, {
          x: 0.8,
          y: 1.15,
          w: 11.7,
          h: 0.75,
          fontSize: 26,
          bold: true,
          color: theme.titleColor,
          fontFace: theme.fontFace,
        });

        // Overview / Description paragraph
        if (slideData.description) {
          slide.addText(slideData.description, {
            x: 0.8,
            y: 1.95,
            w: 11.7,
            h: 0.55,
            fontSize: 13,
            color: theme.mutedColor,
            fontFace: theme.fontFace,
          });
        }

        const startY = slideData.description ? 2.65 : 2.2;
        const mainCardHeight = slideData.description ? 3.85 : 4.3;

        // Main Points Card (Left)
        slide.addShape(pres.ShapeType.roundRect, {
          x: 0.8,
          y: startY,
          w: 7.8,
          h: mainCardHeight,
          rectRadius: 0.12,
          fill: { color: theme.cardBg },
          line: { color: theme.cardBorder, width: 1 },
        });

        // Bullets inside main card
        const bullets = Array.isArray(slideData.bulletPoints) && slideData.bulletPoints.length > 0
          ? slideData.bulletPoints
          : [
              "Key operational component delivering measurable results.",
              "Strategic alignment with core performance indicators.",
              "Continuous optimization through intelligent analytics.",
            ];

        const textRuns = bullets.map((pt) => ({
          text: `  ${pt}\n`,
          options: {
            bullet: { type: "round", color: theme.bulletColor },
            fontSize: 13,
            color: theme.textColor,
            fontFace: theme.fontFace,
            lineSpacing: 22,
          },
        }));

        slide.addText(textRuns, {
          x: 1.1,
          y: startY + 0.25,
          w: 7.2,
          h: mainCardHeight - 0.5,
          valign: "top",
        });

        // Right side Accent / Highlight Card (Safely inside right margin: 8.9 + 3.6 = 12.5 < 13.333)
        slide.addShape(pres.ShapeType.roundRect, {
          x: 8.9,
          y: startY,
          w: 3.6,
          h: mainCardHeight,
          rectRadius: 0.12,
          fill: { color: theme.cardBg },
          line: { color: theme.accentColor, width: 1 },
        });

        // Right side header
        slide.addText("KEY INSIGHT", {
          x: 9.15,
          y: startY + 0.3,
          w: 3.1,
          h: 0.3,
          fontSize: 10,
          bold: true,
          color: theme.accentColor,
          fontFace: theme.fontFace,
        });

        const highlightText = slideData.highlight || (
          slideData.metric
            ? `${slideData.metric.value} - ${slideData.metric.label}`
            : "Strategic focus on efficiency and long-term scalability ensures sustainable growth."
        );

        slide.addText(highlightText, {
          x: 9.15,
          y: startY + 0.75,
          w: 3.1,
          h: mainCardHeight - 0.9,
          fontSize: 13,
          color: theme.textColor,
          fontFace: theme.fontFace,
          valign: "top",
        });
      }

      // Slide Footer (on all slides at y: 6.9, comfortably within 7.5 height)
      slide.addText("Nexora AI Presentation Studio", {
        x: 0.8,
        y: 6.9,
        w: 5.0,
        h: 0.3,
        fontSize: 9,
        color: theme.mutedColor,
        fontFace: theme.fontFace,
      });

      slide.addText(`${index + 1}`, {
        x: 10.5,
        y: 6.9,
        w: 2.0,
        h: 0.3,
        fontSize: 9,
        color: theme.mutedColor,
        fontFace: theme.fontFace,
        align: "right",
      });
    });

    const pptxBuffer = await pres.write({ outputType: "nodebuffer" });
    const safeTitle = (topic || "presentation").replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `${safeTitle}.pptx`;

    await sendDownload(res, pptxBuffer, "application/vnd.openxmlformats-officedocument.presentationml.presentation", filename);
  } catch (error) {
    console.error("PPTX generation error:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to generate PPTX" });
  }
};
