import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// Small building blocks shared by the admin pages.

export function Field({ label, htmlFor, hint, required = true, children }) {
  return (
    <div className="ad-field">
      <label htmlFor={htmlFor}>
        {label}
        {required && (
          <span className="ad-req" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {hint && <p className="ad-hint">{hint}</p>}
    </div>
  );
}

export function TextInput({ id, name, value, onChange, type = "text", ...rest }) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      autoComplete="off"
      required
      {...rest}
    />
  );
}

export function PasswordInput({ id, name, value, onChange }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="ad-pass">
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete="off"
        required
      />
      <button
        type="button"
        className="ad-eye"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <Eye /> : <EyeOff />}
      </button>
    </div>
  );
}

// Inline result of an action (replaces the old toast-only feedback).
export function Notice({ kind, children }) {
  if (!children) return null;
  return (
    <p
      className={`ad-notice is-${kind}`}
      role={kind === "error" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}

export function Pager({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="ad-pager">
      <button
        type="button"
        className="ad-btn ad-btn-outline ad-btn-sm"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span>
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        className="ad-btn ad-btn-outline ad-btn-sm"
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </div>
  );
}

export function Dialog({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="ad-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="ad-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-dialog-title"
      >
        <h2 id="ad-dialog-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}

// Whole rupees show without decimals; anything with paise always shows two (Rs. 2.50).
export const rupees = (n) => {
  const digits = Number(n) % 1 === 0 ? 0 : 2;
  return `Rs. ${Number(n).toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: 2,
  })}`;
};
