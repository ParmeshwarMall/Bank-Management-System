import jwt from "jsonwebtoken";

// 401 = not logged in (or the login expired), 403 = logged in but not allowed here.

export const userMiddleware = (req, res, next) => {
  const token = req.cookies.userToken;

  if (!token) {
    return res.status(401).json({ message: "Please log in to continue." });
  }

  try {
    req.user = jwt.verify(token, process.env.SECRET_KEY);
    next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Your session has ended. Please log in again." });
  }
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
