import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, PasswordInput, Notice } from "./AdminKit";

const OK = "Money transfer successfully";
const empty = { senusername: "", password: "", recusername: "", amount: "" };

export default function AdminMoneyTransfer(props) {
  const [user, setUser] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/admin/transfer`, user, {
        withCredentials: true,
      });
      const text = String(res.data);
      const ok = text === OK;
      setResult({
        kind: ok ? "success" : "error",
        text: ok
          ? `Transferred Rs. ${user.amount} from ${user.senusername} to ${user.recusername}.`
          : text,
      });
      setUser(ok ? empty : { ...user, password: "" });
    } catch (err) {
      setResult({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      api={props.api}
      title="Transfer"
      subtitle="Move money between two customer accounts. The sender's password is required."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <div className="ad-grid-2">
            <Field label="Sender username" htmlFor="tr-sender">
              <TextInput
                id="tr-sender"
                name="senusername"
                value={user.senusername}
                onChange={handleInputs}
              />
            </Field>
            <Field label="Sender password" htmlFor="tr-password">
              <PasswordInput
                id="tr-password"
                name="password"
                value={user.password}
                onChange={handleInputs}
              />
            </Field>
            <Field label="Receiver username" htmlFor="tr-receiver">
              <TextInput
                id="tr-receiver"
                name="recusername"
                value={user.recusername}
                onChange={handleInputs}
              />
            </Field>
            <Field label="Amount (Rs.)" htmlFor="tr-amount">
              <TextInput
                id="tr-amount"
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={user.amount}
                onChange={handleInputs}
              />
            </Field>
          </div>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-primary"
              disabled={busy}
            >
              {busy ? "Transferring..." : "Transfer"}
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </AdminLayout>
  );
}
