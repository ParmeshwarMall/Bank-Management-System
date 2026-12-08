import { useState, useMemo } from "react";
import { NavLink } from "react-router-dom";
import InfoPage, { InfoSection } from "./InfoPage";
import { emi, schedule, totals } from "./emiMath";
import "../../public/CSS/Emi.css";

const inr = (paise) =>
  `Rs. ${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;

// Works in the browser, no login needed. Nothing is sent anywhere.
export default function EmiCalculator() {
  const [amount, setAmount] = useState("1000000");
  const [rate, setRate] = useState("8.5");
  const [term, setTerm] = useState("20");
  const [unit, setUnit] = useState("years");
  const [showAll, setShowAll] = useState(false);

  const months = Math.round(Number(term) * (unit === "years" ? 12 : 1));
  const paise = Math.round(Number(amount) * 100);
  const r = Number(rate);
  const valid =
    Number.isFinite(paise) && paise >= 100000 && paise <= 1e11 && Number.isFinite(r) && r >= 0 && r <= 40 &&
    Number.isInteger(months) && months >= 1 && months <= 480;

  const result = useMemo(() => {
    if (!valid) return null;
    return { ...totals(paise, r, months), rows: schedule(paise, r, months), emi: emi(paise, r, months) };
  }, [valid, paise, r, months]);

  const interestShare = result ? Math.round((result.interest / result.payable) * 100) : 0;
  const rows = result ? (showAll ? result.rows : result.rows.slice(0, 12)) : [];

  return (
    <InfoPage
      title="EMI calculator"
      lead="Work out the monthly instalment of a loan before you apply. Nothing you type here is saved or sent."
    >
      <InfoSection title="Your loan" intro="Change any number and the result updates.">
        <form className="emi-form" onSubmit={(e) => e.preventDefault()}>
          <label>
            Loan amount (Rs.)
            <input type="number" min="1000" step="1000" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label>
            Interest rate (% a year)
            <input type="number" min="0" max="40" step="0.05" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
          </label>
          <div className="emi-term">
            <label>
              Term
              <input type="number" min="1" step="1" inputMode="numeric" value={term} onChange={(e) => setTerm(e.target.value)} />
            </label>
            <div className="emi-unit" role="group" aria-label="Term unit">
              {["years", "months"].map((u) => (
                <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}>{u}</button>
              ))}
            </div>
          </div>
        </form>
        {!valid && (
          <p className="emi-error" role="alert">
            Enter an amount from Rs. 1,000, a rate from 0 to 40, and a term of up to 40 years.
          </p>
        )}
      </InfoSection>

      {result && (
        <>
          <InfoSection title="What you pay" intro={`Over ${months} months at ${r}% a year.`}>
            <div className="emi-result" aria-live="polite">
              <div className="emi-main">
                <span>Monthly EMI</span>
                <strong>{inr(result.emi)}</strong>
              </div>
              <dl className="emi-sums">
                <div><dt>You borrow</dt><dd>{inr(paise)}</dd></div>
                <div><dt>Total interest</dt><dd>{inr(result.interest)}</dd></div>
                <div><dt>Total you pay back</dt><dd>{inr(result.payable)}</dd></div>
              </dl>
            </div>
            <div className="emi-bar" role="img" aria-label={`${100 - interestShare}% of what you pay is the loan itself and ${interestShare}% is interest`}>
              <span className="emi-bar-principal" style={{ width: `${100 - interestShare}%` }}></span>
              <span className="emi-bar-interest" style={{ width: `${interestShare}%` }}></span>
            </div>
            <p className="emi-legend">
              <span><i className="emi-dot emi-dot-principal"></i> Loan {100 - interestShare}%</span>
              <span><i className="emi-dot emi-dot-interest"></i> Interest {interestShare}%</span>
            </p>
            <div className="emi-actions">
              <NavLink to="/" className="info-btn info-btn-primary">Log in to apply</NavLink>
              <NavLink to="/userform" className="info-btn info-btn-outline">Open an account</NavLink>
            </div>
          </InfoSection>

          <InfoSection title="Month by month" intro="How each EMI splits into interest and repayment.">
            <div className="emi-table-wrap">
              <table className="emi-table">
                <thead>
                  <tr><th>Month</th><th>EMI</th><th>Interest</th><th>Repays loan</th><th>Balance left</th></tr>
                </thead>
                <tbody>
                  {rows.map((x) => (
                    <tr key={x.no}>
                      <td>{x.no}</td><td>{inr(x.emi)}</td><td>{inr(x.interest)}</td><td>{inr(x.principal)}</td><td>{inr(x.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.rows.length > 12 && (
              <button type="button" className="info-btn info-btn-outline emi-more" onClick={() => setShowAll(!showAll)}>
                {showAll ? "Show the first 12 months" : `Show all ${result.rows.length} months`}
              </button>
            )}
          </InfoSection>
        </>
      )}
    </InfoPage>
  );
}
