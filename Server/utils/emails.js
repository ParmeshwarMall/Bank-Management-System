import {
  emailShell,
  heading,
  block,
  button,
  esc,
  rupees,
  loginUrl,
  colors,
  supportEmail,
} from "./emailLayout.js";

// One label/value row in a small details table.
const detailRow = (label, value) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid ${colors.line};font-size:14px;color:${colors.muted};width:40%;">${esc(label)}</td>
          <td style="padding:10px 0;border-bottom:1px solid ${colors.line};font-size:15px;font-weight:bold;color:${colors.ink};">${esc(value)}</td>
        </tr>`;

// Sent when an account has been opened.
export const welcomeEmail = ({ name, username, accountNo, acctype, balance }) => {
  const url = loginUrl();

  const body =
    heading(
      `Welcome to Bharat Bank, ${name}`,
      "Your account is open and ready to use. Here are your details."
    ) +
    block(
      `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid ${colors.navy};">
        ${detailRow("Account number", accountNo)}
        ${detailRow("Username", username)}
        ${detailRow("Account type", acctype || "Not selected")}
        ${detailRow("Opening balance", rupees(balance))}
      </table>`,
      "20px 32px 8px 32px"
    ) +
    block(
      `<p style="margin:0 0 8px 0;font-size:15px;font-weight:bold;color:${colors.navy};">What you can do now</p>
      <ul style="margin:0 0 16px 0;padding-left:20px;font-size:15px;line-height:1.7;color:${colors.muted};">
        <li>Log in with your username and password. We email you a 6-digit code each time.</li>
        <li>Send money to another Bharat Bank account by username.</li>
        <li>View your statement, download it as a PDF or have it emailed to you.</li>
      </ul>
      ${url ? button(url, "Log in to your account") : ""}`,
      "16px 32px 8px 32px"
    ) +
    block(
      `<p style="margin:0;padding:12px 14px;background:#fff6ea;border-left:4px solid ${colors.saffron};font-size:14px;line-height:1.55;color:${colors.ink};">
        <strong>Keep your password private.</strong> Bharat Bank staff will never ask you for your password or login code.
      </p>`,
      "16px 32px 0 32px"
    );

  const html = emailShell({
    title: "Welcome to Bharat Bank",
    preview: "Your Bharat Bank account is open.",
    body,
  });

  const text = [
    `Welcome to Bharat Bank, ${name}`,
    "",
    "Your account is open and ready to use.",
    "",
    `Account number: ${accountNo}`,
    `Username: ${username}`,
    `Account type: ${acctype || "Not selected"}`,
    `Opening balance: ${rupees(balance)}`,
    "",
    "You can log in with your username and password (we email a 6-digit code each time), send money, and view or download your statement.",
    url ? `Log in: ${url}` : "",
    "",
    "Keep your password private. Bharat Bank staff will never ask you for it or for your login code.",
    "",
    `Questions? Write to ${supportEmail}.`,
  ]
    .filter((line, i, arr) => line !== "" || arr[i - 1] !== "")
    .join("\n");

  return { subject: "Welcome to Bharat Bank", html, text };
};

const MAX_ROWS = 50;

// Sent when a customer (or the bank on their behalf) asks for the statement by email.
export const statementEmail = ({ name, username, accountNo, balance, transactions }) => {
  // newest first (dates are stored as YYYY-MM-DD and HH:MM:SS, so they sort as text)
  const sorted = [...transactions].sort((a, b) =>
    `${b.transdate} ${b.transtime}`.localeCompare(`${a.transdate} ${a.transtime}`)
  );
  const shown = sorted.slice(0, MAX_ROWS);
  const generated = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const rows = shown
    .map((t) => {
      const credit = t.mode === "Credit";
      const detail = [t.type, t.counterparty && `${credit ? "from" : "to"} ${t.counterparty}`, t.remarks]
        .filter(Boolean)
        .join(" · ");
      const cell = `padding:10px 6px;border-bottom:1px solid ${colors.line};font-size:13px;`;
      return `
        <tr>
          <td style="${cell}color:${colors.ink};white-space:nowrap;">${esc(t.transdate)}<br><span style="color:${colors.muted};">${esc(t.transtime)}</span></td>
          <td style="${cell}color:${colors.ink};">${esc(detail || t.mode)}</td>
          <td align="right" style="${cell}font-weight:bold;color:${credit ? colors.green : colors.red};white-space:nowrap;">${credit ? "+" : "-"}${esc(rupees(t.amount))}</td>
          <td align="right" style="${cell}color:${colors.muted};white-space:nowrap;">${t.balanceAfter == null ? "" : esc(rupees(t.balanceAfter))}</td>
        </tr>`;
    })
    .join("");

  const table = shown.length
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid ${colors.navy};">
        <tr style="background:#f1f4fa;">
          <th align="left" style="padding:10px 6px;font-size:12px;color:${colors.muted};">Date</th>
          <th align="left" style="padding:10px 6px;font-size:12px;color:${colors.muted};">Details</th>
          <th align="right" style="padding:10px 6px;font-size:12px;color:${colors.muted};">Amount</th>
          <th align="right" style="padding:10px 6px;font-size:12px;color:${colors.muted};">Balance</th>
        </tr>${rows}
      </table>`
    : `<p style="margin:0;padding:20px 0;font-size:15px;color:${colors.muted};">There are no transactions on this account yet.</p>`;

  const note =
    sorted.length > shown.length
      ? `<p style="margin:12px 0 0 0;font-size:13px;color:${colors.muted};">Showing the latest ${shown.length} of ${sorted.length} transactions. Download the full statement as a PDF from your account.</p>`
      : "";

  const body =
    heading(
      "Your transaction history",
      `Hello ${esc(name)}, here is the statement for account <strong>${esc(accountNo)}</strong> (${esc(username)}) as of ${esc(generated)}.`
    ) +
    block(
      `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#eef2fa;border:1px solid ${colors.line};border-radius:8px;">
        <tr>
          <td style="padding:16px 20px;font-size:13px;color:${colors.muted};">Current balance<br>
            <span style="font-size:26px;font-weight:bold;color:${colors.navy};">${esc(rupees(balance))}</span>
          </td>
          <td align="right" style="padding:16px 20px;font-size:13px;color:${colors.muted};">Transactions<br>
            <span style="font-size:26px;font-weight:bold;color:${colors.navy};">${sorted.length}</span>
          </td>
        </tr>
      </table>`,
      "20px 32px 8px 32px"
    ) +
    block(table + note, "16px 16px 8px 16px") +
    block(
      `<p style="margin:0;font-size:13px;line-height:1.6;color:${colors.muted};">Do you not recognise a transaction? Write to us straight away at ${supportEmail}.</p>`,
      "16px 32px 0 32px"
    );

  const html = emailShell({
    title: "Your transaction history",
    preview: `Statement for ${username}: ${sorted.length} transactions, balance ${rupees(balance)}.`,
    body,
    maxWidth: 640,
  });

  const text = [
    `Transaction history for account ${accountNo} (${username}), ${generated}`,
    `Current balance: ${rupees(balance)}`,
    `Transactions: ${sorted.length}`,
    "",
    ...shown.map(
      (t) =>
        `${t.transdate} ${t.transtime}  ${t.mode.padEnd(6)}  ${rupees(t.amount)}` +
        (t.balanceAfter == null ? "" : `  (balance ${rupees(t.balanceAfter)})`)
    ),
    sorted.length > shown.length
      ? `\nShowing the latest ${shown.length} of ${sorted.length}.`
      : "",
    "",
    `Do you not recognise a transaction? Write to ${supportEmail}.`,
  ].join("\n");

  return { subject: "Your Bharat Bank statement", html, text };
};
