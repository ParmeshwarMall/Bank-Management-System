import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice, Dialog, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

const dateOf = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

// The last six months that are over, newest first: "2026-11", "2026-10", ...
const lastMonths = (count = 6) => {
  const today = new Date();
  const out = [];
  for (let i = 1; i <= count; i++) {
    const d = new Date(Date.UTC(today.getFullYear(), today.getMonth() - i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
};

const monthName = (m) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
};

export default function InterestAdmin(props) {
  const [rates, setRates] = useState({ savings: "", fd: "", rd: "" });
  const [month, setMonth] = useState(lastMonths()[0]);
  const [preview, setPreview] = useState(null);
  const [deposits, setDeposits] = useState([]);
  const [busy, setBusy] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const load = useCallback(async () => {
    try {
      const [r, d] = await Promise.all([
        axios.get(`${props.api}/admin/rates`, { withCredentials: true }),
        axios.get(`${props.api}/admin/deposits`, { withCredentials: true }),
      ]);
      setRates({ savings: String(r.data.rates.savings), fd: String(r.data.rates.fd), rd: String(r.data.rates.rd) });
      setDeposits(d.data.deposits);
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    }
  }, [props.api]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (key, fn) => {
    setBusy(key);
    setResult(null);
    try {
      await fn();
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    } finally {
      setBusy("");
    }
  };

  const saveRates = (e) => {
    e.preventDefault();
    run("rates", async () => {
      const res = await axios.post(`${props.api}/admin/rates`, rates, { withCredentials: true });
      setResult({ kind: "success", text: res.data.message });
    });
  };

  const showPreview = (e) => {
    e.preventDefault();
    run("preview", async () => {
      const res = await axios.post(`${props.api}/admin/interest/preview`, { month }, { withCredentials: true });
      setPreview(res.data);
    });
  };

  const post = () => {
    setConfirming(false);
    run("post", async () => {
      const res = await axios.post(`${props.api}/admin/interest/post`, { month }, { withCredentials: true });
      setResult({ kind: "success", text: res.data.message });
      setPreview(null);
    });
  };

  const settle = () =>
    run("settle", async () => {
      const res = await axios.post(`${props.api}/admin/deposits/settle`, {}, { withCredentials: true });
      setResult({ kind: "success", text: res.data.message });
      await load();
    });

  const rateInput = (key, label, id) => (
    <Field label={label} htmlFor={id}>
      <TextInput id={id} type="number" min="0" max="15" step="0.01" inputMode="decimal" value={rates[key]} onChange={(e) => setRates({ ...rates, [key]: e.target.value })} />
    </Field>
  );

  const unposted = preview?.accounts.filter((a) => !a.alreadyPosted) ?? [];

  return (
    <AdminLayout
      api={props.api}
      title="Interest and deposits"
      subtitle="Set the rates, post the monthly savings interest and pay out deposits that have ended."
    >
      {result && <Notice kind={result.kind}>{result.text}</Notice>}

      <form className="ad-panel" onSubmit={saveRates}>
        <h2>Interest rates</h2>
        <p className="ad-panel-sub">Percent a year. A new FD or RD keeps the rate it was opened at; the savings rate applies to the next interest posting.</p>
        <div className="ad-form">
          <div className="ad-grid-3">
            {rateInput("savings", "Savings", "rt-savings")}
            {rateInput("fd", "Fixed deposit", "rt-fd")}
            {rateInput("rd", "Recurring deposit", "rt-rd")}
          </div>
          <div className="ad-actions">
            <button type="submit" className="ad-btn ad-btn-primary" disabled={busy === "rates"}>
              {busy === "rates" ? "Saving..." : "Save rates"}
            </button>
          </div>
        </div>
      </form>

      <form className="ad-panel" onSubmit={showPreview} style={{ marginTop: 20 }}>
        <h2>Post savings interest</h2>
        <p className="ad-panel-sub">
          Interest is worked out on each day's closing balance of every active Savings, Salary and NRI account and
          credited once for the month. Look at the preview first.
        </p>
        <div className="ad-form">
          <Field label="Month" htmlFor="int-month">
            <select id="int-month" className="ad-select" value={month} onChange={(e) => { setMonth(e.target.value); setPreview(null); }}>
              {lastMonths().map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </Field>
          <div className="ad-actions">
            <button type="submit" className="ad-btn ad-btn-outline" disabled={busy === "preview"}>
              {busy === "preview" ? "Calculating..." : "Preview"}
            </button>
          </div>
        </div>

        {preview && (
          <div style={{ marginTop: 20 }}>
            <p className="ad-count">
              {monthName(preview.month)} at {preview.rate}%: {unposted.length} account{unposted.length === 1 ? "" : "s"} to credit,
              {" "}<strong>{rupees(preview.total)}</strong> in total.
              {preview.accounts.length > unposted.length && ` ${preview.accounts.length - unposted.length} already posted.`}
            </p>
            {preview.accounts.length > 0 && (
              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead><tr><th>Customer</th><th>Username</th><th className="is-num">Interest</th><th>Status</th></tr></thead>
                  <tbody>
                    {preview.accounts.map((a) => (
                      <tr key={a.username}>
                        <td>{a.name}</td>
                        <td>{a.username}</td>
                        <td className="is-num">{rupees(a.interest)}</td>
                        <td>{a.alreadyPosted ? <span className="ad-badge is-credit">Posted</span> : "To post"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {unposted.length > 0 && (
              <div className="ad-actions" style={{ marginTop: 16 }}>
                <button type="button" className="ad-btn ad-btn-primary" onClick={() => setConfirming(true)} disabled={busy === "post"}>
                  {busy === "post" ? "Posting..." : `Post ${rupees(preview.total)} interest`}
                </button>
              </div>
            )}
          </div>
        )}
      </form>

      <section className="ad-panel ad-panel-wide" style={{ marginTop: 20 }}>
        <div className="ad-app-head">
          <div>
            <h2>All deposits</h2>
            <p className="ad-panel-sub">Deposits that reach their term are paid out when the customer opens the page, or here.</p>
          </div>
          <button type="button" className="ad-btn ad-btn-outline" onClick={settle} disabled={busy === "settle"}>
            {busy === "settle" ? "Paying out..." : "Pay out deposits that have ended"}
          </button>
        </div>
        {deposits.length === 0 ? (
          <p className="ad-empty">No deposits yet.</p>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr><th>Deposit</th><th>Customer</th><th>Rate and term</th><th>Ends</th><th>Status</th><th className="is-num">Amount</th></tr>
              </thead>
              <tbody>
                {deposits.map((d) => (
                  <tr key={d.id}>
                    <td>{d.kind} <span className="ad-ref">{d.ref}</span></td>
                    <td>{d.name} ({d.username})</td>
                    <td>{d.rate}% for {d.months} months</td>
                    <td>{dateOf(d.maturityDate)}</td>
                    <td>
                      <span className={`ad-badge ${d.status === "active" ? "is-credit" : ""}`}>
                        {d.status === "active" ? "Active" : d.status === "matured" ? "Paid out" : "Closed early"}
                      </span>
                    </td>
                    <td className="is-num">{rupees(d.kind === "FD" ? d.amount : d.installment)}{d.kind === "RD" ? " / month" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {confirming && (
        <Dialog title="Post interest?" onClose={() => setConfirming(false)}>
          <p>
            This credits <strong>{rupees(preview.total)}</strong> to {unposted.length} account{unposted.length === 1 ? "" : "s"} for{" "}
            {monthName(preview.month)} and emails each customer. It cannot be taken back, and an account is never paid twice for a month.
          </p>
          <div className="ad-modal-actions">
            <button type="button" className="ad-btn ad-btn-outline" onClick={() => setConfirming(false)} autoFocus>Cancel</button>
            <button type="button" className="ad-btn ad-btn-primary" onClick={post}>Post interest</button>
          </div>
        </Dialog>
      )}
    </AdminLayout>
  );
}
