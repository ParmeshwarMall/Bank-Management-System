import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { useCustomerCode, CustomerCodeBox } from "./CustomerCode";
import { Field, TextInput, Notice, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

const empty = { amount: "", username: "", remarks: "" };

export default function Withdraw(props) {
  const [user, setUser] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }
  const cc = useCustomerCode(props.api);
  const locked = Boolean(cc.sent); // amount and customer are fixed once a code was sent

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const sendCode = () =>
    cc.request({ action: "withdraw", username: user.username, amount: user.amount });

  const submit = async (e) => {
    e.preventDefault();
    setResult(null);
    if (!cc.sent) {
      await sendCode();
      return;
    }
    setBusy(true);
    try {
      const res = await axios.post(
        `${props.api}/admin/withdraw`,
        { ...user, otp: cc.code },
        { withCredentials: true }
      );
      setResult({
        kind: "success",
        text: `${res.data.message} New balance: ${rupees(res.data.balance)}.`,
      });
      setUser(empty);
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
      title="Withdraw"
      subtitle="Pay out money from a customer's account. The customer confirms with a code we email to them."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="wd-username">
            <TextInput
              id="wd-username"
              name="username"
              value={user.username}
              onChange={handleInputs}
              disabled={locked}
            />
          </Field>
          <Field label="Amount (Rs.)" htmlFor="wd-amount">
            <TextInput
              id="wd-amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={user.amount}
              onChange={handleInputs}
              disabled={locked}
            />
          </Field>
          <Field label="Remarks (optional)" htmlFor="wd-remarks" required={false}>
            <TextInput
              id="wd-remarks"
              name="remarks"
              maxLength={100}
              value={user.remarks}
              onChange={handleInputs}
              required={false}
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
              className="ad-btn ad-btn-primary"
              disabled={busy || cc.busy || (cc.sent && cc.code.length < 6)}
            >
              {cc.sent
                ? busy
                  ? "Withdrawing..."
                  : "Confirm withdrawal"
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
    </AdminLayout>
  );
}
