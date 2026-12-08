import { useState, useEffect } from "react";
import axios from "axios";
import { useUserContext } from "../Context/UserContext";
import UserLayout from "./UserLayout";
import { Field, TextInput, Notice } from "./AdminKit";
import { apiMessage } from "./apiError";

// A customer edits their own details. Who they are comes from the login, not the form.
export default function UpdateDetails(props) {
  const { setUserDashboardData } = useUserContext();
  const [user, setUser] = useState({
    nusername: "",
    email: "",
    contact: "",
    add: "",
  });
  const [current, setCurrent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { kind, text }

  // Start from the current values so the customer only edits what changed.
  useEffect(() => {
    axios
      .get(`${props.api}/user/detail`, { withCredentials: true })
      .then((res) => {
        const u = res.data.user;
        setCurrent(u);
        setUser({
          nusername: u.username || "",
          email: u.email || "",
          contact: u.contact ? String(u.contact) : "",
          add: u.add || "",
        });
      })
      .catch(() => {});
  }, [props.api]);

  const handleInputs = (e) =>
    setUser((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const res = await axios.post(`${props.api}/user/updateDetails`, user, {
        withCredentials: true,
      });
      setResult({ kind: "success", text: res.data.message });
      setUserDashboardData(null); // dashboard reloads the new values
      setCurrent((prev) => ({ ...prev, username: user.nusername }));
    } catch (err) {
      setResult({ kind: "error", text: apiMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <UserLayout
      api={props.api}
      title="Update details"
      subtitle="Change your username, email, phone number or address."
    >
      <form className="ad-panel" onSubmit={handleSubmit}>
        <div className="ad-form">
          <div className="ad-grid-2">
            <Field label="Username" htmlFor="ud-user">
              <TextInput
                id="ud-user"
                name="nusername"
                value={user.nusername}
                onChange={handleInputs}
              />
            </Field>
            <Field label="Email" htmlFor="ud-email">
              <TextInput
                id="ud-email"
                name="email"
                type="email"
                value={user.email}
                onChange={handleInputs}
              />
            </Field>
            <Field label="Contact number" htmlFor="ud-contact" hint="10 digits">
              <TextInput
                id="ud-contact"
                name="contact"
                type="tel"
                inputMode="numeric"
                pattern="\d{10}"
                maxLength={10}
                value={user.contact}
                onChange={handleInputs}
              />
            </Field>
            <Field label="Address" htmlFor="ud-add">
              <TextInput
                id="ud-add"
                name="add"
                value={user.add}
                onChange={handleInputs}
              />
            </Field>
          </div>
          <div className="ad-actions">
            <button
              type="submit"
              className="ad-btn ad-btn-primary"
              disabled={busy || !current}
            >
              {busy ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </form>
      {result && <Notice kind={result.kind}>{result.text}</Notice>}
    </UserLayout>
  );
}
