// One way to report errors from the API.
//
//   throw new HttpError(404, "No customer with that username.");
//
// Express 5 passes errors thrown in async handlers to errorHandler, which answers
// with the status and `{ message }`. Anything unexpected becomes a generic 500
// (the real error is logged, never sent to the client).

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const duplicateMessages = {
  username: "That username is already taken.",
  aadhaar: "An account already uses this Aadhaar number.",
  pan: "An account already uses this PAN.",
};

export const notFound = (req, res) => {
  res.status(404).json({ message: "Not found." });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  // a unique index refused a duplicate (a race the up-front checks could not see)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? err.keyValue ?? {})[0];
    return res.status(409).json({ message: duplicateMessages[field] ?? "That value is already in use." });
  }
  // body-parser: broken JSON in the request
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "The request could not be read." });
  }

  console.error(err);
  res
    .status(500)
    .json({ message: "Something went wrong. Please try again later." });
};
