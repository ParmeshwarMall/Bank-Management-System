import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import AdminLayout from "./AdminLayout";
import { Notice, Pager } from "./AdminKit";
import { TransactionTable, downloadTransactionsPdf, newestFirst } from "./TransactionTable";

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
      setTransactions(newestFirst(response.data.transactions));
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

  const downloadPdf = () =>
    downloadTransactionsPdf({
      title: "Transactions History",
      rows: filtered,
      showAccount: true,
    });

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
              <TransactionTable rows={rows} showAccount />
            )}
          </div>
          <Pager page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </AdminLayout>
  );
};

export default AllTransactions;
