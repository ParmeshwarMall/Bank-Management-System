// The loans the bank offers (the ones listed on the home page). Amounts are paise.
const rupees = (n) => n * 100;

export const loanProducts = {
  housing: { label: "Housing loan", rate: 8.5, minAmount: rupees(100000), maxAmount: rupees(10000000), maxMonths: 240 },
  vehicle: { label: "Vehicle loan", rate: 9.5, minAmount: rupees(50000), maxAmount: rupees(2000000), maxMonths: 84 },
  education: { label: "Education loan", rate: 9.0, minAmount: rupees(50000), maxAmount: rupees(5000000), maxMonths: 120 },
  senior: { label: "Loan for senior citizens", rate: 8.0, minAmount: rupees(10000), maxAmount: rupees(500000), maxMonths: 60 },
  msme: { label: "MSME business loan", rate: 10.0, minAmount: rupees(100000), maxAmount: rupees(2500000), maxMonths: 84 },
};

export const MIN_MONTHS = 6;
export const MAX_ACTIVE_LOANS = 3;

// The product list as the API shows it (amounts in rupees).
export const productList = () =>
  Object.entries(loanProducts).map(([key, p]) => ({
    key,
    label: p.label,
    rate: p.rate,
    minAmount: p.minAmount / 100,
    maxAmount: p.maxAmount / 100,
    minMonths: MIN_MONTHS,
    maxMonths: p.maxMonths,
  }));
