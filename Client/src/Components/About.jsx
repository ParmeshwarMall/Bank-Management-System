import { NavLink } from "react-router-dom";
import InfoPage, { InfoSection } from "./InfoPage";

const protections = [
  {
    title: "Passwords are never stored as text",
    text: "They are saved in an encrypted (hashed) form, so nobody can read them back.",
  },
  {
    title: "A code on every customer login",
    text: "After your password, we email a 6-digit code to the address on your account. It works once and expires after 10 minutes.",
  },
  {
    title: "Sessions end after one hour",
    text: "You are signed out automatically, and you can log out at any time.",
  },
  {
    title: "Every rupee is recorded",
    text: "Each credit and debit is saved with its date and time. A transfer is only made if the sender has enough balance.",
  },
  {
    title: "Repeated guesses are blocked",
    text: "Too many login, code or reset attempts in a short time are temporarily refused.",
  },
];

export default function About() {
  return (
    <InfoPage
      title="About Bharat Bank"
      lead="Bharat Bank is an online banking application for customers and bank staff. You can open an account, move money and keep track of every transaction from one place."
    >
      <InfoSection
        title="What it does"
        intro="One system with two sides: a customer area and a staff area."
      >
        <div className="info-two">
          <div>
            <h3>Customers can</h3>
            <ul className="info-list">
              <li>Open an account online and verify their email</li>
              <li>Log in with a password and an emailed code</li>
              <li>Send money to another account by username</li>
              <li>View, download or email their statement</li>
              <li>Update their contact details and reset a forgotten password</li>
            </ul>
          </div>
          <div>
            <h3>Bank staff can</h3>
            <ul className="info-list">
              <li>Open and close customer accounts</li>
              <li>Check balances and view customer details</li>
              <li>Record deposits, withdrawals and transfers</li>
              <li>Update customer details</li>
              <li>See every customer and every transaction</li>
            </ul>
          </div>
        </div>
      </InfoSection>

      <InfoSection title="Our mission">
        <p className="info-statement">
          To empower individuals and businesses by delivering banking that is
          simple to use and easy to trust.
        </p>
      </InfoSection>

      <InfoSection title="Our goals">
        <ul className="info-list">
          <li>
            Keep the platform easy to use for everyone, whatever their
            technical experience.
          </li>
          <li>
            Cover the everyday banking tasks people actually need, from opening
            an account to getting a statement.
          </li>
          <li>Protect customers' money and personal information.</li>
          <li>
            Help people learn: the home page links to government schemes and
            banking basics.
          </li>
        </ul>
      </InfoSection>

      <InfoSection
        title="How we protect your account"
        intro="These protections are built into the application today."
      >
        <dl className="info-defs">
          {protections.map((p) => (
            <div key={p.title}>
              <dt>{p.title}</dt>
              <dd>{p.text}</dd>
            </div>
          ))}
        </dl>
      </InfoSection>

      <InfoSection title="Who built it">
        <p>
          Bharat Bank was designed and developed by Parmeshwar Mall. Questions
          or feedback are welcome on the{" "}
          <NavLink to="/contact" className="info-link">
            contact page
          </NavLink>
          .
        </p>
      </InfoSection>
    </InfoPage>
  );
}
