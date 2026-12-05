import { useState, useEffect } from "react";
import axios from "axios";
import { useUserContext } from "../Context/UserContext";
import UserLayout from "./UserLayout";
import { Field, TextInput, Notice } from "./AdminKit";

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
        setCurrent(res.data);
        setUser({
          nusername: res.data.username || "",
          email: res.data.email || "",
          contact: res.data.contact ? String(res.data.contact) : "",
          add: res.data.add || "",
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
      const text = String(res.data);
      if (text === "Update details successfully") {
        setResult({ kind: "success", text: "Your details have been updated." });
        setUserDashboardData(null); // dashboard reloads the new values
        setCurrent((prev) => ({ ...prev, username: user.nusername }));
      } else if (text === "Invalid") {
        setResult({ kind: "error", text: "Your account could not be found." });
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
