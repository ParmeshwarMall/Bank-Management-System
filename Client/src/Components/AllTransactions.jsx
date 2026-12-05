import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { NavLink } from "react-router-dom";
import Button from "@mui/material/Button";
import jsPDF from "jspdf";
import "jspdf-autotable";

const AllTransactions = (props) => {
  const [transactions, setTransactions] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchTransactions = async () => {
      const toastId = toast.loading("Fetching Transactions, please wait...", {
        position: "top-center",
      });

      try {
        const response = await axios.get(
          `${props.api}/admin/allTransactions`,
          { withCredentials: true }
        );

        setTransactions(response.data);
        toast.dismiss(toastId);
        toast.success("Transactions fetched successfully", {
          position: "top-center",
        });
      } catch (error) {
        toast.dismiss(toastId);
        toast.error("Failed to fetch transactions", {
          position: "top-center",
        });
        console.error("Error fetching transactions:", error);
      }
    };

    fetchTransactions();
  }, [props.api]);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleSearchTerm = (event) => {
    setSearchTerm(event.target.value);
  };

  // Filter transactions
  const filteredTransactions = transactions.filter((transaction) =>
    transaction.username
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  // Pagination logic
  const totalPages = Math.ceil(
    filteredTransactions.length / itemsPerPage
  );

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const currentTransactions = filteredTransactions.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  const handlePrint = () => {
    const doc = new jsPDF();
    doc.text("Transactions History", 14, 10);

    const tableColumn = ["Username", "Amount", "Mode", "Date", "Time"];
    const tableRows = filteredTransactions.map((transaction) => [
      transaction.username,
      transaction.amount,
      transaction.mode,
      transaction.transdate,
      transaction.transtime,
    ]);

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 20,
    });

    doc.save("transactions.pdf");
  };

  return (
    <div className="transhistory">
      <h2 className="mainhead">Transactions History</h2>

      {/* Search */}
      <div style={{ margin: "20px 0px" }}>
        <input
          type="text"
          placeholder="Search by username..."
          value={searchTerm}
          onChange={handleSearchTerm}
          style={{
            padding: "10px",
            width: "90%",
            margin: "0 auto",
            display: "block",
            borderRadius: "5px",
            border: "1px solid #ccc",
          }}
        />
      </div>

      {/* Table */}
      {currentTransactions.length === 0 ? (
        <div style={{ textAlign: "center", marginTop: "20px" }}>
          <h2>No Transaction History Found</h2>
        </div>
      ) : (
        <>
          <div style={{ width: "90%", margin: "2vh auto", overflowX: "auto" }}>
            <table border="3" style={{ width: "100%", textAlign: "center" }}>
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Amount</th>
                  <th>Mode</th>
                  <th>Date</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {currentTransactions.map((transaction, index) => (
                  <tr key={index}>
                    <td>{transaction.username}</td>
                    <td>{transaction.amount}</td>
                    <td>{transaction.mode}</td>
                    <td>{transaction.transdate}</td>
                    <td>{transaction.transtime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "20px",
              marginBottom: "20px",
            }}
          >
            <Button
              variant="outlined"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => prev - 1)}
            >
              Previous
            </Button>

            <span>
              Page {currentPage} of {totalPages}
            </span>

            <Button
              variant="outlined"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </div>
        </>
      )}

      {/* Footer Buttons */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-around",
          alignItems: "center",
          width: "90%",
          margin: "0 auto",
        }}
      >
        <NavLink to="/admdashboard">
          <Button variant="outlined" id="homebtn">
            Go to main dashboard
          </Button>
        </NavLink>

        <Button
          variant="outlined"
          onClick={handlePrint}
          style={{ height: "40px" }}
        >
          Print Transactions
        </Button>
      </div>
    </div>
  );
};

export default AllTransactions;
