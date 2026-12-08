import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { useCustomerCode, CustomerCodeBox } from "./CustomerCode";
import { Field, TextInput, Notice, Dialog } from "./AdminKit";
import { apiMessage } from "./apiError";

export default function CloseAccount(props) {
  const [username, setUsername] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }
  const cc = useCustomerCode(props.api);

  const sendCode = () => cc.request({ action: "close", username });

  const submit = async (e) => {
    e.preventDefault();
    setResult(null);
    if (!cc.sent) {
      await sendCode();
      return;
    }
    // closing stops the account for good, so ask once more before sending the request
    setConfirming(true);
  };

  const close = async () => {
    setConfirming(false);
    setBusy(true);
    try {
      const res = await axios.post(
        `${props.api}/admin/closeAccount`,
        { username, otp: cc.code },
        { withCredentials: true }
      );
      setResult({ kind: "success", text: res.data.message });
      setUsername("");
      cc.reset();
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
      cc.setCode("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      api={props.api}
      title="Close account"
      subtitle="Close a customer's account. Its history is kept, but it can no longer be used. The customer confirms with a code we email to them."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field
            label="Customer username"
            htmlFor="cl-username"
            hint="The balance must be Rs. 0. Use Withdraw to pay out any money first."
          >
            <TextInput
              id="cl-username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={Boolean(cc.sent)}
            />
          </Field>

          {cc.sent && (
            <CustomerCodeBox
              sent={cc.sent}
              code={cc.code}
              onCode={cc.setCode}
              onResend={sendCode}
              busy={cc.busy}
            />
          )}

          <div className="ad-actions">
            <button
              type="submit"
              className={`ad-btn ${cc.sent ? "ad-btn-danger" : "ad-btn-primary"}`}
              disabled={busy || cc.busy || (cc.sent && cc.code.length < 6)}
            >
              {cc.sent
                ? busy
                  ? "Closing..."
                  : "Close account"
                : cc.busy
                  ? "Sending code..."
                  : "Send code to customer"}
            </button>
            {cc.sent && (
              <button type="button" className="ad-btn ad-btn-outline" onClick={cc.reset}>
                Change details
              </button>
            )}
          </div>
        </div>
      </form>
      {cc.error && <Notice kind="error">{cc.error}</Notice>}
      {result && <Notice kind={result.kind}>{result.text}</Notice>}

      {confirming && (
        <Dialog title="Close this account?" onClose={() => setConfirming(false)}>
          <p>
            <strong>{username}</strong> will no longer be able to log in,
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
            <button type="button" className="ad-btn ad-btn-danger" onClick={close}>
              Close account
            </button>
          </div>
        </Dialog>
      )}
    </AdminLayout>
  );
}
