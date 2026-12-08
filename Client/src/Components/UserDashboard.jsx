import { NavLink } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useUserContext } from "../Context/UserContext";
import UserLayout from "./UserLayout";
import { userGroups } from "./userNav";
import { Notice, rupees } from "./AdminKit";
import useCountUp from "./useCountUp";
import { FlowChart, BalanceLine } from "./Charts";

export default function Userdashboard(props) {
  const { userDashboardData, setUserDashboardData } = useUserContext();
  const [details, setDetails] = useState(userDashboardData);
  const [loading, setLoading] = useState(!userDashboardData);
  const [failed, setFailed] = useState(false);
  const [days, setDays] = useState(null);
  const [chartFailed, setChartFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await axios.get(`${props.api}/user/detail`, {
        withCredentials: true,
      });
      setDetails(response.data.user);
      setUserDashboardData(response.data.user);
    } catch (error) {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [props.api, setUserDashboardData]);

  // Always refresh on arrival: the cached copy can be out of date after a transfer.
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    axios
      .get(`${props.api}/user/analytics`, { withCredentials: true })
      .then((res) => setDays(res.data.days))
      .catch(() => setChartFailed(true));
  }, [props.api]);

  const amount = details?.amount ?? 0;
  const counted = useCountUp(Math.round(amount));
  // show the exact amount (with paise) once the count-up has finished
  const balance = counted === Math.round(amount) ? amount : counted;
  const firstName = details?.name ? details.name.split(" ")[0] : "";

  const profile = details && [
    ["Name", details.name],
    ["Father's name", details.fname],
    ["Date of birth", details.dob],
    ["Gender", details.gender || "Not given"],
    ["Email", details.email],
    ["Contact number", details.contact],
    ["Aadhaar number", details.aadhaar],
    ["PAN", details.pan || "Not given"],
    ["Username", details.username],
  ];

  return (
    <UserLayout
      api={props.api}
      title={firstName ? `Welcome, ${firstName}` : "Welcome"}
      subtitle="Your balance, quick actions and account details."
      actions={
        <button
          type="button"
          className="ad-refresh"
          onClick={load}
          disabled={loading}
        >
          <i
            className={`fa-solid fa-rotate${loading ? " fa-spin" : ""}`}
            aria-hidden="true"
          ></i>
          {loading ? "Refreshing" : "Refresh"}
        </button>
      }
    >
      {failed && (
        <Notice kind="error">
          Could not load your details.{" "}
          <button type="button" className="ad-link-btn" onClick={load}>
            Try again
          </button>
        </Notice>
      )}

      {details?.frozen && (
        <Notice kind="error">
          Your account is frozen: you cannot send money or withdraw until the
          bank lifts the freeze. Money can still be added. Please contact the bank.
        </Notice>
      )}

      <section className="ad-balance-card" aria-label="Balance">
        <div>
          <span>Current balance</span>
          <strong>{details ? rupees(balance) : "-"}</strong>
        </div>
        <dl>
          <div>
            <dt>Account number</dt>
            <dd>{details?.accountNo || "-"}</dd>
          </div>
          <div>
            <dt>Account type</dt>
            <dd>{details?.acctype || "-"}</dd>
          </div>
          <div>
            <dt>Username</dt>
            <dd>{details?.username || "-"}</dd>
          </div>
        </dl>
      </section>

      <section className="ad-group" aria-label="Your last 30 days">
        <h2>Your last 30 days</h2>
        {chartFailed && <p className="ad-hint">The charts could not be loaded.</p>}
        {!days && !chartFailed && <p className="ad-count">Loading charts...</p>}
        {days && (
          <div className="ad-chart-grid">
            <div className="ad-panel">
              <h3>Money in and out</h3>
              <FlowChart days={days} />
            </div>
            <div className="ad-panel">
              <h3>Balance at the end of each day</h3>
              <BalanceLine days={days} />
            </div>
          </div>
        )}
      </section>

      {userGroups.map((g) => (
        <section className="ad-group" key={g.title} aria-label={g.title}>
          <h2>What would you like to do?</h2>
          <div className="ad-tasks">
            {g.items.map((item) => (
              <NavLink key={item.to} to={item.to} className="ad-task">
                <span className="ad-task-icon">
                  <i className={item.icon} aria-hidden="true"></i>
                </span>
                <span className="ad-task-text">
                  <strong>{item.label}</strong>
                  <span>{item.text}</span>
                </span>
              </NavLink>
            ))}
          </div>
        </section>
      ))}

      {details && (
        <section className="ad-group" aria-label="Your details">
          <h2>Your details</h2>
          <div className="ad-panel ad-panel-wide">
            <div className="ad-profile">
              <div className="ad-profile-media">
                <img
                  className="ad-profile-photo"
                  src={details.image}
                  alt="Your photo"
                />
                <img
                  className="ad-profile-sign"
                  src={details.signature}
                  alt="Your signature"
                />
              </div>
              <dl className="ad-dl">
                {profile.map(([label, value]) => (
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
          </div>
        </section>
      )}
    </UserLayout>
  );
}
