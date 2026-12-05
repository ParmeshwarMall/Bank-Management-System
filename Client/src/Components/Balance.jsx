import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, PasswordInput, Notice, rupees } from "./AdminKit";

const PREFIX = "Your current amount is: ";

export default function Balance(props) {
  const [user, setUser] = useState({ username: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { balance } or { error }

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/admin/balance`, user, {
        withCredentials: true,
      });
      const text = String(res.data);
      setResult(
        text.startsWith(PREFIX)
          ? { balance: text.slice(PREFIX.length), username: user.username }
          : { error: text }
      );
    } catch (err) {
      setResult({ error: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
      setUser((prev) => ({ ...prev, password: "" }));
    }
  };

  return (
    <AdminLayout
      api={props.api}
      title="Check balance"
      subtitle="Enter the customer's username and password to see their balance."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="bal-username">
            <TextInput
              id="bal-username"
              name="username"
              value={user.username}
              onChange={handleInputs}
            />
          </Field>
          <Field label="Customer password" htmlFor="bal-password">
            <PasswordInput
              id="bal-password"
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
              {busy ? "Checking..." : "Check balance"}
            </button>
          </div>
        </div>
      </form>

      {result?.balance !== undefined && (
        <div className="ad-balance" role="status">
          <span>Current balance of {result.username}</span>
          <strong>{rupees(result.balance)}</strong>
        </div>
      )}
      {result?.error && <Notice kind="error">{result.error}</Notice>}
    </AdminLayout>
  );
}
