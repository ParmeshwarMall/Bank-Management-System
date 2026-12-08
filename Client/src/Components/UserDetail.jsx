import { useState } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Field, TextInput, Notice, rupees } from "./AdminKit";
import { apiMessage } from "./apiError";

export default function UserDetail(props) {
  const [username, setUsername] = useState("");
  const [details, setDetails] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setDetails(null);
    try {
      const res = await axios.post(
        `${props.api}/admin/userDetail`,
        { username },
        { withCredentials: true }
      );
      setDetails(res.data.user);
    } catch (err) {
      setError(apiMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const rows = details && [
    ["Name", details.name],
    ["Account number", details.accountNo],
    ["Status", details.status === "closed" ? "Closed" : "Active"],
    ["Father's name", details.fname],
    ["Date of birth", details.dob],
    ["Gender", details.gender || "Not given"],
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
      subtitle="Enter the customer's username to view their profile. Compare the photo and signature with their ID."
    >
      <form className="ad-panel" onSubmit={submit}>
        <div className="ad-form">
          <Field label="Customer username" htmlFor="ud-username">
            <TextInput
              id="ud-username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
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
