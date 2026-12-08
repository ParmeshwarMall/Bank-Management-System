import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Notice, Pager, rupees } from "./AdminKit";

const PER_PAGE = 10;

// A customer is locked out after too many wrong passwords, until lockUntil passes.
const isLocked = (user) => user.lockUntil && new Date(user.lockUntil) > new Date();

const AllUsers = (props) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await axios.get(`${props.api}/admin/allUsers`, {
        withCredentials: true,
      });
      setUsers(response.data.users);
    } catch (err) {
      console.error("Error fetching users:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [props.api]);

  useEffect(() => {
    load();
  }, [load]);

  const unlock = async (username) => {
    try {
      await axios.post(`${props.api}/admin/unlockAccount`, { username }, { withCredentials: true });
      await load();
    } catch (err) {
      setError(true);
    }
  };

  const onSearch = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
    setExpandedUserId(null);
  };

  const term = searchTerm.toLowerCase();
  const filtered = users.filter(
    (u) =>
      (u.name || "").toLowerCase().includes(term) ||
      (u.username || "").toLowerCase().includes(term)
  );
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const start = (page - 1) * PER_PAGE;
  const rows = filtered.slice(start, start + PER_PAGE);

  return (
    <AdminLayout
      api={props.api}
      title="All customers"
      subtitle="Search by name or username. Open a row to see the full profile."
    >
      <div className="ad-toolbar">
        <input
          type="search"
          className="ad-search"
          placeholder="Search by name or username"
          aria-label="Search customers"
          value={searchTerm}
          onChange={onSearch}
        />
        {!loading && !error && (
          <span className="ad-count">
            {filtered.length} customer{filtered.length === 1 ? "" : "s"}
          </span>
        )}
      </div>

      {error && (
        <Notice kind="error">
          Could not load customers.{" "}
          <button type="button" className="ad-link-btn" onClick={load}>
            Try again
          </button>
        </Notice>
      )}

      {loading && <p className="ad-count">Loading customers...</p>}

      {!loading && !error && (
        <>
          <div className="ad-table-wrap">
            {rows.length === 0 ? (
              <p className="ad-empty">No customers found.</p>
            ) : (
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Account no.</th>
                    <th>Username</th>
                    <th>Account type</th>
                    <th className="is-num">Balance</th>
                    <th>Status</th>
                    <th>
                      <span className="visually-hidden">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((user, index) => (
                    <React.Fragment key={user._id}>
                      <tr>
                        <td>{start + index + 1}</td>
                        <td>{user.name}</td>
                        <td>{user.accountNo}</td>
                        <td>{user.username}</td>
                        <td>{user.acctype || "-"}</td>
                        <td className="is-num">{rupees(user.amount)}</td>
                        <td>
                          <span
                            className={`ad-badge ${
                              user.status === "closed" ? "is-debit" : "is-credit"
                            }`}
                          >
                            {user.status === "closed" ? "Closed" : "Active"}
                          </span>
                          {user.frozen && (
                            <span className="ad-badge is-warn" title={user.frozenReason}>
                              Frozen
                            </span>
                          )}
                          {isLocked(user) && (
                            <span className="ad-badge is-warn">Locked</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="ad-link-btn"
                            aria-expanded={expandedUserId === user._id}
                            onClick={() =>
                              setExpandedUserId(
                                expandedUserId === user._id ? null : user._id
                              )
                            }
                          >
                            {expandedUserId === user._id ? "Hide" : "Details"}
                          </button>
                          {isLocked(user) && (
                            <button
                              type="button"
                              className="ad-link-btn"
                              onClick={() => unlock(user.username)}
                            >
                              Unlock
                            </button>
                          )}
                        </td>
                      </tr>
                      {expandedUserId === user._id && (
                        <tr className="ad-detail-row">
                          <td colSpan="8">
                            <div className="ad-profile">
                              <div className="ad-profile-media">
                                <img
                                  className="ad-profile-photo"
                                  src={user.image}
                                  alt={`Photo of ${user.name}`}
                                />
                                <img
                                  className="ad-profile-sign"
                                  src={user.signature}
                                  alt={`Signature of ${user.name}`}
                                />
                              </div>
                              <dl className="ad-dl">
                                <div>
                                  <dt>Father's name</dt>
                                  <dd>{user.fname}</dd>
                                </div>
                                <div>
                                  <dt>Date of birth</dt>
                                  <dd>{user.dob}</dd>
                                </div>
                                <div>
                                  <dt>Gender</dt>
                                  <dd>{user.gender || "Not given"}</dd>
                                </div>
                                <div>
                                  <dt>Email</dt>
                                  <dd>{user.email}</dd>
                                </div>
                                <div>
                                  <dt>Contact number</dt>
                                  <dd>{user.contact}</dd>
                                </div>
                                <div>
                                  <dt>Aadhaar number</dt>
                                  <dd>{user.aadhaar}</dd>
                                </div>
                                <div>
                                  <dt>PAN</dt>
                                  <dd>{user.pan || "Not given"}</dd>
                                </div>
                                <div className="is-full">
                                  <dt>Address</dt>
                                  <dd>{user.add}</dd>
                                </div>
                              </dl>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <Pager
            page={page}
            totalPages={totalPages}
            onChange={(p) => {
              setPage(p);
              setExpandedUserId(null);
            }}
          />
        </>
      )}
    </AdminLayout>
  );
};

export default AllUsers;
