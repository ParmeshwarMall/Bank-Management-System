// Rejects request bodies containing MongoDB operator keys such as {"$ne": null},
// which could otherwise be used to bypass username/password lookups.
const hasOperatorKey = (value) => {
  if (!value || typeof value !== "object") return false;
  return Object.entries(value).some(
    ([key, v]) => key.startsWith("$") || key.includes(".") || hasOperatorKey(v)
  );
};

export const noSqlGuard = (req, res, next) => {
  if (hasOperatorKey(req.body)) {
    return res.status(400).json({ message: "The request could not be read." });
  }
  next();
};
