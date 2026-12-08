import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import UserLayout from "./UserLayout";
import ConfirmTransfer from "./ConfirmTransfer";
import { Field, TextInput, Notice, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

const empty = { recusername: "", amount: "", remarks: "" };

const UserMoneyTransfer = (props) => {
  const [user, setUser] = useState(empty);
  const [balance, setBalance] = useState(null);
  const [receiver, setReceiver] = useState(null); // set while the confirm step is open
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const loadBalance = useCallback(async () => {
    try {
      const res = await axios.get(`${props.api}/user/detail`, {
        withCredentials: true,
      });
      setBalance(res.data.user.amount);
    } catch {
      setBalance(null);
    }
  }, [props.api]);

  useEffect(() => {
    loadBalance();
  }, [loadBalance]);

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // Step 1: find out who the receiver is and ask the customer to confirm.
  const check = async (e) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(
        `${props.api}/user/lookupReceiver`,
        { recusername: user.recusername },
        { withCredentials: true }
      );
      setReceiver(res.data.receiver);
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  // Step 2: the customer confirmed, send the money.
  const send = async () => {
    setBusy(true);
    try {
      const res = await axios.post(`${props.api}/user/transfer`, user, {
        withCredentials: true,
      });
      setResult({ kind: "success", text: res.data.message });
      setUser(empty);
      loadBalance();
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    } finally {
      setReceiver(null);
      setBusy(false);
    }
  };

  return (
    <UserLayout
      api={props.api}
      title="Send money"
      subtitle="Transfer to another Bharat Bank account. You will see who it goes to before it is sent."
    >
      <form className="ad-panel" onSubmit={check}>
        <div className="ad-form">
          <Field label="Receiver's account number or username" htmlFor="um-receiver">
            <TextInput
              id="um-receiver"
              name="recusername"
              value={user.recusername}
              onChange={handleInputs}
            />
          </Field>
          <Field
            label="Amount (Rs.)"
            htmlFor="um-amount"
            hint={balance !== null ? `Available balance: ${rupees(balance)}` : undefined}
          >
            <TextInput
              id="um-amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={user.amount}
              onChange={handleInputs}
            />
          </Field>
          <Field label="Remarks (optional)" htmlFor="um-remarks" required={false}>
            <TextInput
              id="um-remarks"
              name="remarks"
              maxLength={100}
              value={user.remarks}
              onChange={handleInputs}
              required={false}
            />
          </Field>
          <div className="ad-actions">
            <button type="submit" className="ad-btn ad-btn-primary" disabled={busy}>
              {busy && !receiver ? "Checking..." : "Continue"}
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}

      {receiver && (
        <ConfirmTransfer
          receiver={receiver}
          amount={user.amount}
          remarks={user.remarks}
          busy={busy}
          onConfirm={send}
          onCancel={() => setReceiver(null)}
        />
      )}
    </UserLayout>
  );
};

export default UserMoneyTransfer;
