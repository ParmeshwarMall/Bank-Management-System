import { useState } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import "jspdf-autotable";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice, Pager, rupees } from "./AdminKit";

const PER_PAGE = 10;

// newest first (dates are stored as YYYY-MM-DD and HH:MM:SS, so they sort as text)
const newestFirst = (list) =>
  [...list].sort((a, b) =>
    `${b.transdate} ${b.transtime}`.localeCompare(`${a.transdate} ${a.transtime}`)
  );

export default function TransactionHistory(props) {
  const [username, setUsername] = useState("");
  const [shownFor, setShownFor] = useState("");
  const [transactions, setTransactions] = useState(null); // null = not searched yet
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [message, setMessage] = useState(null); // { kind, text }

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await axios.post(
        `${props.api}/admin/transaction`,
        { username },
        { withCredentials: true }
      );
      if (res.data === "InvalidU") {
        setTransactions(null);
        setMessage({ kind: "error", text: "No customer with that username." });
      } else {
        setTransactions(newestFirst(res.data));
        setShownFor(username);
        setPage(1);
      }
    } catch (err) {
      setMessage({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const sendEmail = async () => {
    setEmailing(true);
    setMessage(null);
    try {
      const res = await axios.post(
        `${props.api}/admin/emailTransaction`,
        { username: shownFor },
        { withCredentials: true }
      );
      setMessage({ kind: "success", text: String(res.data) });
    } catch {
      setMessage({ kind: "error", text: "Failed to send the email." });
    } finally {
      setEmailing(false);
    }
  };

  const downloadPdf = () => {
    const doc = new jsPDF();
    doc.text(`Transaction history: ${shownFor}`, 14, 10);
    doc.autoTable({
      head: [["Amount", "Mode", "Date", "Time"]],
      body: transactions.map((t) => [t.amount, t.mode, t.transdate, t.transtime]),
      startY: 20,
    });
    doc.save("transactions.pdf");
  };

  const totalPages = Math.ceil((transactions?.length ?? 0) / PER_PAGE);
  const rows = (transactions ?? []).slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <AdminLayout
      api={props.api}
      title="Transaction history"
      subtitle="Look up the statement for one customer."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="th-username">
            <TextInput
              id="th-username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-primary"
              disabled={busy}
            >
              {busy ? "Searching..." : "Show history"}
            </button>
          </div>
        </div>
      </form>

      {message && <Notice kind={message.kind}>{message.text}</Notice>}

      {transactions && (
        <section style={{ marginTop: 28 }} aria-label="Transactions">
          <div className="ad-toolbar">
            <span className="ad-count">
              {transactions.length} transaction
              {transactions.length === 1 ? "" : "s"} for <strong>{shownFor}</strong>
            </span>
            <span className="ad-toolbar-spacer"></span>
            {transactions.length > 0 && (
              <>
                <button
                  type="button"
                  className="ad-btn ad-btn-outline ad-btn-sm"
                  onClick={sendEmail}
                  disabled={emailing}
                >
                  {emailing ? "Sending..." : "Email to customer"}
                </button>
                <button
                  type="button"
                  className="ad-btn ad-btn-primary ad-btn-sm"
                  onClick={downloadPdf}
                >
                  Download PDF
                </button>
              </>
            )}
          </div>

          {transactions.length === 0 ? (
            <div className="ad-table-wrap">
              <p className="ad-empty">This customer has no transactions yet.</p>
            </div>
          ) : (
            <>
              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Type</th>
                      <th className="is-num">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((t, i) => (
                      <tr key={t._id ?? i}>
                        <td>{t.transdate}</td>
                        <td>{t.transtime}</td>
                        <td>
                          <span
                            className={`ad-badge ${
                              t.mode === "Credit" ? "is-credit" : "is-debit"
                            }`}
                          >
                            {t.mode}
                          </span>
                        </td>
                        <td className="is-num">{rupees(t.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={page} totalPages={totalPages} onChange={setPage} />
            </>
          )}
        </section>
      )}
    </AdminLayout>
  );
}
