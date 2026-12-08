import { sendMail } from "./mail.js";
import { transactionAlertEmail, securityAlertEmail } from "./emails.js";

// Alert emails must never slow down or break the thing they report on: they are
// sent in the background and a failure is only logged.
const fire = (send) => {
  Promise.resolve()
    .then(send)
    .catch((err) => console.error("Alert email failed:", err.message));
};

const nowIst = () =>
  new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " (IST)";

// A rough "Chrome on Windows" from the User-Agent text, enough for a login alert.
const describeAgent = (agent = "") => {
  const browser = /Edg\//.test(agent) ? "Edge" : /Chrome\//.test(agent) ? "Chrome" : /Firefox\//.test(agent) ? "Firefox" : /Safari\//.test(agent) ? "Safari" : "a browser";
  const os = /Windows/.test(agent) ? "Windows" : /Android/.test(agent) ? "Android" : /iPhone|iPad/.test(agent) ? "iOS" : /Mac OS/.test(agent) ? "macOS" : /Linux/.test(agent) ? "Linux" : "an unknown device";
  return `${browser} on ${os}`;
};

// `txn` is the saved transaction document, `user` the account AFTER the change.
export const alertTransaction = (user, txn) =>
  fire(() =>
    sendMail({
      to: user.email,
      ...transactionAlertEmail({
        name: user.name,
        accountNo: user.accountNo,
        txn: txn.toJSON(), // rupees, like the API
        balance: user.amount / 100,
      }),
    })
  );

export const alertLogin = (user, { ip, agent }) =>
  fire(() =>
    sendMail({
      to: user.email,
      ...securityAlertEmail({
        name: user.name,
        title: "New login to your Bharat Bank account",
        intro: `Hello ${user.name}, someone logged in to your account.`,
        rows: [
          ["When", nowIst()],
          ["Device", describeAgent(agent)],
          ...(ip ? [["IP address", ip]] : []),
        ],
        advice: "If this was you, nothing more to do. If not, change your password now and write to the bank.",
      }),
    })
  );

export const alertPasswordChanged = (user) =>
  fire(() =>
    sendMail({
      to: user.email,
      ...securityAlertEmail({
        name: user.name,
        title: "Your Bharat Bank password was changed",
        intro: `Hello ${user.name}, the password of your account was just changed.`,
        rows: [["When", nowIst()]],
        advice: "If you did not do this, reset your password straight away and write to the bank.",
      }),
    })
  );

// Goes to the OLD address, so the real owner hears about it even if someone else changed it.
export const alertEmailChanged = (user, { from, to }) =>
  fire(() =>
    sendMail({
      to: from,
      ...securityAlertEmail({
        name: user.name,
        title: "The email on your Bharat Bank account was changed",
        intro: `Hello ${user.name}, the email address on your account was changed to ${to}.`,
        rows: [["When", nowIst()]],
        advice: "If you did not do this, write to the bank straight away.",
      }),
    })
  );

export const alertLocked = (user, minutes) =>
  fire(() =>
    sendMail({
      to: user.email,
      ...securityAlertEmail({
        name: user.name,
        title: "Your Bharat Bank login was locked",
        intro: `Hello ${user.name}, there were too many wrong passwords on your account, so logging in is locked for ${minutes} minutes.`,
        rows: [["When", nowIst()]],
        advice: "If this was not you, someone may be guessing your password. Reset it once the lock ends.",
      }),
    })
  );
