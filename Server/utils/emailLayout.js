// Shared frame for every email Bharat Bank sends (OTP, welcome, statement).
// Built with tables and inline styles because email apps ignore most modern CSS
// (no flexbox, no web fonts, no external stylesheets).

export const supportEmail = "bharat.bank2021@gmail.com";

export const colors = {
  navy: "#0a1f44",
  saffron: "#f08000",
  ink: "#16233b",
  muted: "#55627a",
  line: "#d9e0ee",
  green: "#0e5f06",
  red: "#8f1d14",
};

// Anything that came from a user (name, username...) must be escaped before it goes into HTML.
export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );

// Whole rupees show without decimals; anything with paise always shows two (Rs. 2.50).
export const rupees = (n) => {
  const digits = Number(n) % 1 === 0 ? 0 : 2;
  return `Rs. ${Number(n).toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: 2,
  })}`;
};

// Where the customer logs in (first allowed origin), or "" when it is not configured.
export const loginUrl = () =>
  (process.env.CLIENT_ORIGIN || "").split(",")[0].trim();

// A call-to-action button that survives email clients.
export const button = (href, label) => `
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 0 0;">
    <tr>
      <td style="background:${colors.navy};border-radius:6px;">
        <a href="${esc(href)}" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">${esc(label)}</a>
      </td>
    </tr>
  </table>`;

// `body` is trusted HTML built by the caller (escape user values with esc()).
export const emailShell = ({ title, preview, body, maxWidth = 560 }) => {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,Helvetica,sans-serif;color:${colors.ink};">
  <!-- preview text shown next to the subject in the inbox -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f6f9;">${esc(preview)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f4f6f9;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:${maxWidth}px;background:#ffffff;border:1px solid ${colors.line};border-radius:8px;">
          <tr>
            <td style="padding:22px 32px;background:${colors.navy};border-radius:8px 8px 0 0;border-bottom:3px solid #ff9933;">
              <span style="font-size:22px;font-weight:bold;color:#ffffff;letter-spacing:-0.3px;">Bharat<span style="color:#ff9933;">Bank</span></span>
            </td>
          </tr>
          ${body}
          <tr>
            <td style="padding:28px 32px 32px 32px;">
              <p style="margin:0;padding-top:20px;border-top:1px solid ${colors.line};font-size:13px;line-height:1.6;color:${colors.muted};">
                Questions? Write to <a href="mailto:${supportEmail}" style="color:#2f6fed;text-decoration:none;">${supportEmail}</a>.<br>
                &copy; ${year} Bharat Bank. This is an automated message, so please do not reply to it.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

// Standard blocks used inside `body`.
export const heading = (title, intro) => `
          <tr>
            <td style="padding:32px 32px 8px 32px;">
              <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:${colors.navy};">${esc(title)}</h1>
              ${intro ? `<p style="margin:0;font-size:16px;line-height:1.6;color:${colors.muted};">${intro}</p>` : ""}
            </td>
          </tr>`;

export const block = (inner, padding = "16px 32px 8px 32px") => `
          <tr>
            <td style="padding:${padding};">${inner}</td>
          </tr>`;
