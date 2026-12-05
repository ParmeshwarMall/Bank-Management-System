import Button from "@mui/material/Button";
import { useState, useEffect } from "react";
import axios from "axios";
import { NavLink } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "react-toastify";
import jsPDF from "jspdf";
import "jspdf-autotable";

export default function TransactionHistory(props) {
  const [user, setUser] = useState({ username: "", password: "" });
  const [transactions, setTransactions] = useState([]);
  const [style, setStyle] = useState({ display: "none" });
  const [passwordVisible, setPasswordVisible] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleInputs = (e) => {
    setUser({ ...user, [e.target.name]: e.target.value });
  };

  const submit = async (event) => {
    event.preventDefault();
    const toastId = toast.loading("Fetching transaction history...", {
      position: "top-center",
    });

    try {
      const res = await axios.post(`${props.api}/admin/transaction`, user, {
        withCredentials: true,
      });

      if (res.data === "InvalidU") {
        toast.info("Invalid Username!", { position: "top-center" });
      } else if (res.data === "InvalidP") {
        toast.info("Invalid Password!", { position: "top-center" });
      } else {
        setTransactions(res.data);
        setStyle({ display: "block" });
        setCurrentPage(1);
        toast.success("Transaction history shown below", {
          position: "top-center",
        });
      }
    } catch (err) {
      toast.error("Something went wrong", { position: "top-center" });
    } finally {
      toast.dismiss(toastId);
    }
  };

  const send = async (e) => {
    e.preventDefault();
    const toastId = toast.loading("Waiting for confirmation...", {
      position: "top-center",
    });
    try {
      const res = await axios.post(
        `${props.api}/admin/emailTransaction`,
        user,
        { withCredentials: true }
      );
      toast.success(res.data, { position: "top-center" });
    } catch {
      toast.error("Failed to send email");
    } finally {
      toast.dismiss(toastId);
    }
  };

  const handlePasswordVisibilityToggle = () => {
    setPasswordVisible(!passwordVisible);
  };

  // Pagination logic
  const totalPages = Math.ceil(transactions.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const currentTransactions = transactions.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  const handlePrint = () => {
    const doc = new jsPDF();
    doc.text("Transactions History", 14, 10);

    const tableColumn = ["Amount", "Mode", "Date", "Time"];
    const tableRows = transactions.map((t) => [
      t.amount,
      t.mode,
      t.transdate,
      t.transtime,
    ]);

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 20,
    });

    doc.save("transactions.pdf");
  };

  return (
    <div>
      {/* Login Form */}
      <div className="container8">
        <h1 className="mainhead">Welcome to Transaction History Page</h1>

        <form onSubmit={submit}>
          <div className="balinfo">
            <label className="form-label">Enter Username:</label>
            <input
              type="text"
              name="username"
              className="form-control form2"
              value={user.username}
              onChange={handleInputs}
              required
            />
          </div>

          <div className="balinfo">
            <label className="form-label">Enter Password:</label>
            <div className="pass">
              <input
                type={passwordVisible ? "text" : "password"}
                name="password"
                className="form-control form2"
                value={user.password}
                onChange={handleInputs}
                required
              />
              <button
                type="button"
                onClick={handlePasswordVisibilityToggle}
                className="eye-icon3"
              >
                {passwordVisible ? <Eye /> : <EyeOff />}
              </button>
            </div>
          </div>

          <Button type="submit" variant="outlined" id="balbtn">
            Submit
          </Button>
          <hr />
        </form>

        <NavLink to="/admdashboard">
          <Button variant="outlined" id="homebtn">
            Go to main dashboard
          </Button>
        </NavLink>
      </div>

      {/* Transaction History */}
      <div className="transhistory" style={style}>
        <h2 className="mainhead">Transaction History</h2>

        {transactions.length === 0 ? (
          <h3 style={{ textAlign: "center" }}>No transaction history found</h3>
        ) : (
          <>
            <div
              style={{ width: "90%", margin: "2vh auto", overflowX: "auto" }}
            >
              <table border="3" style={{ width: "100%", textAlign: "center" }}>
                <thead>
                  <tr>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Date</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {currentTransactions.map((transaction, index) => (
                    <tr key={index}>
                      <td>{transaction.amount}</td>
                      <td>{transaction.mode}</td>
                      <td>{transaction.transdate}</td>
                      <td>{transaction.transtime}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "20px",
                marginBottom: "20px",
              }}
            >
              <Button
                variant="outlined"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                Previous
              </Button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <Button
                variant="outlined"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-around",
                width: "90%",
                margin: "0 auto",
              }}
            >
              <Button
                variant="contained"
                className="btn btn-primary"
                onClick={send}
                style={{ height: "40px" }}
              >
                Send to email
              </Button>

              <Button
                variant="contained"
                className="btn btn-primary"
                onClick={handlePrint}
                style={{ height: "40px" }}
              >
                Print Transactions
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
