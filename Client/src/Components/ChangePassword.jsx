import { useState } from "react";
import axios from "axios";
import UserLayout from "./UserLayout";
import { Field, PasswordInput, Notice } from "./AdminKit";
import { apiMessage } from "./apiError";

const empty = { currentPassword: "", newPassword: "", confirm: "" };

// A logged-in customer changes their own password (needs the current one).
export default function ChangePassword(props) {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const handleInputs = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (form.newPassword !== form.confirm) {
      setResult({ kind: "error", text: "The new passwords do not match." });
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(
        `${props.api}/user/changePassword`,
        { currentPassword: form.currentPassword, newPassword: form.newPassword },
        { withCredentials: true }
      );
      setResult({ kind: "success", text: res.data.message });
      setForm(empty);
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
      setForm((prev) => ({ ...prev, currentPassword: "" }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <UserLayout
      api={props.api}
      title="Change password"
      subtitle="Enter your current password, then choose a new one."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Current password" htmlFor="cp-current">
            <PasswordInput
              id="cp-current"
              name="currentPassword"
              value={form.currentPassword}
              onChange={handleInputs}
            />
          </Field>
          <Field
            label="New password"
            htmlFor="cp-new"
            hint="At least 6 characters"
          >
            <PasswordInput
              id="cp-new"
              name="newPassword"
              value={form.newPassword}
              onChange={handleInputs}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="cp-confirm">
            <PasswordInput
              id="cp-confirm"
              name="confirm"
              value={form.confirm}
              onChange={handleInputs}
            />
          </Field>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-primary"
              disabled={busy}
            >
              {busy ? "Saving..." : "Change password"}
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </UserLayout>
  );
}
