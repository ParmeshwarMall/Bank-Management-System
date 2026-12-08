import { appendFile } from "fs/promises";
import nodemailer from "nodemailer";

let transporter;

export const sendMail = ({ to, subject, html, text }) => {
  // Test switches: nothing leaves the machine.
  //   MAIL_DISABLED=1   drop every message
  //   MAIL_OUTBOX=file  write each message to that file (one JSON per line) so a test can read it
  if (process.env.MAIL_OUTBOX) {
    return appendFile(process.env.MAIL_OUTBOX, `${JSON.stringify({ to, subject, text })}\n`);
  }
  if (process.env.MAIL_DISABLED === "1") return Promise.resolve();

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
