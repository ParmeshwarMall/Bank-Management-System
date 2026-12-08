import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import "jspdf-autotable";
import UserLayout from "./UserLayout";
import { Notice, Pager, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

const PER_PAGE = 10;

export default function UserTransactionHistory(props) {
  const [transactions, setTransactions] = useState([]);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(1);
  const [emailing, setEmailing] = useState(false);
  const [message, setMessage] = useState(null); // { kind, text }

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await axios.get(`${props.api}/user/transaction`, {
        withCredentials: true,
      });
      // newest first (dates are stored as YYYY-MM-DD and HH:MM:SS)
      setTransactions(
        [...response.data.transactions].sort((a, b) =>
          `${b.transdate} ${b.transtime}`.localeCompare(
            `${a.transdate} ${a.transtime}`
          )
        )
      );
      setUsername(response.data.username);
      setPage(1);
    } catch (err) {
      console.error("Error fetching transactions:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [props.api]);

  useEffect(() => {
    load();
  }, [load]);

  const sendEmail = async () => {
    setEmailing(true);
    setMessage(null);
    try {
      const res = await axios.post(
        `${props.api}/user/emailTransaction`,
        {},
        { withCredentials: true }
      );
      setMessage({ kind: "success", text: res.data.message });
    } catch (err) {
      setMessage({
        kind: "error",
        text: apiMessage(err, "Could not send the email. Try again."),
      });
    } finally {
      setEmailing(false);
    }
  };

  const downloadPdf = () => {
    const doc = new jsPDF();
    doc.text(`Transaction history: ${username}`, 14, 10);
    doc.autoTable({
      head: [["Date", "Time", "Mode", "Amount"]],
      body: transactions.map((t) => [t.transdate, t.transtime, t.mode, t.amount]),
      startY: 20,
    });
    doc.save("transactions.pdf");
  };

  const totalPages = Math.ceil(transactions.length / PER_PAGE);
  const rows = transactions.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <UserLayout
      api={props.api}
      title="Transaction history"
      subtitle="Every credit and debit on your account, newest first."
    >
      <div className="ad-toolbar">
        {!loading && !error && (
          <span className="ad-count">
            {transactions.length} transaction
            {transactions.length === 1 ? "" : "s"}
          </span>
        )}
        <span className="ad-toolbar-spacer"></span>
        <button
          type="button"
          className="ad-btn ad-btn-outline ad-btn-sm"
          onClick={sendEmail}
          disabled={loading || emailing || transactions.length === 0}
        >
          {emailing ? "Sending..." : "Email to me"}
        </button>
        <button
          type="button"
          className="ad-btn ad-btn-primary ad-btn-sm"
          onClick={downloadPdf}
          disabled={loading || transactions.length === 0}
        >
          Download PDF
        </button>
      </div>

      {message && <Notice kind={message.kind}>{message.text}</Notice>}

      {error && (
        <Notice kind="error">
          Could not load your transactions.{" "}
          <button type="button" className="ad-link-btn" onClick={load}>
            Try again
          </button>
        </Notice>
      )}

      {loading && <p className="ad-count">Loading transactions...</p>}

      {!loading && !error && (
        <>
          <div className="ad-table-wrap" style={{ marginTop: message ? 16 : 0 }}>
            {rows.length === 0 ? (
              <p className="ad-empty">
                No transactions yet. They will appear here after your first
                deposit or transfer.
              </p>
            ) : (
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
            )}
          </div>
          <Pager page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </UserLayout>
  );
}
