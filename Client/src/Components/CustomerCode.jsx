import { useState } from "react";
import axios from "axios";
import { Field, TextInput } from "./AdminKit";
import { apiMessage } from "./apiError";

// Counter actions (withdraw, transfer, close, change details) need the CUSTOMER's
// say-so, not their password. Step 1 emails the customer a code for exactly this
// action; the customer reads it out; step 2 the employee types it in.
export function useCustomerCode(api) {
  const [sent, setSent] = useState(null); // { emailHint, customer } once a code was emailed
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // returns true when the code was sent
  const request = async (payload) => {
    setBusy(true);
    setError("");
    try {
      const res = await axios.post(`${api}/admin/requestCustomerOtp`, payload, {
        withCredentials: true,
      });
      setSent(res.data);
      setCode("");
      return true;
    } catch (err) {
      setSent(null);
      setError(apiMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setSent(null);
    setCode("");
    setError("");
  };

  return { sent, code, setCode, busy, error, setError, request, reset };
}

// Photo and signature on record, to compare with the person at the counter.
export function CustomerCard({ customer }) {
  return (
    <div className="ad-customer">
      <img className="ad-customer-photo" src={customer.image} alt={`Photo of ${customer.name}`} />
      <div className="ad-customer-info">
        <strong>{customer.name}</strong>
        <span>
          {customer.username}
          {customer.accountEnd ? `, account ending ${customer.accountEnd}` : ""}
        </span>
        <img className="ad-customer-sign" src={customer.signature} alt={`Signature of ${customer.name}`} />
        {customer.frozen && <span className="ad-badge is-warn">Frozen</span>}
      </div>
    </div>
  );
}

// Shown after the code was emailed: who to check, and where to type the code.
export function CustomerCodeBox({ sent, code, onCode, onResend, busy, children }) {
  return (
    <div className="ad-codebox">
      <p className="ad-codebox-title">Check who is at the counter</p>
      <CustomerCard customer={sent.customer} />
      {children}
      <Field
        label="Code from the customer"
        htmlFor="cc-code"
        hint={`We emailed a 6-digit code to ${sent.emailHint}. Ask the customer to read it out.`}
      >
        <TextInput
          id="cc-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => onCode(e.target.value.replace(/\D/g, ""))}
          autoFocus
        />
      </Field>
      <button type="button" className="ad-link-btn" onClick={onResend} disabled={busy}>
        {busy ? "Sending..." : "Send a new code"}
      </button>
    </div>
  );
}
