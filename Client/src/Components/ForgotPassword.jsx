import { useState } from "react";
import axios from "axios";
import { NavLink } from "react-router-dom";
import "../../public/CSS/AdminPages.css";
import "../../public/CSS/Auth.css";
import { Field, TextInput, PasswordInput, Notice } from "./AdminKit";

// Three steps: username -> emailed code -> new password.
export default function ForgotPassword(props) {
  const [stage, setStage] = useState("username"); // username | code | password | done
  const [user, setUser] = useState({ username: "", password: "", otp: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { kind, text }

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const run = async (fn) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (err) {
      setMessage({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const sendCode = (e) => {
    e.preventDefault();
    run(async () => {
      try {
        await axios.post(`${props.api}/user/verifyUser`, {
          username: user.username,
        });
        setStage("code");
        setMessage({
          kind: "success",
          text: "We emailed a 6-digit code to the address on your account.",
        });
      } catch (err) {
        if (err.response?.status === 404) {
          setMessage({ kind: "error", text: "No account with that username." });
        } else if (err.response?.status === 429) {
          setMessage({ kind: "error", text: String(err.response.data) });
        } else {
          throw err;
        }
      }
    });
  };

  const checkCode = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await axios.post(`${props.api}/user/checkOtp`, {
        purpose: "reset",
        key: user.username,
        otp: user.otp,
      });
      if (res.data.valid) {
        setStage("password");
      } else {
        setMessage({ kind: "error", text: "That code is wrong or has expired." });
      }
    });
  };

  const changePassword = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await axios.post(`${props.api}/user/passwordChange`, user);
      const text = String(res.data);
      if (text === "Password change successfully!") {
        setStage("done");
      } else {
        setMessage({ kind: "error", text });
      }
    });
  };

  const restart = () => {
    setStage("username");
    setUser({ username: "", password: "", otp: "" });
    setMessage(null);
  };

  const steps = ["Username", "Code", "New password"];
  const stepIndex = { username: 0, code: 1, password: 2, done: 3 }[stage];

  return (
    <div className="fp">
      <header className="fp-top">
        <NavLink to="/" className="fp-brand">
          Bharat<span>Bank</span>
        </NavLink>
        <NavLink to="/" className="fp-back">
          <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
          Back to home
        </NavLink>
      </header>

      <main className="fp-main">
        <h1>Reset your password</h1>
        <p className="fp-lede">
          We'll email a one-time code to the address on your account.
        </p>

        <ol className="fp-steps" aria-label="Progress">
          {steps.map((s, i) => (
            <li
              key={s}
              className={i < stepIndex ? "is-done" : i === stepIndex ? "is-now" : ""}
              aria-current={i === stepIndex ? "step" : undefined}
            >
              <span aria-hidden="true">
                {i < stepIndex ? <i className="fa-solid fa-check"></i> : i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>

        {stage === "username" && (
          <form className="ad-panel" onSubmit={sendCode}>
            <div className="ad-form">
              <Field label="Username" htmlFor="fp-username">
                <TextInput
                  id="fp-username"
                  name="username"
                  value={user.username}
                  onChange={handleInputs}
                />
              </Field>
              <div className="ad-actions">
                <button
                  type="submit"
                  className="ad-btn ad-btn-primary"
                  disabled={busy}
                >
                  {busy ? "Sending..." : "Send code"}
                </button>
              </div>
            </div>
          </form>
        )}

        {stage === "code" && (
          <form className="ad-panel" onSubmit={checkCode}>
            <div className="ad-form">
              <Field
                label="6-digit code"
                htmlFor="fp-otp"
                hint={`Sent for ${user.username}. It expires in 10 minutes.`}
              >
                <TextInput
                  id="fp-otp"
                  name="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={user.otp}
                  onChange={handleInputs}
                />
              </Field>
              <div className="ad-actions">
                <button
                  type="submit"
                  className="ad-btn ad-btn-primary"
                  disabled={busy || user.otp.length < 6}
                >
                  {busy ? "Checking..." : "Verify code"}
                </button>
                <button
                  type="button"
                  className="ad-btn ad-btn-outline"
                  onClick={restart}
                >
                  Start again
                </button>
              </div>
            </div>
          </form>
        )}

        {stage === "password" && (
          <form className="ad-panel" onSubmit={changePassword}>
            <div className="ad-form">
              <Field
                label="New password"
                htmlFor="fp-password"
                hint="At least 6 characters"
              >
                <PasswordInput
                  id="fp-password"
                  name="password"
                  value={user.password}
                  onChange={handleInputs}
                />
              </Field>
              <div className="ad-actions">
                <button
                  type="submit"
                  className="ad-btn ad-btn-primary"
                  disabled={busy}
                >
                  {busy ? "Saving..." : "Change password"}
                </button>
              </div>
            </div>
          </form>
        )}

        {stage === "done" && (
          <div className="ad-panel">
            <h2>Password changed</h2>
            <p className="ad-panel-sub">
              You can now log in with your new password.
            </p>
            <NavLink to="/" className="ad-btn ad-btn-primary">
              Go to login
            </NavLink>
          </div>
        )}

        {message && stage !== "done" && (
          <Notice kind={message.kind}>{message.text}</Notice>
        )}
      </main>
    </div>
  );
}
