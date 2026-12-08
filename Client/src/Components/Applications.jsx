import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice, Dialog } from "./AdminKit";
import { apiMessage } from "./apiError";

const dateOf = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

// Sign-ups from the website wait here until an employee approves or rejects them.
export default function Applications(props) {
  const [data, setData] = useState({ pending: [], decided: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null); // the application being rejected
  const [reason, setReason] = useState("");
  const [result, setResult] = useState(null); // { kind, text }

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await axios.get(`${props.api}/admin/applications`, { withCredentials: true });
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
      const res = await axios.post(`${props.api}/admin/applications/${path}`, body, {
        withCredentials: true,
      });
      setResult({ kind: "success", text: res.data.message });
      setRejecting(null);
      setReason("");
      await load();
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
      setRejecting(null);
    } finally {
      setBusyId(null);
    }
  };

  const { pending, decided } = data;

  return (
    <AdminLayout
      api={props.api}
      title="Applications"
      subtitle="People who signed up on the website. Approving creates their account."
    >
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
      {error && (
        <Notice kind="error">
          Could not load applications.{" "}
          <button type="button" className="ad-link-btn" onClick={load}>
            Try again
          </button>
        </Notice>
      )}
      {loading && <p className="ad-count">Loading applications...</p>}

      {!loading && !error && (
        <>
          <p className="ad-count" style={{ margin: "16px 0" }}>
            {pending.length} waiting for review
          </p>

          {pending.length === 0 && (
            <div className="ad-table-wrap">
              <p className="ad-empty">No applications are waiting.</p>
            </div>
          )}

          {pending.map((a) => (
            <section className="ad-panel ad-panel-wide ad-app" key={a._id} aria-label={`Application from ${a.name}`}>
              <div className="ad-app-head">
                <div>
                  <h2>{a.name}</h2>
                  <p className="ad-panel-sub">
                    Applied on {dateOf(a.createdAt)} for a {a.acctype}
                  </p>
                </div>
                <div className="ad-actions">
                  <button
                    type="button"
                    className="ad-btn ad-btn-primary"
                    disabled={busyId === a._id}
                    onClick={() => decide("approve", { id: a._id }, a._id)}
                  >
                    {busyId === a._id ? "Working..." : "Approve"}
                  </button>
                  <button
                    type="button"
                    className="ad-btn ad-btn-outline"
                    disabled={busyId === a._id}
                    onClick={() => {
                      setReason("");
                      setRejecting(a);
                    }}
                  >
                    Reject
                  </button>
                </div>
              </div>

              <div className="ad-profile">
                <div className="ad-profile-media">
                  <img className="ad-profile-photo" src={a.image} alt={`Photo of ${a.name}`} />
                  <img className="ad-profile-sign" src={a.signature} alt={`Signature of ${a.name}`} />
                </div>
                <dl className="ad-dl">
                  <div><dt>Username</dt><dd>{a.username}</dd></div>
                  <div><dt>Father's name</dt><dd>{a.fname}</dd></div>
                  <div><dt>Date of birth</dt><dd>{a.dob}</dd></div>
                  <div><dt>Gender</dt><dd>{a.gender}</dd></div>
                  <div><dt>Email</dt><dd>{a.email}</dd></div>
                  <div><dt>Mobile number</dt><dd>{a.contact}</dd></div>
                  <div><dt>Aadhaar number</dt><dd>{a.aadhaar}</dd></div>
                  <div><dt>PAN</dt><dd>{a.pan || "Not given"}</dd></div>
                  <div className="is-full"><dt>Address</dt><dd>{a.add}</dd></div>
                </dl>
              </div>
            </section>
          ))}

          {decided.length > 0 && (
            <section style={{ marginTop: 32 }} aria-label="Recent decisions">
              <h2 className="ad-section-title">Recent decisions</h2>
              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Username</th>
                      <th>Decision</th>
                      <th>Date</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {decided.map((a) => (
                      <tr key={a._id}>
                        <td>{a.name}</td>
                        <td>{a.username}</td>
                        <td>
                          <span className={`ad-badge ${a.status === "approved" ? "is-credit" : "is-debit"}`}>
                            {a.status === "approved" ? "Approved" : "Rejected"}
                          </span>
                        </td>
                        <td>{dateOf(a.reviewedAt)}</td>
                        <td className="ad-wrap-cell">
                          {a.status === "approved" ? `Account ${a.accountNo}` : a.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {rejecting && (
        <Dialog title={`Reject ${rejecting.name}?`} onClose={() => setRejecting(null)}>
          <p>The applicant will be emailed this reason.</p>
          <Field label="Reason" htmlFor="rej-reason">
            <TextInput
              id="rej-reason"
              name="reason"
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              autoFocus
            />
          </Field>
          <div className="ad-modal-actions">
            <button type="button" className="ad-btn ad-btn-outline" onClick={() => setRejecting(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="ad-btn ad-btn-danger"
              disabled={!reason.trim() || busyId === rejecting._id}
              onClick={() => decide("reject", { id: rejecting._id, reason }, rejecting._id)}
            >
              {busyId === rejecting._id ? "Rejecting..." : "Reject application"}
            </button>
          </div>
        </Dialog>
      )}
    </AdminLayout>
  );
}
