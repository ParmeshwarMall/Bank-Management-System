import nodemailer from "nodemailer";

let transporter;

export const sendMail = ({ to, subject, html, text }) => {
  // MAIL_DISABLED=1 is for automated tests: nothing leaves the machine.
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
