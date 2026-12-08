import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, PasswordInput, Notice } from "./AdminKit";
import { apiMessage } from "./apiError";

const empty = {
  senusername: "",
  password: "",
  recusername: "",
  amount: "",
  remarks: "",
};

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
      setResult({ kind: "success", text: res.data.message });
      setUser(empty);
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
      setUser((prev) => ({ ...prev, password: "" }));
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
            <Field label="Receiver's account number or username" htmlFor="tr-receiver">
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
          <Field label="Remarks (optional)" htmlFor="tr-remarks" required={false}>
            <TextInput
              id="tr-remarks"
              name="remarks"
              maxLength={100}
              value={user.remarks}
              onChange={handleInputs}
              required={false}
            />
          </Field>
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
