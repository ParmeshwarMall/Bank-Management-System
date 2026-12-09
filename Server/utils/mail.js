import { appendFile } from "fs/promises";
import nodemailer from "nodemailer";

let transporter;

// Hosts like Render's free plan block SMTP ports, so mail goes over HTTPS instead.
// EMAIL_USER must be a sender address verified in the Brevo account.
const sendWithBrevo = async ({ to, subject, html, text }) => {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Bharat Bank", email: process.env.EMAIL_USER },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });
  if (!res.ok) throw new Error(`Brevo rejected the mail (${res.status}): ${await res.text()}`);
};

export const sendMail = ({ to, subject, html, text }) => {
  // Test switches: nothing leaves the machine.
  //   MAIL_DISABLED=1   drop every message
  //   MAIL_OUTBOX=file  write each message to that file (one JSON per line) so a test can read it
  if (process.env.MAIL_OUTBOX) {
    return appendFile(process.env.MAIL_OUTBOX, `${JSON.stringify({ to, subject, text })}\n`);
  }
  if (process.env.MAIL_DISABLED === "1") return Promise.resolve();

  if (process.env.BREVO_API_KEY) return sendWithBrevo({ to, subject, html, text });

  transporter ??= nodemailer.createTransport({
    service: "gmail",
    secure: true,
    port: 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
  return transporter.sendMail({
    from: `"Bharat Bank" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
    text,
  });
};
