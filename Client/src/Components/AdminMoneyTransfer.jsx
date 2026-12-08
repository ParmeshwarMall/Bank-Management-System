import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { useCustomerCode, CustomerCodeBox } from "./CustomerCode";
import { Field, TextInput, Notice, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

const empty = {
  senusername: "",
  recusername: "",
  amount: "",
  remarks: "",
};

export default function AdminMoneyTransfer(props) {
  const [user, setUser] = useState(empty);
  const [receiver, setReceiver] = useState(null); // who the money goes to (full name for staff)
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }
  const cc = useCustomerCode(props.api);
  const locked = Boolean(cc.sent); // the details are fixed once the customer was sent a code

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // Step 1: show who the receiver is, then email the SENDER a code for this transfer.
  const sendCode = async () => {
    setResult(null);
    try {
      const res = await axios.post(
        `${props.api}/admin/lookupReceiver`,
        { senusername: user.senusername, recusername: user.recusername },
        { withCredentials: true }
      );
      setReceiver(res.data.receiver);
    } catch (err) {
      cc.reset();
      setResult({ kind: "error", text: apiMessage(err) });
      return;
    }
    await cc.request({
      action: "transfer",
      username: user.senusername,
      recusername: user.recusername,
      amount: user.amount,
    });
  };

  // Step 2: the sender read the code out, send the money.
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
        `${props.api}/admin/transfer`,
        { ...user, otp: cc.code },
        { withCredentials: true }
      );
      setResult({ kind: "success", text: res.data.message });
      setUser(empty);
      setReceiver(null);
      cc.reset();
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
      cc.setCode("");
    } finally {
      setBusy(false);
    }
  };

  const change = () => {
    cc.reset();
    setReceiver(null);
  };

  return (
    <AdminLayout
      api={props.api}
      title="Transfer"
      subtitle="Move money between two customer accounts. The sender confirms with a code we email to them."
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
                disabled={locked}
              />
            </Field>
            <Field label="Receiver's account number or username" htmlFor="tr-receiver">
              <TextInput
                id="tr-receiver"
                name="recusername"
                value={user.recusername}
                onChange={handleInputs}
                disabled={locked}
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
                disabled={locked}
              />
            </Field>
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
          </div>

          {cc.sent && receiver && (
            <CustomerCodeBox
              sent={cc.sent}
              code={cc.code}
              onCode={cc.setCode}
              onResend={cc.request.bind(null, {
                action: "transfer",
                username: user.senusername,
                recusername: user.recusername,
                amount: user.amount,
              })}
              busy={cc.busy}
            >
              <p className="ad-confirm-line">
                Sending <strong>{rupees(user.amount)}</strong> to{" "}
                <strong>{receiver.displayName}</strong>
                {receiver.accountEnd ? ` (account ending ${receiver.accountEnd})` : ""}.
              </p>
            </CustomerCodeBox>
          )}

          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-primary"
              disabled={busy || cc.busy || (cc.sent && cc.code.length < 6)}
            >
              {cc.sent
                ? busy
                  ? "Sending..."
                  : "Confirm and send"
                : cc.busy
                  ? "Sending code..."
                  : "Send code to customer"}
            </button>
            {cc.sent && (
              <button type="button" className="ad-btn ad-btn-outline" onClick={change}>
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
