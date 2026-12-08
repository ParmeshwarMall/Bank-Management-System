import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice, Dialog, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

const dateOf = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

export default function LoansAdmin(props) {
  const [data, setData] = useState({ pending: [], active: [], closed: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [approving, setApproving] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const [result, setResult] = useState(null); // { kind, text }

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await axios.get(`${props.api}/admin/loans`, { withCredentials: true });
      setData(res.data);
    } catch (err) {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [props.api]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (path, body, id) => {
    setBusyId(id);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/admin/loans/${path}`, body, { withCredentials: true });
      setResult({ kind: "success", text: res.data.message });
      setReason("");
      await load();
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    } finally {
      setBusyId(null);
      setApproving(null);
      setRejecting(null);
    }
  };

  const { pending, active, closed } = data;

  return (
    <AdminLayout
      api={props.api}
      title="Loans"
      subtitle="Applications from customers. Approving pays the loan amount into their account."
    >
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
      {error && (
        <Notice kind="error">
          Could not load loans. <button type="button" className="ad-link-btn" onClick={load}>Try again</button>
        </Notice>
      )}
      {loading && <p className="ad-count">Loading loans...</p>}

      {!loading && !error && (
        <>
          <p className="ad-count" style={{ margin: "16px 0" }}>{pending.length} waiting for review</p>
          {pending.length === 0 && (
            <div className="ad-table-wrap"><p className="ad-empty">No loan applications are waiting.</p></div>
          )}
          {pending.map((l) => (
            <section className="ad-panel ad-panel-wide ad-deposit" key={l.id} aria-label={`Application from ${l.name}`}>
              <div className="ad-app-head">
                <div>
                  <h2>{l.name} <span className="ad-ref">{l.ref}</span></h2>
                  <p className="ad-panel-sub">
                    {l.typeLabel} of {rupees(l.principal)} at {l.rate}% for {l.months} months. Applied {dateOf(l.appliedAt)}.
                  </p>
                </div>
                <div className="ad-actions">
                  <button type="button" className="ad-btn ad-btn-primary" disabled={busyId === l.id} onClick={() => setApproving(l)}>Approve</button>
                  <button type="button" className="ad-btn ad-btn-outline" disabled={busyId === l.id} onClick={() => { setReason(""); setRejecting(l); }}>Reject</button>
                </div>
              </div>
              <dl className="ad-dl">
                <div><dt>Username</dt><dd>{l.username}</dd></div>
                <div><dt>Account number</dt><dd>{l.accountNo}</dd></div>
                <div><dt>Monthly EMI</dt><dd>{rupees(l.emi)}</dd></div>
                <div><dt>Balance in the account</dt><dd>{rupees(l.balance)}</dd></div>
                <div className="is-full"><dt>What it is for</dt><dd>{l.purpose}</dd></div>
              </dl>
            </section>
          ))}

          <section aria-label="Running loans" style={{ marginTop: 32 }}>
            <h2 className="ad-section-title">Running loans</h2>
            <div className="ad-table-wrap">
              {active.length === 0 ? (
                <p className="ad-empty">No loan is running.</p>
              ) : (
                <table className="ad-table">
                  <thead>
                    <tr><th>Loan</th><th>Customer</th><th className="is-num">Amount</th><th className="is-num">EMI</th><th>Paid</th><th className="is-num">Still owed</th><th>Next EMI</th></tr>
                  </thead>
                  <tbody>
                    {active.map((l) => (
                      <tr key={l.id}>
                        <td>{l.typeLabel} <span className="ad-ref">{l.ref}</span></td>
                        <td>{l.name} ({l.username})</td>
                        <td className="is-num">{rupees(l.principal)}</td>
                        <td className="is-num">{rupees(l.emi)}</td>
                        <td>{l.paidCount} of {l.months}</td>
                        <td className="is-num">{rupees(l.outstanding)}</td>
                        <td>
                          {l.nextDue ? dateOf(l.nextDue.dueDate) : "-"}{" "}
                          {l.nextDue?.overdue && <span className="ad-badge is-debit">Overdue</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {closed.length > 0 && (
            <section aria-label="Recently closed" style={{ marginTop: 32 }}>
              <h2 className="ad-section-title">Recently closed or rejected</h2>
              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead><tr><th>Loan</th><th>Customer</th><th className="is-num">Amount</th><th>Outcome</th></tr></thead>
                  <tbody>
                    {closed.map((l) => (
                      <tr key={l.id}>
                        <td>{l.typeLabel} <span className="ad-ref">{l.ref}</span></td>
                        <td>{l.name} ({l.username})</td>
                        <td className="is-num">{rupees(l.principal)}</td>
                        <td className="ad-wrap-cell">{l.status === "rejected" ? `Rejected: ${l.reason}` : "Repaid or paid off"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {approving && (
        <Dialog title="Approve this loan?" onClose={() => setApproving(null)}>
          <p>
            <strong>{rupees(approving.principal)}</strong> will be added to <strong>{approving.name}</strong>'s account at once, and they repay{" "}
            {rupees(approving.emi)} a month for {approving.months} months. The customer is emailed.
          </p>
          <div className="ad-modal-actions">
            <button type="button" className="ad-btn ad-btn-outline" onClick={() => setApproving(null)} autoFocus>Cancel</button>
            <button type="button" className="ad-btn ad-btn-primary" disabled={busyId === approving.id} onClick={() => decide("approve", { id: approving.id }, approving.id)}>
              {busyId === approving.id ? "Approving..." : "Approve and pay out"}
            </button>
          </div>
        </Dialog>
      )}

      {rejecting && (
        <Dialog title={`Reject ${rejecting.name}'s loan?`} onClose={() => setRejecting(null)}>
          <p>The customer will be emailed this reason.</p>
          <Field label="Reason" htmlFor="ln-reason">
            <TextInput id="ln-reason" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          </Field>
          <div className="ad-modal-actions">
            <button type="button" className="ad-btn ad-btn-outline" onClick={() => setRejecting(null)}>Cancel</button>
            <button type="button" className="ad-btn ad-btn-danger" disabled={!reason.trim() || busyId === rejecting.id} onClick={() => decide("reject", { id: rejecting.id, reason }, rejecting.id)}>
              {busyId === rejecting.id ? "Rejecting..." : "Reject application"}
            </button>
          </div>
        </Dialog>
      )}
    </AdminLayout>
  );
}
