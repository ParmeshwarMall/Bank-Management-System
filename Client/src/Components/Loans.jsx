import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { NavLink } from "react-router-dom";
import UserLayout from "./UserLayout";
import { Field, TextInput, Notice, Dialog, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

const dateOf = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

const termLabel = (m) => (m % 12 === 0 ? `${m / 12} year${m === 12 ? "" : "s"}` : `${m} months`);

// The EMI for what is typed in the form, worked out by the server.
function Quote({ api, form }) {
  const [quote, setQuote] = useState(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    setQuote(null);
    setProblem("");
    if (!form.amount || !form.months) return undefined;
    const timer = setTimeout(async () => {
      try {
        const res = await axios.post(`${api}/user/loans/quote`, form, { withCredentials: true });
        setQuote(res.data);
      } catch (err) {
        setProblem(apiMessage(err, ""));
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [api, form]);

  if (problem) return <p className="ad-hint">{problem}</p>;
  if (!quote) return null;
  return (
    <p className="ad-quote">
      At {quote.rate}% your EMI is <strong>{rupees(quote.emi)}</strong> a month. You pay back{" "}
      <strong>{rupees(quote.payable)}</strong> in all, of which {rupees(quote.interest)} is interest.
    </p>
  );
}

const STATUS = {
  pending: ["Waiting for review", ""],
  rejected: ["Rejected", "is-debit"],
  active: ["Running", "is-credit"],
  closed: ["Closed", ""],
};

export default function Loans(props) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [form, setForm] = useState({ type: "housing", amount: "", months: "", purpose: "" });
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(null); // { kind, text }
  const [schedule, setSchedule] = useState(null); // { loan, rows }
  const [paying, setPaying] = useState(null); // loan about to be paid off

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await axios.get(`${props.api}/user/loans`, { withCredentials: true });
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

  const product = data?.products.find((p) => p.key === form.type);

  const act = async (key, path, body, after) => {
    setBusy(key);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/user/loans/${path}`, body, { withCredentials: true });
      setResult({ kind: "success", text: res.data.message });
      after?.();
      await load();
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    } finally {
      setBusy("");
      setPaying(null);
    }
  };

  const openSchedule = async (loan) => {
    try {
      const res = await axios.post(`${props.api}/user/loans/schedule`, { id: loan.id }, { withCredentials: true });
      setSchedule({ loan, rows: res.data.schedule });
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    }
  };

  const hasPending = data?.loans.some((l) => l.status === "pending");

  return (
    <UserLayout
      api={props.api}
      title="Loans"
      subtitle="Apply for a loan online. A bank employee reviews it, and if it is approved the money is added to your account."
    >
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
      {error && (
        <Notice kind="error">
          Could not load your loans. <button type="button" className="ad-link-btn" onClick={load}>Try again</button>
        </Notice>
      )}
      {loading && !data && <p className="ad-count">Loading...</p>}

      {data && (
        <>
          <section className="ad-panel ad-panel-wide" aria-label="Loan types">
            <h2>Loans we offer</h2>
            <div className="ad-table-wrap" style={{ marginTop: 12 }}>
              <table className="ad-table">
                <thead>
                  <tr><th>Loan</th><th>Interest</th><th className="is-num">Amount</th><th className="is-num">Term</th></tr>
                </thead>
                <tbody>
                  {data.products.map((p) => (
                    <tr key={p.key}>
                      <td>{p.label}</td>
                      <td>{p.rate}% a year</td>
                      <td className="is-num">{rupees(p.minAmount)} to {rupees(p.maxAmount)}</td>
                      <td className="is-num">{p.minMonths} to {p.maxMonths} months</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="ad-hint" style={{ marginTop: 12 }}>
              Want to compare terms first? Try the <NavLink to="/emi" className="info-link">EMI calculator</NavLink>.
            </p>
          </section>

          <form
            className="ad-panel"
            style={{ marginTop: 20 }}
            onSubmit={(e) => {
              e.preventDefault();
              act("apply", "apply", form, () => setForm({ ...form, amount: "", months: "", purpose: "" }));
            }}
          >
            <h2>Apply for a loan</h2>
            {hasPending && <p className="ad-panel-sub">You already have an application waiting. You can apply again once it has been decided.</p>}
            <div className="ad-form" style={{ marginTop: 16 }}>
              <Field label="Loan type" htmlFor="ln-type">
                <select id="ln-type" className="ad-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {data.products.map((p) => <option key={p.key} value={p.key}>{p.label} ({p.rate}%)</option>)}
                </select>
              </Field>
              <div className="ad-grid-2">
                <Field label="Amount (Rs.)" htmlFor="ln-amount" hint={product ? `Between ${rupees(product.minAmount)} and ${rupees(product.maxAmount)}` : undefined}>
                  <TextInput id="ln-amount" type="number" step="0.01" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </Field>
                <Field label="Term (months)" htmlFor="ln-months" hint={product ? `${product.minMonths} to ${product.maxMonths} months` : undefined}>
                  <TextInput id="ln-months" type="number" step="1" inputMode="numeric" value={form.months} onChange={(e) => setForm({ ...form, months: e.target.value })} />
                </Field>
              </div>
              <Field label="What is the loan for?" htmlFor="ln-purpose">
                <TextInput id="ln-purpose" maxLength={200} value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
              </Field>
              <Quote api={props.api} form={{ type: form.type, amount: form.amount, months: form.months }} />
              <div className="ad-actions">
                <button type="submit" className="ad-btn ad-btn-primary" disabled={busy === "apply" || hasPending}>
                  {busy === "apply" ? "Sending..." : "Apply for loan"}
                </button>
              </div>
            </div>
          </form>

          <section aria-label="Your loans" style={{ marginTop: 32 }}>
            <h2 className="ad-section-title">Your loans</h2>
            {data.loans.length === 0 && (
              <div className="ad-table-wrap"><p className="ad-empty">You have not applied for a loan yet.</p></div>
            )}
            {data.loans.map((l) => (
              <article className="ad-panel ad-panel-wide ad-deposit" key={l.id}>
                <div className="ad-app-head">
                  <div>
                    <h2>
                      {l.typeLabel} <span className="ad-ref">{l.ref}</span>{" "}
                      <span className={`ad-badge ${STATUS[l.status][1]}`}>{STATUS[l.status][0]}</span>
                    </h2>
                    <p className="ad-panel-sub">
                      {rupees(l.principal)} at {l.rate}% for {termLabel(l.months)}. Applied {dateOf(l.appliedAt)}. Purpose: {l.purpose}
                    </p>
                  </div>
                  {l.status === "active" && (
                    <div className="ad-actions">
                      {l.nextDue && (
                        <button type="button" className="ad-btn ad-btn-primary" disabled={busy === l.id} onClick={() => act(l.id, "pay", { id: l.id })}>
                          {busy === l.id ? "Paying..." : `Pay EMI ${l.nextDue.no} (${rupees(l.nextDue.amount)})`}
                        </button>
                      )}
                      <button type="button" className="ad-btn ad-btn-outline" onClick={() => setPaying(l)}>Pay off now</button>
                    </div>
                  )}
                </div>

                {l.status === "rejected" && <p className="ad-panel-sub">Reason: {l.reason}</p>}
                {(l.status === "active" || l.status === "closed") && (
                  <dl className="ad-dl">
                    <div><dt>Monthly EMI</dt><dd>{rupees(l.emi)}</dd></div>
                    <div><dt>EMIs paid</dt><dd>{l.paidCount} of {l.months}</dd></div>
                    {l.status === "active" && <div><dt>Still to repay</dt><dd>{rupees(l.outstanding)}</dd></div>}
                    {l.status === "active" && l.nextDue && (
                      <div>
                        <dt>Next EMI due</dt>
                        <dd>
                          {dateOf(l.nextDue.dueDate)}{" "}
                          {l.nextDue.overdue && <span className="ad-badge is-debit">Overdue</span>}
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
                {(l.status === "active" || l.status === "closed") && (
                  <button type="button" className="ad-link-btn" style={{ marginTop: 12 }} onClick={() => openSchedule(l)}>
                    View the month-by-month schedule
                  </button>
                )}
              </article>
            ))}
          </section>
        </>
      )}

      {schedule && (
        <Dialog title={`${schedule.loan.typeLabel}: schedule`} onClose={() => setSchedule(null)}>
          <div className="ad-table-wrap ad-schedule">
            <table className="ad-table">
              <thead>
                <tr><th>#</th><th>Due</th><th className="is-num">EMI</th><th className="is-num">Interest</th><th className="is-num">Balance</th></tr>
              </thead>
              <tbody>
                {schedule.rows.map((x) => (
                  <tr key={x.no}>
                    <td>{x.no}</td>
                    <td>{dateOf(x.dueDate)} {x.paid && <span className="ad-badge is-credit">Paid</span>}</td>
                    <td className="is-num">{rupees(x.emi)}</td>
                    <td className="is-num">{rupees(x.interest)}</td>
                    <td className="is-num">{rupees(x.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ad-modal-actions">
            <button type="button" className="ad-btn ad-btn-primary" onClick={() => setSchedule(null)} autoFocus>Close</button>
          </div>
        </Dialog>
      )}

      {paying && (
        <Dialog title="Pay off this loan now?" onClose={() => setPaying(null)}>
          <p>
            You still owe <strong>{rupees(paying.outstanding)}</strong> on <strong>{paying.ref}</strong>. It is taken from your account at once and the loan
            closes. There is no extra charge for paying early.
          </p>
          <div className="ad-modal-actions">
            <button type="button" className="ad-btn ad-btn-outline" onClick={() => setPaying(null)} autoFocus>Not now</button>
            <button type="button" className="ad-btn ad-btn-primary" disabled={busy === paying.id} onClick={() => act(paying.id, "prepay", { id: paying.id })}>
              {busy === paying.id ? "Paying..." : `Pay ${rupees(paying.outstanding)}`}
            </button>
          </div>
        </Dialog>
      )}
    </UserLayout>
  );
}
