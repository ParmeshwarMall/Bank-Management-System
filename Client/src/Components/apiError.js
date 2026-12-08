// The API answers every error with `{ message }` and a proper status code.
// This returns that message, or a safe fallback when the server could not be reached.
export const apiMessage = (
  err,
  fallback = "Something went wrong. Please try again."
) => err?.response?.data?.message || fallback;
