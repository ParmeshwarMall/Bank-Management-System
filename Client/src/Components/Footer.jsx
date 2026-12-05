import "../../public/CSS/Footer.css";
import { NavLink } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <div className="footer-logo">
            <span className="footer-logo-mark" aria-hidden="true">
              <i className="fa-solid fa-building-columns"></i>
            </span>
            <span className="footer-logo-text">
              Bharat<span>Bank</span>
            </span>
          </div>
          <p>
            Simple, secure and always-on banking. Open an account, move money
            and track every transaction from one place.
          </p>
        </div>

        <nav className="footer-col" aria-label="Quick links">
          <h2>Quick links</h2>
          <ul>
            <li>
              <NavLink to="/">Home</NavLink>
            </li>
            <li>
              <NavLink to="/services">Services</NavLink>
            </li>
            <li>
              <NavLink to="/about">About us</NavLink>
            </li>
            <li>
              <NavLink to="/contact">Contact us</NavLink>
            </li>
          </ul>
        </nav>

        <div className="footer-col">
          <h2>Get started</h2>
          <ul>
            <li>
              <NavLink to="/userform">Open an account</NavLink>
            </li>
            <li>
              <NavLink to="/passchg">Forgot password</NavLink>
            </li>
            <li>
              <a href="/#login">Customer login</a>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h2>Contact</h2>
          <ul className="footer-contact">
            <li>
              <i className="fa-solid fa-phone" aria-hidden="true"></i>
              <a href="tel:+917706811920">7706811920</a>
            </li>
            <li>
              <i className="fa-solid fa-envelope" aria-hidden="true"></i>
              <a href="mailto:bharat.bank2021@gmail.com">
                bharat.bank2021@gmail.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>
          &copy; {new Date().getFullYear()} Bharat Bank. All rights reserved.
        </p>
        <p>Designed and developed by Parmeshwar Mall</p>
      </div>
    </footer>
  );
}
