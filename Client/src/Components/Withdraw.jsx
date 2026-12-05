import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import {
  Field,
  TextInput,
  PasswordInput,
  Notice,
  Dialog,
  rupees,
} from "./AdminKit";

const OK = "Withdraw Successfully";

export default function Withdraw(props) {
  const [user, setUser] = useState({ amount: "", username: "", password: "" });
  const [details, setDetails] = useState(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // Optional step: show the customer's photo, name and balance before paying out.
  const validate = async () => {
    if (!user.username || !user.password) {
      setResult({
        kind: "error",
        text: "Enter the customer's username and password first.",
      });
      return;
    }
    setChecking(true);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/admin/userDetail`, user, {
        withCredentials: true,
      });
      if (res.data === "InvalidU") {
        setResult({ kind: "error", text: "No customer with that username." });
      } else if (res.data === "InvalidP") {
        setResult({ kind: "error", text: "Wrong password." });
      } else {
        setDetails(res.data);
      }
    } catch (err) {
      setResult({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setChecking(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/admin/withdraw`, user, {
        withCredentials: true,
      });
      const text = String(res.data);
      setResult({ kind: text.startsWith(OK) ? "success" : "error", text });
      if (text.startsWith(OK)) {
        setUser({ amount: "", username: "", password: "" });
      } else {
        setUser((prev) => ({ ...prev, password: "" }));
      }
    } catch (err) {
      setResult({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      api={props.api}
      title="Withdraw"
      subtitle="Pay out money from a customer's account. The customer's password is required."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="wd-username">
            <TextInput
              id="wd-username"
              name="username"
              value={user.username}
              onChange={handleInputs}
            />
          </Field>
          <Field label="Customer password" htmlFor="wd-password">
            <PasswordInput
              id="wd-password"
              name="password"
              value={user.password}
              onChange={handleInputs}
            />
          </Field>
          <Field label="Amount (Rs.)" htmlFor="wd-amount">
            <TextInput
              id="wd-amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={user.amount}
              onChange={handleInputs}
            />
          </Field>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-primary"
              disabled={busy}
            >
              {busy ? "Withdrawing..." : "Withdraw"}
            </button>
            <button
              type="button"
              className="ad-btn ad-btn-outline"
              onClick={validate}
              disabled={checking}
            >
              {checking ? "Checking..." : "Check customer first"}
            </button>
          </div>
        </div>
      </form>

      {result && <Notice kind={result.kind}>{result.text}</Notice>}

      {details && (
        <Dialog title="Customer details" onClose={() => setDetails(null)}>
          <div className="ad-modal-media">
            <img src={details.image} alt="Customer" width="96" height="96" />
            <img
              src={details.signature}
              alt="Signature"
              width="140"
              height="48"
              style={{ alignSelf: "flex-end", objectFit: "contain" }}
            />
          </div>
          <dl className="ad-dl">
            <div>
              <dt>Name</dt>
              <dd>{details.name}</dd>
            </div>
            <div>
              <dt>Username</dt>
              <dd>{details.username}</dd>
            </div>
            <div className="is-full">
              <dt>Balance</dt>
              <dd>{rupees(details.amount)}</dd>
            </div>
          </dl>
          <div className="ad-modal-actions">
            <button
              type="button"
              className="ad-btn ad-btn-primary"
              onClick={() => setDetails(null)}
              autoFocus
            >
              Close
            </button>
          </div>
        </Dialog>
      )}
    </AdminLayout>
  );
}
