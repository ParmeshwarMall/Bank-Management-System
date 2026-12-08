import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { CustomerCard } from "./CustomerCode";
import { Field, TextInput, Notice, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

export default function Balance(props) {
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { balance, customer } or { error }

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(
        `${props.api}/admin/balance`,
        { username },
        { withCredentials: true }
      );
      setResult({ balance: res.data.balance, customer: res.data.customer });
    } catch (err) {
      setResult({ error: apiMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      api={props.api}
      title="Check balance"
      subtitle="Enter the customer's username. Compare the photo and signature with their ID before you tell them the balance."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="bal-username">
            <TextInput
              id="bal-username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <div className="ad-actions">
            <button type="submit" className="ad-btn ad-btn-primary" disabled={busy}>
              {busy ? "Checking..." : "Check balance"}
            </button>
          </div>
        </div>
      </form>

      {result?.balance !== undefined && (
        <>
          <div className="ad-balance" role="status">
            <span>Current balance of {result.customer.username}</span>
            <strong>{rupees(result.balance)}</strong>
          </div>
          <section className="ad-panel" aria-label="Customer on record">
            <p className="ad-codebox-title">On record</p>
            <CustomerCard customer={result.customer} />
          </section>
        </>
      )}
      {result?.error && <Notice kind="error">{result.error}</Notice>}
    </AdminLayout>
  );
}
