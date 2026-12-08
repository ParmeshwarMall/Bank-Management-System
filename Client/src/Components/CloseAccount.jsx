import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, PasswordInput, Notice, Dialog } from "./AdminKit";
import { apiMessage } from "./apiError";

export default function CloseAccount(props) {
  const [user, setUser] = useState({ username: "", password: "" });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // Closing stops the account for good, so ask once more before sending the request.
  const ask = (e) => {
    e.preventDefault();
    setResult(null);
    setConfirming(true);
  };

  const close = async () => {
    setConfirming(false);
    setBusy(true);
    try {
      const res = await axios.post(`${props.api}/admin/closeAccount`, user, {
        withCredentials: true,
      });
      setResult({ kind: "success", text: res.data.message });
      setUser({ username: "", password: "" });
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
      title="Close account"
      subtitle="Close a customer's account. Its history is kept, but it can no longer be used."
    >
      <form className="ad-panel" onSubmit={ask}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="cl-username">
            <TextInput
              id="cl-username"
              name="username"
              value={user.username}
              onChange={handleInputs}
            />
          </Field>
          <Field
            label="Customer password"
            htmlFor="cl-password"
            hint="The balance must be Rs. 0. Use Withdraw to pay out any money first."
          >
            <PasswordInput
              id="cl-password"
              name="password"
              value={user.password}
              onChange={handleInputs}
            />
          </Field>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-danger"
              disabled={busy}
            >
              {busy ? "Closing..." : "Close account"}
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}

      {confirming && (
        <Dialog title="Close this account?" onClose={() => setConfirming(false)}>
          <p>
            <strong>{user.username}</strong> will no longer be able to log in,
            send or receive money. Their account and statement stay on record.
          </p>
          <div className="ad-modal-actions">
            <button
              type="button"
              className="ad-btn ad-btn-outline"
              onClick={() => setConfirming(false)}
              autoFocus
            >
              Cancel
            </button>
            <button
              type="button"
              className="ad-btn ad-btn-danger"
              onClick={close}
            >
              Close account
            </button>
          </div>
        </Dialog>
      )}
    </AdminLayout>
  );
}
