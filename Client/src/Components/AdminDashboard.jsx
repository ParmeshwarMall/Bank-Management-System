import { NavLink } from "react-router-dom";
import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useAdminContext } from "../Context/AdminContext";
import AdminLayout from "./AdminLayout";
import { adminGroups } from "./adminNav";
import useCountUp from "./useCountUp";
import { FlowChart, ColumnChart, RankBars } from "./Charts";
import { rupees } from "./AdminKit";

export default function AdminDashboard(props) {
  const { adminStats, setAdminStats } = useAdminContext();
  const [stats, setStats] = useState(adminStats);
  const [loading, setLoading] = useState(!adminStats);
  const [failed, setFailed] = useState(false);
  const [charts, setCharts] = useState(null);
  const [chartsFailed, setChartsFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await axios.get(`${props.api}/admin/allUsers`, {
        withCredentials: true,
      });
      const { totalUsers, totalTransactions, pendingApplications } = response.data;
      const data = {
        currUsers: totalUsers,
        totalTransaction: totalTransactions,
        pendingApps: pendingApplications,
      };
      setStats(data);
      setAdminStats(data);
    } catch (error) {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [props.api, setAdminStats]);

  useEffect(() => {
    axios
      .get(`${props.api}/admin/analytics`, { withCredentials: true })
      .then((res) => setCharts(res.data))
      .catch(() => setChartsFailed(true));
  }, [props.api]);

  useEffect(() => {
    // always refresh on arrival: new applications can come in at any time
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const customers = useCountUp(stats?.currUsers ?? 0);
  const transactions = useCountUp(stats?.totalTransaction ?? 0);
  const applications = useCountUp(stats?.pendingApps ?? 0);
  const shown = (n) => (stats ? n.toLocaleString("en-IN") : "-");

  return (
    <AdminLayout
      api={props.api}
      title="Dashboard"
      subtitle="Welcome back. Pick a task or open a record below."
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
        <p className="ad-error" role="alert">
          Could not load the totals.{" "}
          <button type="button" onClick={load}>
            Try again
          </button>
        </p>
      )}

      <section className="ad-stats" aria-label="Totals">
        <NavLink to="/allusers" className="ad-stat">
          <span className="ad-stat-icon">
            <i className="fa-solid fa-users" aria-hidden="true"></i>
          </span>
          <span className="ad-stat-body">
            <span className="ad-stat-label">Active customers</span>
            <span className="ad-stat-value">{shown(customers)}</span>
          </span>
          <span className="ad-stat-link">
            View all
            <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </span>
        </NavLink>
        <NavLink to="/alltransactions" className="ad-stat">
          <span className="ad-stat-icon">
            <i className="fa-solid fa-receipt" aria-hidden="true"></i>
          </span>
          <span className="ad-stat-body">
            <span className="ad-stat-label">Total transactions</span>
            <span className="ad-stat-value">{shown(transactions)}</span>
          </span>
          <span className="ad-stat-link">
            View all
            <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </span>
        </NavLink>
        <NavLink to="/applications" className="ad-stat">
          <span className="ad-stat-icon">
            <i className="fa-solid fa-clipboard-check" aria-hidden="true"></i>
          </span>
          <span className="ad-stat-body">
            <span className="ad-stat-label">Applications waiting</span>
            <span className="ad-stat-value">{shown(applications)}</span>
          </span>
          <span className="ad-stat-link">
            Review
            <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </span>
        </NavLink>
      </section>

      <section className="ad-group" aria-label="Activity">
        <h2>Activity</h2>
        {chartsFailed && <p className="ad-hint">The charts could not be loaded.</p>}
        {!charts && !chartsFailed && <p className="ad-count">Loading charts...</p>}
        {charts && (
          <div className="ad-chart-grid">
            <div className="ad-panel is-wide">
              <h3>Cash in and out, last 30 days</h3>
              <p className="ad-panel-sub">Deposits and withdrawals at the bank. Transfers between customers are not counted.</p>
              <FlowChart days={charts.flow} labelIn="Deposits" labelOut="Withdrawals" />
            </div>
            <div className="ad-panel">
              <h3>New accounts per week</h3>
              <ColumnChart items={charts.signups.map((w) => ({ label: w.weekEnding.slice(5), value: w.count }))} noun="new accounts" />
            </div>
            <div className="ad-panel">
              <h3>Largest balances</h3>
              <RankBars items={charts.top.map((t) => ({ key: t.username, label: t.name, value: t.balance }))} />
            </div>
          </div>
        )}
      </section>

      {adminGroups.map((g) => (
        <section className="ad-group" key={g.title} aria-label={g.title}>
          <h2>{g.title}</h2>
          <div className="ad-tasks">
            {g.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={`ad-task${item.danger ? " is-danger" : ""}`}
              >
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
    </AdminLayout>
  );
}
