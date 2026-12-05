import { NavLink } from "react-router-dom";
import InfoPage, { InfoSection } from "./InfoPage";

const faqs = [
  {
    q: "How do I log in?",
    a: "Go to the home page, choose Customer, and enter your username and password. We then email a 6-digit code to the address on your account. Enter it to finish logging in. The code expires after 10 minutes.",
  },
  {
    q: "I forgot my password. What do I do?",
    a: "Use Forgot password on the login form. Enter your username, type the code we email you, then choose a new password.",
  },
  {
    q: "How do I open an account?",
    a: "Choose Open an account, fill in the form and confirm your email with a one-time code. You will also upload a photo and your signature. Online accounts open with a balance of Rs. 0.",
  },
  {
    q: "How do I get my statement?",
    a: "Log in, open Transaction history, then download it as a PDF or choose Email to me.",
  },
  {
    q: "How do I send money?",
    a: "Open Send money, enter the receiver's username and the amount. The transfer only goes through if your balance is enough.",
  },
  {
    q: "How do I change my phone number or address?",
    a: "Open Update details from your dashboard and save your changes.",
  },
];

export default function Contact() {
  return (
    <InfoPage
      title="Contact us"
      lead="Questions about your account or the application? Reach us by phone or email."
    >
      <InfoSection title="Get in touch">
        <div className="info-contact">
          <a href="tel:+917706811920" className="info-contact-item">
            <span className="info-contact-label">Phone</span>
            <strong>7706811920</strong>
            <span>Available 24x7</span>
          </a>
          <a
            href="mailto:bharat.bank2021@gmail.com"
            className="info-contact-item"
          >
            <span className="info-contact-label">Email</span>
            <strong>bharat.bank2021@gmail.com</strong>
            <span>We reply as soon as we can</span>
          </a>
        </div>
      </InfoSection>

      <InfoSection
        title="Help without waiting"
        intro="Most things you can do yourself."
      >
        <ul className="info-list">
          <li>
            <NavLink to="/passchg" className="info-link">
              Reset a forgotten password
            </NavLink>
          </li>
          <li>
            <NavLink to="/userform" className="info-link">
              Open an account
            </NavLink>
          </li>
          <li>
            <NavLink to="/services" className="info-link">
              See everything you can do online
            </NavLink>
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="Common questions">
        <div className="info-faq">
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </InfoSection>
    </InfoPage>
  );
}
