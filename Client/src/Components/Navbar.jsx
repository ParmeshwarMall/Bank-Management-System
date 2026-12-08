import React, { useState } from "react";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import { NavLink } from "react-router-dom";
import "../../public/CSS/Navbar.css";

const links = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About us" },
  { to: "/emi", label: "EMI calculator" },
  { to: "/services", label: "Services" },
  { to: "/contact", label: "Contact us" },
];

export default function Navbar() {
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className="navBar">
      <div className="nav-inner">
        <NavLink to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <i className="fa-solid fa-building-columns"></i>
          </span>
          <span className="brand-text">
            Bharat<span>Bank</span>
          </span>
        </NavLink>

        <nav
          id="main-nav"
          aria-label="Main"
          className={`nav-menu ${isMobileMenuOpen ? "active" : ""}`}
        >
          <ul className="nav-items">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.to === "/"}
                  className={({ isActive }) =>
                    `nav-link${isActive ? " is-active" : ""}`
                  }
                  onClick={closeMenu}
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <NavLink to="/userform" className="nav-cta" onClick={closeMenu}>
            Open account
          </NavLink>
        </nav>

        <button
          type="button"
          className="mobile-menu-icon"
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="main-nav"
          onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </header>
  );
}
