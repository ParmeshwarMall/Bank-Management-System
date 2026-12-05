import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice, rupees } from "./AdminKit";

export default function Deposite(props) {
  const [user, setUser] = useState({ amount: "", username: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/admin/deposite`, user, {
        withCredentials: true,
      });
      if (res.data === "InvalidU") {
        setResult({ kind: "error", text: "No customer with that username." });
      } else {
        setResult({
          kind: "success",
          text: `Deposited ${rupees(user.amount)} to ${user.username}. New balance: ${rupees(res.data)}.`,
        });
        setUser({ amount: "", username: "" });
      }
    } catch (err) {
      const text =
        typeof err.response?.data === "string" && err.response.status === 400
          ? err.response.data
          : "Something went wrong. Please try again.";
      setResult({ kind: "error", text });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      api={props.api}
      title="Deposit"
      subtitle="Add money to a customer's account."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="dep-username">
            <TextInput
              id="dep-username"
              name="username"
              value={user.username}
              onChange={handleInputs}
            />
          </Field>
          <Field label="Amount (Rs.)" htmlFor="dep-amount">
            <TextInput
              id="dep-amount"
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
              {busy ? "Depositing..." : "Deposit"}
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </AdminLayout>
  );
}
