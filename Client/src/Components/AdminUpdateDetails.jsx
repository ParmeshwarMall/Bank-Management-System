import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice } from "./AdminKit";

const empty = { ousername: "", nusername: "", email: "", contact: "", add: "" };

export default function AdminUpdateDetails(props) {
  const [user, setUser] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const { nusername, email, contact, add } = user;
    if (!nusername && !email && !contact && !add) {
      setResult({ kind: "error", text: "Fill in at least one field to change." });
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/admin/updateDetails`, user, {
        withCredentials: true,
      });
      const text = String(res.data);
      if (text === "Update details successfully") {
        setResult({ kind: "success", text: "Details updated." });
        setUser(empty);
      } else if (text === "Invalid") {
        setResult({ kind: "error", text: "No customer with that username." });
      } else {
        setResult({ kind: "error", text });
      }
    } catch (err) {
      setResult({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      api={props.api}
      title="Update details"
      subtitle="Change a customer's contact details or username. Leave a field empty to keep it as it is."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="up-old">
            <TextInput
              id="up-old"
              name="ousername"
              value={user.ousername}
              onChange={handleInputs}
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
              />
            </Field>
            <Field label="Address" htmlFor="up-add" required={false}>
              <TextInput
                id="up-add"
                name="add"
                value={user.add}
                onChange={handleInputs}
                required={false}
              />
            </Field>
          </div>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-primary"
              disabled={busy}
            >
              {busy ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </AdminLayout>
  );
}
