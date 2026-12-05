import { useState } from "react";
import axios from "axios";
import { NavLink, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "react-toastify";
import "../../public/CSS/AccountForm.css";
import AdminLayout from "./AdminLayout";

const emptyUser = {
  name: "",
  fname: "",
  dob: "",
  email: "",
  otp: "",
  contact: "",
  aadhaar: "",
  pan: "",
  username: "",
  password: "",
  image: null,
  signature: null,
  acctype: "",
  amount: "",
  add: "",
};

const accountTypes = [
  { value: "Saving account", label: "Savings account" },
  { value: "Salary account", label: "Salary account" },
  { value: "Fixes deposite account", label: "Fixed deposit account" },
  { value: "Recurring deposite account", label: "Recurring deposit account" },
  { value: "NRI account", label: "NRI account" },
];

function Field({ label, htmlFor, hint, optional, required, full, children }) {
  return (
    <div className={`af-field${full ? " af-full" : ""}`}>
      <label htmlFor={htmlFor}>
        {label}
        {required && (
          <span className="af-req" aria-hidden="true">
            {" "}
            *
          </span>
        )}
        {optional && <span className="af-optional"> (optional)</span>}
      </label>
      {children}
      {hint && <p className="af-hint">{hint}</p>}
    </div>
  );
}

// One form for both the public sign-up page and the admin "open account" page.
// mode="public" -> /user/register, opens with a zero balance.
// mode="admin"  -> /admin/form, admin sets the opening balance.
export default function AccountForm({ api, mode }) {
  const isAdmin = mode === "admin";
  const navigate = useNavigate();

  const [user, setUser] = useState(emptyUser);
  const [gender, setGender] = useState("Male"); // shown on the form, not stored by the server
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isotpsend, setIsotpsend] = useState(false);
  const [isVerify, setIsVerify] = useState(false);
  const [busy, setBusy] = useState(false);

  const authOpts = isAdmin ? { withCredentials: true } : {};
  const backTo = isAdmin ? "/admdashboard" : "/";
  const backLabel = isAdmin ? "Back to dashboard" : "Back to home";

  const handleInputs = (e) => {
    const { name, value, files } = e.target;
    setUser((prev) => ({ ...prev, [name]: files ? files[0] || null : value }));
  };

  const sendOtp = async () => {
    const { email } = user;
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("Enter a valid email address", { position: "top-center" });
      return;
    }
    const toastId = toast.loading("Sending OTP, please wait...", {
      position: "top-center",
    });
    try {
      const verifyUrl = isAdmin
        ? `${api}/admin/verifyEmail`
        : `${api}/user/verifyEmail`;
      await axios.post(verifyUrl, { email }, authOpts);
      setIsotpsend(true);
      toast.update(toastId, {
        render: "OTP sent successfully!",
        type: "success",
        isLoading: false,
        autoClose: 3000,
      });
    } catch (error) {
      const msg =
        typeof error.response?.data === "string"
          ? error.response.data
          : "Something went wrong!";
      toast.update(toastId, {
        render: msg,
        type: "error",
        isLoading: false,
        autoClose: 3000,
      });
    }
  };

  const verifyOTP = async () => {
    try {
      const res = await axios.post(`${api}/user/checkOtp`, {
        purpose: "register",
        key: user.email,
        otp: user.otp,
      });
      if (res.data.valid) {
        toast.success("Email Verification Success", { position: "top-center" });
        setIsVerify(true);
      } else {
        toast.error("Invalid OTP", { position: "top-center" });
      }
    } catch {
      toast.error("Invalid OTP", { position: "top-center" });
    }
  };

  const changeEmail = () => {
    setIsotpsend(false);
    setIsVerify(false);
    setUser((prev) => ({ ...prev, otp: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!user.image || !user.signature) {
      return toast.warn("Image and Signature are required", {
        position: "top-center",
      });
    }

    setBusy(true);
    const toastId = toast.loading("Submitting your details...", {
      position: "top-center",
    });

    const formData = new FormData();
    Object.keys(user).forEach((key) => {
      if (key === "amount" && !isAdmin) return;
      if (user[key]) formData.append(key, user[key]);
    });

    try {
      const endpoint = isAdmin ? `${api}/admin/form` : `${api}/user/register`;
      const res = await axios.post(endpoint, formData, {
        ...authOpts,
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.dismiss(toastId);
      if (res.status === 201) {
        toast.success(res.data.message, { position: "top-center" });
        setUser(emptyUser);
        setIsotpsend(false);
        setIsVerify(false);
        if (!isAdmin) setTimeout(() => navigate("/"), 2000);
      } else {
        toast.warn(res.data.message, { position: "top-center" });
      }
    } catch (err) {
      toast.dismiss(toastId);
      if (err.response && err.response.data.message) {
        toast.error(err.response.data.message, { position: "top-center" });
      } else {
        toast.error("Server Error: " + err.message, { position: "top-center" });
      }
    } finally {
      setBusy(false);
    }
  };

  // Which sections are complete (drives the checklist on the left).
  const has = (...keys) => keys.every((k) => Boolean(user[k]));
  const steps = [
    {
      id: "af-personal",
      label: "Personal details",
      done: has("name", "fname", "dob", "add"),
    },
    {
      id: "af-contact",
      label: "Contact and email",
      done: has("contact") && isVerify,
    },
    { id: "af-identity", label: "Identity", done: has("aadhaar") },
    {
      id: "af-account",
      label: "Account",
      done:
        has("acctype", "username", "password") && (!isAdmin || has("amount")),
    },
    { id: "af-documents", label: "Documents", done: has("image", "signature") },
  ];

  const formEl = (
    <form className="af-form" onSubmit={handleSubmit}>
      {/* ---- Personal ---- */}
      <section className="af-section" id="af-personal" aria-labelledby="af-personal-title">
        <h2 id="af-personal-title">Personal details</h2>
        <div className="af-grid">
          <Field required label="Full name" htmlFor="af-name" full>
            <input
              id="af-name"
              type="text"
              name="name"
              autoComplete="name"
              value={user.name}
              onChange={handleInputs}
              required
            />
          </Field>
          <Field required label="Father's name" htmlFor="af-fname">
            <input
              id="af-fname"
              type="text"
              name="fname"
              value={user.fname}
              onChange={handleInputs}
              required
            />
          </Field>
          <Field required label="Date of birth" htmlFor="af-dob">
            <input
              id="af-dob"
              type="date"
              name="dob"
              autoComplete="bday"
              value={user.dob}
              onChange={handleInputs}
              required
            />
          </Field>
          <div className="af-field af-full" role="radiogroup" aria-labelledby="af-gender-label">
            <span id="af-gender-label" className="af-label">
              Gender
              <span className="af-req" aria-hidden="true">
                {" "}
                *
              </span>
            </span>
            <div className="af-radios">
              {["Male", "Female"].map((g) => (
                <label key={g} className="af-radio">
                  <input
                    type="radio"
                    name="gender"
                    value={g}
                    checked={gender === g}
                    onChange={() => setGender(g)}
                  />
                  {g}
                </label>
              ))}
            </div>
          </div>
          <Field required label="Address" htmlFor="af-add" full>
            <input
              id="af-add"
              type="text"
              name="add"
              autoComplete="street-address"
              value={user.add}
              onChange={handleInputs}
              required
            />
          </Field>
        </div>
      </section>

      {/* ---- Contact + email ---- */}
      <section className="af-section" id="af-contact" aria-labelledby="af-contact-title">
        <h2 id="af-contact-title">Contact and email</h2>
        <div className="af-grid">
          <Field
            required
            label="Mobile number"
            htmlFor="af-contact-no"
            hint="10 digits"
          >
            <input
              id="af-contact-no"
              type="tel"
              name="contact"
              inputMode="numeric"
              autoComplete="tel-national"
              pattern="\d{10}"
              maxLength={10}
              value={user.contact}
              onChange={handleInputs}
              required
            />
          </Field>

          <Field required label="Email" htmlFor="af-email">
            <div className="af-inline">
              <input
                id="af-email"
                type="email"
                name="email"
                autoComplete="email"
                value={user.email}
                onChange={handleInputs}
                disabled={isotpsend}
                required
              />
              {!isotpsend && (
                <button
                  type="button"
                  className="af-btn af-btn-outline"
                  onClick={sendOtp}
                >
                  Send OTP
                </button>
              )}
              {isotpsend && (
                <button
                  type="button"
                  className="af-btn af-btn-plain"
                  onClick={changeEmail}
                >
                  Change
                </button>
              )}
            </div>
          </Field>

          {isotpsend && !isVerify && (
            <Field
              required
              label="Enter the 6-digit code"
              htmlFor="af-otp"
              hint="We emailed it to you. It expires in 10 minutes."
              full
            >
              <div className="af-inline af-inline-narrow">
                <input
                  id="af-otp"
                  type="text"
                  name="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={user.otp}
                  onChange={handleInputs}
                />
                <button
                  type="button"
                  className="af-btn af-btn-primary"
                  onClick={verifyOTP}
                  disabled={user.otp.length < 6}
                >
                  Verify
                </button>
              </div>
            </Field>
          )}

          {isVerify && (
            <p className="af-verified af-full" role="status">
              <i className="fa-solid fa-circle-check" aria-hidden="true"></i>
              Email verified
            </p>
          )}
        </div>
      </section>

      {/* ---- Identity ---- */}
      <section className="af-section" id="af-identity" aria-labelledby="af-identity-title">
        <h2 id="af-identity-title">Identity</h2>
        <div className="af-grid">
          <Field required label="Aadhaar number" htmlFor="af-aadhaar" hint="12 digits">
            <input
              id="af-aadhaar"
              type="text"
              name="aadhaar"
              inputMode="numeric"
              pattern="\d{12}"
              maxLength={12}
              value={user.aadhaar}
              onChange={handleInputs}
              required
            />
          </Field>
          <Field label="PAN" htmlFor="af-pan" optional>
            <input
              id="af-pan"
              type="text"
              name="pan"
              maxLength={10}
              autoCapitalize="characters"
              value={user.pan}
              onChange={handleInputs}
            />
          </Field>
        </div>
      </section>

      {/* ---- Account ---- */}
      <section className="af-section" id="af-account" aria-labelledby="af-account-title">
        <h2 id="af-account-title">Account</h2>
        <div className="af-grid">
          <Field required label="Type of account" htmlFor="af-acctype">
            <select
              id="af-acctype"
              name="acctype"
              value={user.acctype}
              onChange={handleInputs}
              required
            >
              <option value="" disabled>
                Select one
              </option>
              {accountTypes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>

          {isAdmin ? (
            <Field required label="Opening balance (Rs.)" htmlFor="af-amount">
              <input
                id="af-amount"
                type="number"
                name="amount"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={user.amount}
                onChange={handleInputs}
                required
              />
            </Field>
          ) : (
            <Field
              label="Opening balance"
              htmlFor="af-amount-fixed"
              hint="Online accounts open with zero balance. Bank staff add deposits."
            >
              <input id="af-amount-fixed" type="text" value="Rs. 0" disabled />
            </Field>
          )}

          <Field required label="Username" htmlFor="af-username">
            <input
              id="af-username"
              type="text"
              name="username"
              autoComplete="username"
              value={user.username}
              onChange={handleInputs}
              required
            />
          </Field>

          <Field required label="Password" htmlFor="af-password" hint="At least 6 characters">
            <div className="af-pass">
              <input
                id="af-password"
                type={passwordVisible ? "text" : "password"}
                name="password"
                autoComplete="new-password"
                minLength={6}
                value={user.password}
                onChange={handleInputs}
                required
              />
              <button
                type="button"
                className="af-eye"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                onClick={() => setPasswordVisible(!passwordVisible)}
              >
                {passwordVisible ? <Eye /> : <EyeOff />}
              </button>
            </div>
          </Field>
        </div>
      </section>

      {/* ---- Documents ---- */}
      <section className="af-section" id="af-documents" aria-labelledby="af-documents-title">
        <h2 id="af-documents-title">Documents</h2>
        <div className="af-grid">
          <Field required label="Photo" htmlFor="af-image" hint="JPG or PNG">
            <input
              id="af-image"
              className="af-file"
              type="file"
              name="image"
              accept="image/*"
              onChange={handleInputs}
              required
            />
          </Field>
          <Field required label="Signature" htmlFor="af-signature" hint="JPG or PNG">
            <input
              id="af-signature"
              className="af-file"
              type="file"
              name="signature"
              accept="image/*"
              onChange={handleInputs}
              required
            />
          </Field>
        </div>
      </section>

      <div className="af-submit">
        <button
          type="submit"
          className="af-btn af-btn-primary af-btn-lg"
          disabled={!isVerify || busy}
        >
          {busy ? "Submitting..." : "Open account"}
        </button>
        {!isVerify && (
          <p className="af-hint">Verify your email to enable this button.</p>
        )}
      </div>
    </form>
  );

  if (isAdmin) {
    return (
      <AdminLayout
        api={api}
        title="Open a customer account"
        subtitle="Enter the customer's details and set the opening balance."
      >
        <div className="af af-embedded">
          <p className="af-required-note af-plain-note">
            Fields marked <span className="af-req" aria-hidden="true">*</span>{" "}
            are required.
          </p>
          {formEl}
        </div>
      </AdminLayout>
    );
  }

  return (
    <div className="af">
      <div className="af-banner">
        <header className="af-top">
          <NavLink to="/" className="af-brand">
            Bharat<span>Bank</span>
          </NavLink>
          <NavLink to={backTo} className="af-back">
            <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
            {backLabel}
          </NavLink>
        </header>
        <div className="af-banner-inner">
          <h1>{isAdmin ? "Open a customer account" : "Open an account"}</h1>
          <p>
            {isAdmin
              ? "Enter the customer's details and set the opening balance."
              : "Fill in your details. We'll confirm your email with a one-time code before you submit."}
          </p>
          <p className="af-required-note">
            Fields marked <span className="af-req" aria-hidden="true">*</span>{" "}
            are required.
          </p>
        </div>
      </div>

      <div className="af-layout">
        <nav className="af-steps" aria-label="Form sections">
          <ol>
            {steps.map((s, i) => (
              <li key={s.id} className={s.done ? "is-done" : ""}>
                <a href={`#${s.id}`}>
                  <span className="af-step-mark" aria-hidden="true">
                    {s.done ? <i className="fa-solid fa-check"></i> : i + 1}
                  </span>
                  {s.label}
                  {s.done && <span className="af-sr"> (complete)</span>}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {formEl}
      </div>
    </div>
  );
}
