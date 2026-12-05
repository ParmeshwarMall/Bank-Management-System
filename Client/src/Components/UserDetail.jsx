import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, PasswordInput, Notice, rupees } from "./AdminKit";

export default function UserDetail(props) {
  const [user, setUser] = useState({ username: "", password: "" });
  const [details, setDetails] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setDetails(null);
    try {
      const res = await axios.post(`${props.api}/admin/userDetail`, user, {
        withCredentials: true,
      });
      if (res.data === "InvalidU") {
        setError("No customer with that username.");
      } else if (res.data === "InvalidP") {
        setError("Wrong password.");
      } else {
        setDetails(res.data);
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
      setUser((prev) => ({ ...prev, password: "" }));
    }
  };

  const rows = details && [
    ["Name", details.name],
    ["Father's name", details.fname],
    ["Date of birth", details.dob],
    ["Email", details.email],
    ["Contact number", details.contact],
    ["Aadhaar number", details.aadhaar],
    ["PAN", details.pan || "Not given"],
    ["Username", details.username],
    ["Account type", details.acctype],
    ["Balance", rupees(details.amount)],
  ];

  return (
    <AdminLayout
      api={props.api}
      title="Customer details"
      subtitle="Enter the customer's username and password to view their profile."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="ud-username">
            <TextInput
              id="ud-username"
              name="username"
              value={user.username}
              onChange={handleInputs}
            />
          </Field>
          <Field label="Customer password" htmlFor="ud-password">
            <PasswordInput
              id="ud-password"
              name="password"
              value={user.password}
              onChange={handleInputs}
            />
          </Field>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-primary"
              disabled={busy}
            >
              {busy ? "Loading..." : "Show details"}
            </button>
          </div>
        </div>
      </form>

      {error && <Notice kind="error">{error}</Notice>}

      {details && (
        <section className="ad-panel ad-panel-wide" style={{ marginTop: 20 }}>
          <div className="ad-profile">
            <div className="ad-profile-media">
              <img
                className="ad-profile-photo"
                src={details.image}
                alt={`Photo of ${details.name}`}
              />
              <img
                className="ad-profile-sign"
                src={details.signature}
                alt={`Signature of ${details.name}`}
              />
            </div>
            <dl className="ad-dl">
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
              <div className="is-full">
                <dt>Address</dt>
                <dd>{details.add}</dd>
              </div>
            </dl>
          </div>
        </section>
      )}
    </AdminLayout>
  );
}
