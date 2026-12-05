import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { NavLink } from "react-router-dom";
import Button from "@mui/material/Button";

const AllUsers = (props) => {
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedUserId, setExpandedUserId] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchUsers = async () => {
      const toastId = toast.loading("Fetching User details, please wait...", {
        position: "top-center",
      });

      try {
        const response = await axios.get(`${props.api}/admin/allUsers`, {
          withCredentials: true,
        });
        const { users } = response.data;
        setUsers(users);
        toast.dismiss(toastId);
        toast.success("User data fetched successfully", {
          position: "top-center",
        });
      } catch (error) {
        toast.dismiss(toastId);
        toast.error("Failed to fetch data", {
          position: "top-center",
        });
        console.error("Error fetching users:", error);
      }
    };

    fetchUsers();
  }, [props.api]);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
    setExpandedUserId(null);
  }, [searchTerm]);

  const toggleDetails = (userId) => {
    setExpandedUserId(expandedUserId === userId ? null : userId);
  };

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
  };

  // Filter users
  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination logic
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const currentUsers = filteredUsers.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  return (
    <div className="container8">
      <h1 className="mainhead">Users Detail</h1>

      {/* Search */}
      <div style={{ margin: "20px 0px" }}>
        <input
          type="text"
          placeholder="Search by name..."
          value={searchTerm}
          onChange={handleSearch}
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

      {/* No users */}
      {currentUsers.length === 0 ? (
        <div style={{ textAlign: "center", marginTop: "20px" }}>
          <h2>No users found</h2>
        </div>
      ) : (
        <>
          <div style={{ width: "90%", margin: "2vh auto", overflowX: "auto" }}>
            <table border="3" style={{ width: "100%", textAlign: "center" }}>
              <thead>
                <tr>
                  <th>S.No.</th>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Check Details</th>
                </tr>
              </thead>
              <tbody>
                {currentUsers.map((user, index) => (
                  <React.Fragment key={user._id}>
                    <tr>
                      <td>{indexOfFirstItem + index + 1}</td>
                      <td>{user.name}</td>
                      <td>{user.username}</td>
                      <td>
                        <button
                          className="form-select"
                          onClick={() => toggleDetails(user._id)}
                        >
                          {expandedUserId === user._id
                            ? "Hide Details"
                            : "Show Details"}
                        </button>
                      </td>
                    </tr>

                    {expandedUserId === user._id && (
                      <tr>
                        <td colSpan="4">
                          <div
                            style={{
                              padding: "10px",
                              display: "flex",
                              flexDirection: "column",
                              textAlign: "left",
                            }}
                          >
                            <img
                              src={user.image}
                              alt="user"
                              style={{
                                height: "200px",
                                width: "200px",
                                margin: "10px 0px",
                              }}
                            />
                            <img
                              src={user.signature}
                              alt="signature"
                              style={{
                                height: "40px",
                                width: "200px",
                                margin: "10px 0px",
                              }}
                            />
                            <ul>
                              <li><strong>Name:</strong> {user.name}</li>
                              <li><strong>Father Name:</strong> {user.fname}</li>
                              <li><strong>DOB:</strong> {user.dob}</li>
                              <li><strong>Email:</strong> {user.email}</li>
                              <li><strong>Contact:</strong> {user.contact}</li>
                              <li><strong>Aadhaar:</strong> {user.aadhaar}</li>
                              <li><strong>PAN:</strong> {user.pan}</li>
                              <li><strong>Account Type:</strong> {user.acctype}</li>
                              <li><strong>Balance:</strong> {user.amount}</li>
                              <li><strong>Address:</strong> {user.add}</li>
                            </ul>
                          </div>
                        </td>
                      </tr>
                    )}

                    <tr>
                      <td colSpan="4">
                        <hr style={{ borderTop: "3px solid black" }} />
                      </td>
                    </tr>
                  </React.Fragment>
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

      <NavLink to="/admdashboard">
        <Button variant="outlined" id="homebtn">
          Go to main dashboard
        </Button>
      </NavLink>
    </div>
  );
};

export default AllUsers;
