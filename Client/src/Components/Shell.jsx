import "../../public/CSS/Admin.css";
import "../../public/CSS/AdminPages.css";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

// Shell shared by the admin and customer areas: sidebar (top bar on phones) + page header.
export default function Shell({
  api,
  title,
  subtitle,
  actions,
  children,
  groups,
  homePath,
  logoutPath,
  label,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onDashboard = pathname === homePath;

  const logout = async () => {
    try {
      await axios.post(`${api}${logoutPath}`, {}, { withCredentials: true });
      toast.success("Logged out successfully!", { position: "top-center" });
      navigate("/");
      window.location.reload();
    } catch (error) {
      console.error("Logout failed:", error);
      toast.error("Error logging out!", { position: "top-center" });
    }
  };

  const linkClass = ({ isActive }) =>
    `ad-nav-link${isActive ? " is-current" : ""}`;

  return (
    <div className="ad">
      <aside className="ad-side">
        <div className="ad-side-top">
          <NavLink to={homePath} className="ad-brand">
            Bharat<span>Bank</span>
          </NavLink>
          <button
            type="button"
            className="ad-menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="ad-nav"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <i
              className={`fa-solid ${menuOpen ? "fa-xmark" : "fa-bars"}`}
              aria-hidden="true"
            ></i>
          </button>
        </div>

        <nav
          id="ad-nav"
          aria-label={label}
          className={`ad-nav${menuOpen ? " is-open" : ""}`}
        >
          <NavLink
            to={homePath}
            className={linkClass}
            onClick={() => setMenuOpen(false)}
          >
            <i className="fa-solid fa-gauge" aria-hidden="true"></i>
            Dashboard
          </NavLink>
          {groups.map((g) => (
            <div className="ad-nav-group" key={g.title}>
              <p>{g.title}</p>
              {g.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={linkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  <i className={item.icon} aria-hidden="true"></i>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
          <button type="button" className="ad-logout" onClick={logout}>
            <i className="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
            Log out
          </button>
        </nav>
      </aside>

      <main className="ad-main">
        <header className="ad-head">
          <div>
            {!onDashboard && (
              <NavLink to={homePath} className="ad-back">
                <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
                Back to dashboard
              </NavLink>
            )}
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actions && <div className="ad-head-actions">{actions}</div>}
        </header>
        {children}
      </main>
    </div>
  );
}
