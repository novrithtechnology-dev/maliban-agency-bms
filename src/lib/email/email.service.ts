import nodemailer from "nodemailer";

const smtpHost = process.env.SMTP_HOST;
const smtpPort = Number(process.env.SMTP_PORT || 465);
const smtpUser = process.env.SMTP_USER;
const smtpPassword = process.env.SMTP_PASSWORD;
const emailFrom = process.env.EMAIL_FROM;

function createTransporter() {
  if (!smtpHost || !smtpUser || !smtpPassword || !emailFrom) {
    throw new Error("Email service configuration is missing.");
  }

  return nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPassword,
    },
  });
}

export async function sendEmail(data: {
  to: string;
  subject: string;
  html: string;
}) {
  try {
    const transporter = createTransporter();

    await transporter.sendMail({
      from: emailFrom,
      to: data.to,
      subject: data.subject,
      html: data.html,
    });
  } catch (error) {
    console.error("Email delivery failed:", error);
    throw new Error("Unable to send email.");
  }
}