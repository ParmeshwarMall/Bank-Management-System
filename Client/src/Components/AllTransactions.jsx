import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import "jspdf-autotable";
import AdminLayout from "./AdminLayout";
import { Notice, Pager, rupees } from "./AdminKit";

const PER_PAGE = 10;

const AllTransactions = (props) => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await axios.get(`${props.api}/admin/allTransactions`, {
        withCredentials: true,
      });
      // newest first (dates are stored as YYYY-MM-DD and HH:MM:SS)
      setTransactions(
        [...response.data.transactions].sort((a, b) =>
          `${b.transdate} ${b.transtime}`.localeCompare(
            `${a.transdate} ${a.transtime}`
          )
        )
      );
    } catch (err) {
      console.error("Error fetching transactions:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [props.api]);

  useEffect(() => {
    load();
  }, [load]);

  const term = searchTerm.toLowerCase();
  const filtered = transactions.filter((t) =>
    (t.username || "").toLowerCase().includes(term)
  );
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const rows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const downloadPdf = () => {
    const doc = new jsPDF();
    doc.text("Transactions History", 14, 10);
    doc.autoTable({
      head: [["Username", "Amount", "Mode", "Date", "Time"]],
      body: filtered.map((t) => [
        t.username,
        t.amount,
        t.mode,
        t.transdate,
        t.transtime,
      ]),
      startY: 20,
    });
    doc.save("transactions.pdf");
  };

  return (
    <AdminLayout
      api={props.api}
      title="All transactions"
      subtitle="Every transaction in the bank, newest first."
    >
      <div className="ad-toolbar">
        <input
          type="search"
          className="ad-search"
          placeholder="Search by username"
          aria-label="Search transactions by username"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(1);
          }}
        />
        {!loading && !error && (
          <span className="ad-count">
            {filtered.length} transaction{filtered.length === 1 ? "" : "s"}
          </span>
        )}
        <span className="ad-toolbar-spacer"></span>
        <button
          type="button"
          className="ad-btn ad-btn-primary ad-btn-sm"
          onClick={downloadPdf}
          disabled={loading || filtered.length === 0}
        >
          Download PDF
        </button>
      </div>

      {error && (
        <Notice kind="error">
          Could not load transactions.{" "}
          <button type="button" className="ad-link-btn" onClick={load}>
            Try again
          </button>
        </Notice>
      )}

      {loading && <p className="ad-count">Loading transactions...</p>}

      {!loading && !error && (
        <>
          <div className="ad-table-wrap">
            {rows.length === 0 ? (
              <p className="ad-empty">No transactions found.</p>
            ) : (
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Username</th>
                    <th>Type</th>
                    <th className="is-num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t, i) => (
                    <tr key={t._id ?? i}>
                      <td>{t.transdate}</td>
                      <td>{t.transtime}</td>
                      <td>{t.username}</td>
                      <td>
                        <span
                          className={`ad-badge ${
                            t.mode === "Credit" ? "is-credit" : "is-debit"
                          }`}
                        >
                          {t.mode}
                        </span>
                      </td>
                      <td className="is-num">{rupees(t.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <Pager page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </AdminLayout>
  );
};

export default AllTransactions;
