import jwt from "jsonwebtoken";
import User from "../models/users.js";

// 401 = not logged in (or the login expired), 403 = logged in but not allowed here.

// Besides the token, the account must still exist and be open: closing an
// account ends its sessions at once instead of when the token expires.
export const userMiddleware = async (req, res, next) => {
  const token = req.cookies.userToken;

  if (!token) {
    return res.status(401).json({ message: "Please log in to continue." });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.SECRET_KEY);
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Your session has ended. Please log in again." });
  }

  const user = await User.findOne({ username: decoded.username }).select("status");
  if (!user) {
    return res
      .status(401)
      .json({ message: "Your session has ended. Please log in again." });
  }
  if (user.status === "closed") {
    return res.status(403).json({ message: "This account is closed." });
  }

  req.user = decoded;
  next();
};

export const adminMiddleware = (req, res, next) => {
  const token = req.cookies.adminToken;

  if (!token) {
    return res.status(401).json({ message: "Please log in to continue." });
  }

  try {
    const decoded = jwt.verify(token, process.env.SECRET_KEY);
    if (decoded.id !== "admin") {
      return res.status(403).json({ message: "You are not allowed to do this." });
    }
    next();
  } catch (error) {
    return res
      .status(401)
      .json({ message: "Your session has ended. Please log in again." });
  }
};
