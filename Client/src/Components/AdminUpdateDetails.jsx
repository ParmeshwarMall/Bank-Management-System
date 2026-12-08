import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { useCustomerCode, CustomerCodeBox } from "./CustomerCode";
import { Field, TextInput, Notice } from "./AdminKit";
import { apiMessage } from "./apiError";

const empty = { ousername: "", nusername: "", email: "", contact: "", add: "" };

export default function AdminUpdateDetails(props) {
  const [user, setUser] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }
  const cc = useCustomerCode(props.api);
  const locked = Boolean(cc.sent);

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const sendCode = () => cc.request({ action: "update", username: user.ousername });

  const submit = async (event) => {
    event.preventDefault();
    const { nusername, email, contact, add } = user;
    if (!nusername && !email && !contact && !add) {
      setResult({ kind: "error", text: "Fill in at least one field to change." });
      return;
    }
    setResult(null);
    if (!cc.sent) {
      await sendCode();
      return;
    }
    setBusy(true);
    try {
      const res = await axios.post(
        `${props.api}/admin/updateDetails`,
        { ...user, otp: cc.code },
        { withCredentials: true }
      );
      setResult({ kind: "success", text: res.data.message });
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
      title="Update details"
      subtitle="Change a customer's contact details or username. Leave a field empty to keep it as it is. The customer confirms with a code we email to them."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="up-old">
            <TextInput
              id="up-old"
              name="ousername"
              value={user.ousername}
              onChange={handleInputs}
              disabled={locked}
            />
          </Field>
          <div className="ad-grid-2">
            <Field label="New username" htmlFor="up-new" required={false}>
              <TextInput
                id="up-new"
                name="nusername"
                value={user.nusername}
                onChange={handleInputs}
                required={false}
                disabled={locked}
              />
            </Field>
            <Field label="Email" htmlFor="up-email" required={false}>
              <TextInput
                id="up-email"
                name="email"
                type="email"
                value={user.email}
                onChange={handleInputs}
                required={false}
                disabled={locked}
              />
            </Field>
            <Field label="Contact number" htmlFor="up-contact" required={false}>
              <TextInput
                id="up-contact"
                name="contact"
                type="tel"
                inputMode="numeric"
                pattern="\d{10}"
                maxLength={10}
                value={user.contact}
                onChange={handleInputs}
                required={false}
                disabled={locked}
              />
            </Field>
            <Field label="Address" htmlFor="up-add" required={false}>
              <TextInput
                id="up-add"
                name="add"
                value={user.add}
                onChange={handleInputs}
                required={false}
                disabled={locked}
              />
            </Field>
          </div>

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
                  ? "Saving..."
                  : "Save changes"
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
