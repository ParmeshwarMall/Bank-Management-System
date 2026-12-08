import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice, Pager } from "./AdminKit";
import { TransactionTable, downloadTransactionsPdf, newestFirst } from "./TransactionTable";
import { apiMessage } from "./apiError";

const PER_PAGE = 10;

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
      setTransactions(newestFirst(res.data.transactions));
      setShownFor(username);
      setPage(1);
    } catch (err) {
      setTransactions(null);
      setMessage({ kind: "error", text: apiMessage(err) });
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
      setMessage({ kind: "success", text: res.data.message });
    } catch (err) {
      setMessage({
        kind: "error",
        text: apiMessage(err, "Failed to send the email."),
      });
    } finally {
      setEmailing(false);
    }
  };

  const downloadPdf = () =>
    downloadTransactionsPdf({
      title: `Transaction history: ${shownFor}`,
      rows: transactions,
    });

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
                <TransactionTable rows={rows} />
              </div>
              <Pager page={page} totalPages={totalPages} onChange={setPage} />
            </>
          )}
        </section>
      )}
    </AdminLayout>
  );
}
