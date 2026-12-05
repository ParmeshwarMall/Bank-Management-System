import { NavLink } from "react-router-dom";
import InfoPage, { InfoSection } from "./InfoPage";

const customerServices = [
  {
    name: "Open an account",
    text: "Fill in the online form, confirm your email with a one-time code and upload your photo and signature. Online accounts open with a balance of Rs. 0.",
  },
  {
    name: "Secure login",
    text: "Log in with your username, password and a 6-digit code sent to your email.",
  },
  {
    name: "Send money",
    text: "Transfer to another Bharat Bank account by username. Your balance and history update straight away.",
  },
  {
    name: "Statements",
    text: "See every credit and debit with its date and time. Download the list as a PDF or have it emailed to you.",
  },
  {
    name: "Update your details",
    text: "Change your username, email, phone number or address.",
  },
  {
    name: "Reset your password",
    text: "Forgot it? Get a code by email and choose a new password.",
  },
];

const staffServices = [
  "Open an account for a customer, with an opening balance",
  "Check a customer's balance and view their full details",
  "Record deposits and withdrawals",
  "Transfer money between two accounts",
  "Update a customer's details",
  "Close an account",
  "View one customer's transactions, or every transaction in the bank",
];

const accountTypes = [
  "Savings account",
  "Salary account",
  "Fixed deposit account",
  "Recurring deposit account",
  "NRI account",
];

export default function Services() {
  return (
    <InfoPage
      title="Services"
      lead="What you can do with Bharat Bank online, and who it is for."
    >
      <InfoSection
        title="For customers"
        intro="Available after you open an account and log in."
      >
        <dl className="info-defs">
          {customerServices.map((s) => (
            <div key={s.name}>
              <dt>{s.name}</dt>
              <dd>{s.text}</dd>
            </div>
          ))}
        </dl>
        <div className="info-actions">
          <NavLink to="/userform" className="info-btn info-btn-primary">
            Open an account
          </NavLink>
          <NavLink to="/" className="info-btn info-btn-outline">
            Log in
          </NavLink>
        </div>
      </InfoSection>

      <InfoSection
        title="Account types"
        intro="You choose one when you open an account."
      >
        <ul className="info-chips">
          {accountTypes.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </InfoSection>

      <InfoSection
        title="For bank staff"
        intro="Available after logging in from the Admin tab."
      >
        <ul className="info-list">
          {staffServices.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </InfoSection>

      <InfoSection
        title="Loans and schemes"
        intro="Listed for information."
      >
        <p>
          The home page lists retail loans (housing, vehicle, education and
          loans for senior citizens) and MSME banking, along with links to
          government schemes and banking basics. Loan applications are not
          available online yet.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
