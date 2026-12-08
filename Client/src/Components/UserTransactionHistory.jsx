import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import UserLayout from "./UserLayout";
import { Notice, Pager } from "./AdminKit";
import { TransactionTable, downloadTransactionsPdf, newestFirst } from "./TransactionTable";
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
      setTransactions(newestFirst(response.data.transactions));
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

  const downloadPdf = () =>
    downloadTransactionsPdf({
      title: `Transaction history: ${username}`,
      rows: transactions,
    });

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
              <TransactionTable rows={rows} />
            )}
          </div>
          <Pager page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </UserLayout>
  );
}
