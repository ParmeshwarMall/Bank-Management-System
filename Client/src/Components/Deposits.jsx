import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import UserLayout from "./UserLayout";
import { Field, TextInput, Notice, Dialog, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

const dateOf = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

const termLabel = (m) => (m % 12 === 0 ? `${m / 12} year${m === 12 ? "" : "s"}` : `${m} months`);

// "If you put in X for this long, you get about Y": the server works it out, so the numbers
// here are always the ones the bank will really use.
function Quote({ api, kind, amount, months }) {
  const [quote, setQuote] = useState(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    setQuote(null);
    setProblem("");
    if (!amount) return undefined;
    const timer = setTimeout(async () => {
      try {
        const res = await axios.post(`${api}/user/deposits/quote`, { kind, amount, months }, { withCredentials: true });
        setQuote(res.data);
      } catch (err) {
        setProblem(apiMessage(err, ""));
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [api, kind, amount, months]);

  if (problem) return <p className="ad-hint">{problem}</p>;
  if (!quote) return null;
  return (
    <p className="ad-quote">
      At {quote.rate}% you put in <strong>{rupees(quote.invested)}</strong> and get about{" "}
      <strong>{rupees(quote.maturity)}</strong> back (interest {rupees(quote.interest)}).
    </p>
  );
}

export default function Deposits(props) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [fd, setFd] = useState({ amount: "", months: "12" });
  const [rd, setRd] = useState({ installment: "", months: "12" });
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(null); // { kind, text }
  const [closing, setClosing] = useState(null); // deposit about to be closed early

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await axios.get(`${props.api}/user/deposits`, { withCredentials: true });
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

  const act = async (key, path, body, after) => {
    setBusy(key);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/user/deposits/${path}`, body, { withCredentials: true });
      setResult({ kind: "success", text: res.data.message });
      after?.();
      await load();
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    } finally {
      setBusy("");
      setClosing(null);
    }
  };

  const limits = data?.limits;
  const rates = data?.rates;
  const active = (data?.deposits ?? []).filter((d) => d.status === "active");
  const past = (data?.deposits ?? []).filter((d) => d.status !== "active");

  return (
    <UserLayout
      api={props.api}
      title="Deposits"
      subtitle="Put money aside to earn more interest than a savings account. Fixed deposits are one lump sum, recurring deposits are a little every month."
    >
      {rates && (
        <p className="ad-rates" aria-label="Interest rates">
          <span>Savings <strong>{rates.savings}%</strong></span>
          <span>Fixed deposit <strong>{rates.fd}%</strong></span>
          <span>Recurring deposit <strong>{rates.rd}%</strong></span>
          <span className="ad-rates-note">a year. The rate is fixed on the day you open a deposit.</span>
        </p>
      )}

      {result && <Notice kind={result.kind}>{result.text}</Notice>}
      {error && (
        <Notice kind="error">
          Could not load your deposits.{" "}
          <button type="button" className="ad-link-btn" onClick={load}>Try again</button>
        </Notice>
      )}
      {loading && !data && <p className="ad-count">Loading...</p>}

      {limits && (
        <div className="ad-two-panels">
          <form
            className="ad-panel"
            onSubmit={(e) => {
              e.preventDefault();
              act("fd", "fd", fd, () => setFd({ ...fd, amount: "" }));
            }}
          >
            <h2>Open a fixed deposit</h2>
            <p className="ad-panel-sub">One amount, locked for the term, paid back with interest at the end.</p>
            <div className="ad-form">
              <Field label="Amount (Rs.)" htmlFor="fd-amount" hint={`Between ${rupees(limits.fdMin)} and ${rupees(limits.fdMax)}`}>
                <TextInput id="fd-amount" type="number" min={limits.fdMin} step="0.01" inputMode="decimal" value={fd.amount} onChange={(e) => setFd({ ...fd, amount: e.target.value })} />
              </Field>
              <Field label="Term" htmlFor="fd-months">
                <select id="fd-months" className="ad-select" value={fd.months} onChange={(e) => setFd({ ...fd, months: e.target.value })}>
                  {limits.tenures.map((m) => <option key={m} value={m}>{termLabel(m)}</option>)}
                </select>
              </Field>
              <Quote api={props.api} kind="fd" amount={fd.amount} months={fd.months} />
              <div className="ad-actions">
                <button type="submit" className="ad-btn ad-btn-primary" disabled={busy === "fd"}>
                  {busy === "fd" ? "Opening..." : "Open fixed deposit"}
                </button>
              </div>
            </div>
          </form>

          <form
            className="ad-panel"
            onSubmit={(e) => {
              e.preventDefault();
              act("rd", "rd", rd, () => setRd({ ...rd, installment: "" }));
            }}
          >
            <h2>Open a recurring deposit</h2>
            <p className="ad-panel-sub">Save a fixed amount every month. The first installment is paid today.</p>
            <div className="ad-form">
              <Field label="Monthly installment (Rs.)" htmlFor="rd-amount" hint={`Between ${rupees(limits.rdMin)} and ${rupees(limits.rdMax)}`}>
                <TextInput id="rd-amount" type="number" min={limits.rdMin} step="0.01" inputMode="decimal" value={rd.installment} onChange={(e) => setRd({ ...rd, installment: e.target.value })} />
              </Field>
              <Field label="Term" htmlFor="rd-months">
                <select id="rd-months" className="ad-select" value={rd.months} onChange={(e) => setRd({ ...rd, months: e.target.value })}>
                  {limits.tenures.map((m) => <option key={m} value={m}>{termLabel(m)}</option>)}
                </select>
              </Field>
              <Quote api={props.api} kind="rd" amount={rd.installment} months={rd.months} />
              <div className="ad-actions">
                <button type="submit" className="ad-btn ad-btn-primary" disabled={busy === "rd"}>
                  {busy === "rd" ? "Opening..." : "Open recurring deposit"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {data && (
        <section aria-label="Your deposits" style={{ marginTop: 32 }}>
          <h2 className="ad-section-title">Your deposits</h2>
          {active.length === 0 && (
            <div className="ad-table-wrap"><p className="ad-empty">You have no active deposits.</p></div>
          )}
          {active.map((d) => (
            <article className="ad-panel ad-panel-wide ad-deposit" key={d.id}>
              <div className="ad-app-head">
                <div>
                  <h2>{d.kind === "FD" ? "Fixed deposit" : "Recurring deposit"} <span className="ad-ref">{d.ref}</span></h2>
                  <p className="ad-panel-sub">
                    {d.rate}% for {termLabel(d.months)}. Opened {dateOf(d.openedAt)}, ends {dateOf(d.maturityDate)}.
                  </p>
                </div>
                <div className="ad-actions">
                  {d.kind === "RD" && d.nextInstallment?.due && (
                    <button type="button" className="ad-btn ad-btn-primary" disabled={busy === d.id} onClick={() => act(d.id, "pay", { id: d.id })}>
                      {busy === d.id ? "Paying..." : `Pay installment ${d.nextInstallment.no}`}
                    </button>
                  )}
                  <button type="button" className="ad-btn ad-btn-outline" onClick={() => setClosing(d)}>
                    Close early
                  </button>
                </div>
              </div>
              <dl className="ad-dl">
                {d.kind === "FD" ? (
                  <>
                    <div><dt>Amount</dt><dd>{rupees(d.amount)}</dd></div>
                    <div><dt>Pays at the end</dt><dd>{rupees(d.maturityAmount)}</dd></div>
                  </>
                ) : (
                  <>
                    <div><dt>Monthly installment</dt><dd>{rupees(d.installment)}</dd></div>
                    <div><dt>Paid so far</dt><dd>{d.paidCount} of {d.months} ({rupees(d.totalPaid)})</dd></div>
                    <div><dt>Pays at the end if every installment is on time</dt><dd>{rupees(d.projectedMaturity)}</dd></div>
                    <div>
                      <dt>Next installment</dt>
                      <dd>
                        {d.nextInstallment
                          ? `${d.nextInstallment.due ? "Due now, " : "Due "}${dateOf(d.nextInstallment.dueDate)}`
                          : "All paid"}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            </article>
          ))}

          {past.length > 0 && (
            <>
              <h2 className="ad-section-title" style={{ marginTop: 28 }}>Past deposits</h2>
              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead>
                    <tr><th>Deposit</th><th>Term</th><th>Ended</th><th>How</th><th className="is-num">Paid back</th></tr>
                  </thead>
                  <tbody>
                    {past.map((d) => (
                      <tr key={d.id}>
                        <td>{d.kind} <span className="ad-ref">{d.ref}</span></td>
                        <td>{termLabel(d.months)} at {d.rate}%</td>
                        <td>{dateOf(d.settledAt)}</td>
                        <td>{d.status === "matured" ? "Reached its term" : "Closed early"}</td>
                        <td className="is-num">{rupees(d.payout)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {closing && (
        <Dialog title="Close this deposit early?" onClose={() => setClosing(null)}>
          <p>
            Closing <strong>{closing.ref}</strong> before its term earns only the savings rate ({rates?.savings}%)
            instead of {closing.rate}%. You would get <strong>{rupees(closing.earlyPayout)}</strong> back in your account today.
          </p>
          <div className="ad-modal-actions">
            <button type="button" className="ad-btn ad-btn-outline" onClick={() => setClosing(null)} autoFocus>Keep it</button>
            <button type="button" className="ad-btn ad-btn-danger" disabled={busy === closing.id} onClick={() => act(closing.id, "close", { id: closing.id })}>
              {busy === closing.id ? "Closing..." : "Close early"}
            </button>
          </div>
        </Dialog>
      )}
    </UserLayout>
  );
}
