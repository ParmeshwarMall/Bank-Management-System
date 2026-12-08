import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice } from "./AdminKit";
import { apiMessage } from "./apiError";

// Freeze stops money going out of an account. Unfreeze lets it go again.
export default function FreezeAccount(props) {
  const [username, setUsername] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const run = async (path, body, clearReason) => {
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/admin/${path}`, body, {
        withCredentials: true,
      });
      setResult({ kind: "success", text: res.data.message });
      if (clearReason) setReason("");
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const freeze = (e) => {
    e.preventDefault();
    run("freezeAccount", { username, reason }, true);
  };

  return (
    <AdminLayout
      api={props.api}
      title="Freeze account"
      subtitle="A frozen account cannot send money or pay it out. Money can still arrive and the customer can still log in."
    >
      <form className="ad-panel" onSubmit={freeze}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="fz-username">
            <TextInput
              id="fz-username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <Field
            label="Reason for freezing"
            htmlFor="fz-reason"
            hint="Kept on the account. Not needed to unfreeze."
            required={false}
          >
            <TextInput
              id="fz-reason"
              name="reason"
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required={false}
            />
          </Field>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-danger"
              disabled={busy || !reason.trim()}
            >
              {busy ? "Working..." : "Freeze account"}
            </button>
            <button
              type="button"
              className="ad-btn ad-btn-outline"
              disabled={busy || !username.trim()}
              onClick={() => run("unfreezeAccount", { username }, false)}
            >
              Unfreeze account
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </AdminLayout>
  );
}
