import nodemailer from "nodemailer";

// Create reusable transporter
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.Gmailuser,
        pass: process.env.Gmailpassword,
    },
});

// Reusable sendEmail function
const sendEmail = async ({ to, subject, html }) => {
    const mailOptions = {
        from: `"Nexora AI" <${process.env.Gmailuser}>`,
        to,
        subject,
        html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent: ${info.messageId}`);
    return info;
};

export default sendEmail;
