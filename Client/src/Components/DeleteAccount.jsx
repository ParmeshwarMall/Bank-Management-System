import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, PasswordInput, Notice, Dialog } from "./AdminKit";
import { apiMessage } from "./apiError";

export default function DeleteAccount(props) {
  const [user, setUser] = useState({ username: "", password: "" });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // Deleting is permanent, so ask once more before sending the request.
  const ask = (e) => {
    e.preventDefault();
    setResult(null);
    setConfirming(true);
  };

  const remove = async () => {
    setConfirming(false);
    setBusy(true);
    try {
      const res = await axios.post(`${props.api}/admin/deleteAccount`, user, {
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
      title="Delete account"
      subtitle="Permanently close a customer's account and remove their transactions."
    >
      <form className="ad-panel" onSubmit={ask}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="del-username">
            <TextInput
              id="del-username"
              name="username"
              value={user.username}
              onChange={handleInputs}
            />
          </Field>
          <Field label="Customer password" htmlFor="del-password">
            <PasswordInput
              id="del-password"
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
              {busy ? "Deleting..." : "Delete account"}
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}

      {confirming && (
        <Dialog title="Delete this account?" onClose={() => setConfirming(false)}>
          <p>
            This deletes <strong>{user.username}</strong> and every transaction
            on the account. It cannot be undone.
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
              onClick={remove}
            >
              Delete account
            </button>
          </div>
        </Dialog>
      )}
    </AdminLayout>
  );
}
