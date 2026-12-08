import {
  emailShell,
  heading,
  block,
  esc,
  colors,
  supportEmail,
} from "../utils/emailLayout.js";

export { supportEmail };

// What the email says for each kind of verification.
const purposes = {
  login: {
    subject: "Your Bharat Bank login code",
    title: "Log in to your account",
    intro:
      "Use this code to finish logging in to Bharat Bank. We ask for it every time to keep your account safe.",
    ignore:
      "If you did not try to log in, someone may know your password. Please reset it as soon as you can.",
  },
  reset: {
    subject: "Your Bharat Bank password reset code",
    title: "Reset your password",
    intro:
      "Use this code to choose a new password for your Bharat Bank account.",
    ignore:
      "If you did not ask to reset your password, you can ignore this email. Your password has not been changed.",
  },
  register: {
    subject: "Verify your email for Bharat Bank",
    title: "Verify your email address",
    intro:
      "Use this code to confirm your email address while opening your Bharat Bank account.",
    ignore:
      "If you did not start opening an account, you can ignore this email. Nothing will be created.",
  },
};

// A bank employee asks for a code at the counter. The email says exactly what
// the customer is authorising, so a code for one thing cannot be passed off as another.
const ignoreStaff =
  "If you did not ask a bank employee for this, do not share the code and contact the bank straight away.";
for (const [name, subject, title] of [
  ["staff-withdraw", "Code to authorise a withdrawal", "Authorise a withdrawal"],
  ["staff-transfer", "Code to authorise a transfer", "Authorise a transfer"],
  ["staff-close", "Code to authorise closing your account", "Authorise closing your account"],
  ["staff-update", "Code to authorise changing your details", "Authorise a change to your details"],
]) {
  purposes[name] = {
    subject,
    title,
    intro: (d) =>
      `A bank employee has asked to ${d.summary}. Give this code to them only if you are at the bank and asked for this yourself.`,
    ignore: ignoreStaff,
  };
}

export const otpEmail = (purpose, otp, details = {}) => {
  const base = purposes[purpose] ?? purposes.login;
  const p = { ...base, intro: typeof base.intro === "function" ? base.intro(details) : base.intro };
  const code = esc(otp);

  const body =
    heading(p.title, esc(p.intro)) +
    block(
      `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:#eef2fa;border:1px solid ${colors.line};border-radius:8px;">
        <tr>
          <td align="center" style="padding:20px 12px 6px 12px;font-size:13px;color:${colors.muted};">Your verification code</td>
        </tr>
        <tr>
          <td align="center" style="padding:0 12px 6px 12px;font-size:38px;font-weight:bold;letter-spacing:10px;color:${colors.navy};font-family:'Courier New',Courier,monospace;">${code}</td>
        </tr>
        <tr>
          <td align="center" style="padding:0 12px 20px 12px;font-size:13px;color:${colors.muted};">Valid for 10 minutes. Works once.</td>
        </tr>
      </table>`,
      "24px 32px"
    ) +
    block(
      `<p style="margin:0 0 16px 0;padding:12px 14px;background:#fff6ea;border-left:4px solid ${colors.saffron};font-size:14px;line-height:1.55;color:${colors.ink};">
        <strong>Never share this code.</strong> Bharat Bank staff will never ask you for it, by phone, email or message.
      </p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:${colors.muted};">${esc(p.ignore)}</p>`,
      "0 32px 8px 32px"
    );

  const html = emailShell({
    title: p.title,
    preview: `Your Bharat Bank code is ${otp}. It expires in 10 minutes.`,
    body,
  });

  const text = [
    p.title,
    "",
    p.intro,
    "",
    `Your verification code: ${otp}`,
    "It is valid for 10 minutes and works once.",
    "",
    "Never share this code. Bharat Bank staff will never ask you for it.",
    p.ignore,
    "",
    `Questions? Write to ${supportEmail}.`,
  ].join("\n");

  return { subject: p.subject, html, text };
};
