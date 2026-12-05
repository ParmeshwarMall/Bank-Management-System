import nodemailer from "nodemailer";

let transporter;

export const sendMail = ({ to, subject, html, text }) => {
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
