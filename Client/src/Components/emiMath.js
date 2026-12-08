// EMI maths for the calculator. This is a copy of Server/utils/loanMath.js so the
// public calculator works without logging in; a test checks the two agree.
// Money is whole paise; the rate is percent a year.

// The same EMI is paid every month. rate 0 just splits the principal evenly.
export const emi = (principal, ratePct, months) => {
  const r = ratePct / 12 / 100;
  if (r === 0) return Math.round(principal / months);
  const f = Math.pow(1 + r, months);
  return Math.round((principal * r * f) / (f - 1));
};

// Month by month: how much of each EMI is interest and how much repays the loan.
// The last EMI is adjusted so the balance ends at exactly 0 (rounding leaves a few paise).
export const schedule = (principal, ratePct, months) => {
  const r = ratePct / 12 / 100;
  const monthly = emi(principal, ratePct, months);
  let balance = principal;
  const rows = [];
  for (let no = 1; no <= months; no++) {
    const interest = Math.round(balance * r);
    let part = monthly - interest;
    let pay = monthly;
    if (no === months || part > balance) {
      part = balance;
      pay = balance + interest;
    }
    balance -= part;
    rows.push({ no, emi: pay, interest, principal: part, balance });
  }
  return rows;
};

export const totals = (principal, ratePct, months) => {
  const rows = schedule(principal, ratePct, months);
  const payable = rows.reduce((s, x) => s + x.emi, 0);
  return { emi: emi(principal, ratePct, months), payable, interest: payable - principal };
};
