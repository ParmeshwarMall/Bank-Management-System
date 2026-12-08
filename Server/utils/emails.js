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

// ---------- sign-up review emails ----------

const note = (inner) => block(
  `<p style="margin:0;font-size:15px;line-height:1.6;color:${colors.muted};">${inner}</p>`,
  "16px 32px 8px 32px"
);

// Sent as soon as someone applies online.
export const applicationReceivedEmail = ({ name, username }) => {
  const body =
    heading(
      `We received your application, ${name}`,
      "A bank employee will review it. You do not need to do anything else."
    ) +
    block(
      `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid ${colors.navy};">
        ${detailRow("Username", username)}
        ${detailRow("Status", "Waiting for approval")}
      </table>`,
      "20px 32px 8px 32px"
    ) +
    note("We will email you again as soon as it has been reviewed. You can log in once it is approved.");

  const html = emailShell({
    title: "We received your application",
    preview: "Your Bharat Bank application is waiting for approval.",
    body,
  });
  const text = [
    `We received your application, ${name}`,
    "",
    `Username: ${username}`,
    "Status: waiting for approval",
    "",
    "We will email you again as soon as it has been reviewed.",
    "",
    `Questions? Write to ${supportEmail}.`,
  ].join("\n");
  return { subject: "We received your Bharat Bank application", html, text };
};

