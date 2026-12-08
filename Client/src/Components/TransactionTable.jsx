import jsPDF from "jspdf";
import "jspdf-autotable";
import { rupees } from "./AdminKit";

// What a statement line says, in plain words.
export const describe = (t) => {
  if (t.type === "Transfer") {
    return t.mode === "Credit"
      ? `Received from ${t.counterparty}`
      : `Sent to ${t.counterparty}`;
  }
  return t.type || t.mode;
};

// Newest first. Falls back to the stored date and time on very old rows.
export const newestFirst = (list) =>
  [...list].sort((a, b) =>
    (b.createdAt ?? `${b.transdate} ${b.transtime}`).localeCompare(
      a.createdAt ?? `${a.transdate} ${a.transtime}`
    )
  );

const signed = (t) => `${t.mode === "Credit" ? "+" : "-"}${rupees(t.amount)}`;

// One table for every statement and transaction list.
// showAccount adds a column with the account the line belongs to (admin lists).
export function TransactionTable({ rows, showAccount = false }) {
  return (
    <table className="ad-table">
      <thead>
        <tr>
          <th>Date</th>
          {showAccount && <th>Account</th>}
          <th>Details</th>
          <th className="is-num">Amount</th>
          <th className="is-num">Balance</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((t, i) => (
          <tr key={t._id ?? i}>
            <td>
              {t.transdate}
              <span className="ad-sub">{t.transtime}</span>
            </td>
            {showAccount && <td>{t.username}</td>}
            <td>
              {describe(t)}
              {(t.remarks || t.txnId) && (
                <span className="ad-sub">
                  {t.remarks}
                  {t.remarks && t.txnId ? " · " : ""}
                  {t.txnId}
                </span>
              )}
            </td>
            <td
              className={`is-num ${
                t.mode === "Credit" ? "ad-amt-credit" : "ad-amt-debit"
              }`}
            >
              {signed(t)}
            </td>
            <td className="is-num">
              {t.balanceAfter == null ? "-" : rupees(t.balanceAfter)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Saves the given lines as a PDF.
export const downloadTransactionsPdf = ({ title, rows, showAccount = false }) => {
  const doc = new jsPDF();
  doc.text(title, 14, 10);
  doc.autoTable({
    head: [
      [
        "Date",
        "Time",
        ...(showAccount ? ["Account"] : []),
        "Details",
        "Txn ID",
        "Amount",
        "Balance",
      ],
    ],
    body: rows.map((t) => [
      t.transdate,
      t.transtime,
      ...(showAccount ? [t.username] : []),
      [describe(t), t.remarks].filter(Boolean).join(" - "),
      t.txnId ?? "",
      signed(t),
      t.balanceAfter == null ? "" : rupees(t.balanceAfter),
    ]),
    startY: 20,
    styles: { fontSize: 8 },
  });
  doc.save("transactions.pdf");
};