// Sent when an employee approves the application and the account is created.
export const applicationApprovedEmail = ({ name, username, accountNo, acctype }) => {
  const url = loginUrl();
  const body =
    heading(
      `Your account is approved, ${name}`,
      "Welcome to Bharat Bank. Your account is open and you can log in now."
    ) +
    block(
      `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid ${colors.navy};">
        ${detailRow("Account number", accountNo)}
        ${detailRow("Username", username)}
        ${detailRow("Account type", acctype || "Not selected")}
      </table>
      ${url ? button(url, "Log in to your account") : ""}`,
      "20px 32px 8px 32px"
    ) +
    block(
      `<p style="margin:0;padding:12px 14px;background:#fff6ea;border-left:4px solid ${colors.saffron};font-size:14px;line-height:1.55;color:${colors.ink};">
        <strong>Keep your password private.</strong> Bharat Bank staff will never ask you for your password or login code.
      </p>`,
      "16px 32px 0 32px"
    );

  const html = emailShell({
    title: "Your account is approved",
    preview: `Your Bharat Bank account ${accountNo} is open.`,
    body,
  });
  const text = [
    `Your account is approved, ${name}`,
    "",
    `Account number: ${accountNo}`,
    `Username: ${username}`,
    `Account type: ${acctype || "Not selected"}`,
    url ? `Log in: ${url}` : "",
    "",
    "Keep your password private. Bharat Bank staff will never ask you for it.",
    "",
    `Questions? Write to ${supportEmail}.`,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  return { subject: "Your Bharat Bank account is approved", html, text };
};

// Sent when an employee rejects the application. The reason is shown to the applicant.
export const applicationRejectedEmail = ({ name, reason }) => {
  const body =
    heading(
      `About your application, ${name}`,
      "We could not approve your application this time."
    ) +
    block(
      `<p style="margin:0;padding:12px 14px;background:#fdecea;border-left:4px solid ${colors.red};font-size:15px;line-height:1.55;color:${colors.ink};">
        <strong>Reason:</strong> ${esc(reason)}
      </p>`,
      "16px 32px 8px 32px"
    ) +
    note(`You are welcome to apply again with the correct details. If you think this is a mistake, write to <a href="mailto:${supportEmail}" style="color:#2f6fed;text-decoration:none;">${supportEmail}</a>.`);

  const html = emailShell({
    title: "About your application",
    preview: "We could not approve your Bharat Bank application.",
    body,
  });
  const text = [
    `About your application, ${name}`,
    "",
    "We could not approve your application this time.",
    `Reason: ${reason}`,
    "",
    "You are welcome to apply again with the correct details.",
    `Questions? Write to ${supportEmail}.`,
  ].join("\n");
  return { subject: "About your Bharat Bank application", html, text };
};

// ---------- account alerts ----------

// What a statement line says, in plain words (same wording as the statement tables).
export const describeTransaction = (t) => {
  if (t.type === "Transfer") {
    return t.mode === "Credit" ? `Received from ${t.counterparty}` : `Sent to ${t.counterparty}`;
  }
  return t.type || t.mode;
};

// "Rs. 500 debited from your account": sent for every credit and debit.
export const transactionAlertEmail = ({ name, accountNo, txn, balance }) => {
  const credit = txn.mode === "Credit";
  const end = String(accountNo ?? "").slice(-4);
  const amount = rupees(txn.amount);
  const verb = credit ? "credited to" : "debited from";
  const when = `${txn.transdate} ${txn.transtime} (IST)`;

  const rows = [
    ["Amount", `${credit ? "+" : "-"}${amount}`],
    ["What", describeTransaction(txn)],
    ["When", when],
    ["Reference", txn.txnId],
    ...(txn.remarks ? [["Remarks", txn.remarks]] : []),
    ["Balance now", rupees(balance)],
  ];

  const body =
    heading(
      `${amount} ${verb} your account`,
      `Hello ${esc(name)}, your account ending <strong>${esc(end)}</strong> was ${credit ? "credited" : "debited"}.`
    ) +
    block(
      `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid ${colors.navy};">
        ${rows.map(([l, v]) => detailRow(l, v)).join("")}
      </table>`,
      "20px 32px 8px 32px"
    ) +
    block(
      `<p style="margin:0;font-size:14px;line-height:1.6;color:${colors.muted};">Do you not recognise this? Write to <a href="mailto:${supportEmail}" style="color:#2f6fed;text-decoration:none;">${supportEmail}</a> straight away.</p>`,
      "16px 32px 0 32px"
    );

  const html = emailShell({
    title: `${amount} ${verb} your account`,
    preview: `${amount} ${verb} your account ending ${end}. Balance ${rupees(balance)}.`,
    body,
  });
  const text = [
    `${amount} ${verb} your account ending ${end}`,
    ...rows.map(([l, v]) => `${l}: ${v}`),
    "",
    `Do you not recognise this? Write to ${supportEmail} straight away.`,
  ].join("\n");
  return { subject: `${amount} ${verb} your account ending ${end}`, html, text };
};

// Login, password change, email change, lock: things that should never happen without the owner knowing.
export const securityAlertEmail = ({ name, title, intro, rows = [], advice }) => {
  const body =
    heading(title, esc(intro)) +
    (rows.length
      ? block(
          `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid ${colors.navy};">
            ${rows.map(([l, v]) => detailRow(l, v)).join("")}
          </table>`,
          "20px 32px 8px 32px"
        )
      : "") +
    block(
      `<p style="margin:0;padding:12px 14px;background:#fff6ea;border-left:4px solid ${colors.saffron};font-size:14px;line-height:1.55;color:${colors.ink};">${esc(advice)}</p>`,
      "16px 32px 0 32px"
    );
  const html = emailShell({ title, preview: intro, body });
  const text = [
    `Hello ${name},`,
    "",
    title,
    intro,
    ...rows.map(([l, v]) => `${l}: ${v}`),
    "",
    advice,
    `Questions? Write to ${supportEmail}.`,
  ].join("\n");
  return { subject: title, html, text };
};

// ---------- loan decision emails ----------

export const loanApprovedEmail = ({ name, ref, typeLabel, principal, emi, months, rate, firstDue }) => {
  const rows = [
    ["Loan", `${typeLabel} (${ref})`],
    ["Amount paid into your account", rupees(principal)],
    ["Interest rate", `${rate}% a year`],
    ["Monthly EMI", rupees(emi)],
    ["Term", `${months} months`],
    ["First EMI due", firstDue],
  ];
  const body =
    heading(`Your loan is approved, ${name}`, `The money has been added to your account. Here is how it is repaid.`) +
    block(
      `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid ${colors.navy};">
        ${rows.map(([l, v]) => detailRow(l, v)).join("")}
      </table>`,
      "20px 32px 8px 32px"
    ) +
    note("Pay each EMI from the Loans page in your account. You can pay off the whole loan early at no extra charge.");
  const html = emailShell({ title: "Your loan is approved", preview: `${rupees(principal)} was added to your account.`, body });
  const text = [`Your loan is approved, ${name}`, "", ...rows.map(([l, v]) => `${l}: ${v}`), "", "Pay each EMI from the Loans page. You can pay off early at no extra charge.", `Questions? Write to ${supportEmail}.`].join("\n");
  return { subject: "Your Bharat Bank loan is approved", html, text };
};

export const loanRejectedEmail = ({ name, ref, typeLabel, reason }) => {
  const body =
    heading(`About your loan application, ${name}`, `We could not approve your ${esc(typeLabel.toLowerCase())} application (${esc(ref)}) this time.`) +
    block(
      `<p style="margin:0;padding:12px 14px;background:#fdecea;border-left:4px solid ${colors.red};font-size:15px;line-height:1.55;color:${colors.ink};"><strong>Reason:</strong> ${esc(reason)}</p>`,
      "16px 32px 8px 32px"
    ) +
    note(`You are welcome to apply again. If you think this is a mistake, write to <a href="mailto:${supportEmail}" style="color:#2f6fed;text-decoration:none;">${supportEmail}</a>.`);
  const html = emailShell({ title: "About your loan application", preview: "We could not approve your loan application.", body });
  const text = [`About your loan application, ${name}`, "", `We could not approve your ${typeLabel.toLowerCase()} application (${ref}) this time.`, `Reason: ${reason}`, "", `Questions? Write to ${supportEmail}.`].join("\n");
  return { subject: "About your Bharat Bank loan application", html, text };
};
