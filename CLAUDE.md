# BharatBank – Working Rules

A banking web app. `Client/` is React 19 + Vite. `Server/` is Node, Express 5 and Mongoose (MongoDB). The admin and the user each have their own login, cookie and routes.

## Project layout
- `Client/src/Components/` – one component per screen. `Client/src/Context/` – dashboard caches.
- `Server/routes/` → `controllers/` → `models/`. Shared logic goes in `Server/utils/` (money, otp, mail, cookies, history). Middleware goes in `Server/middlewares/`.
- Server env vars live in `Server/.env` (never committed): `SECRET_KEY, MONGO_URL, CLOUDINARY_*, EMAIL_*, ADMIN_ID, ADMIN_PASSWORD`, optional `CLIENT_ORIGIN, PORT, TRUST_PROXY`.
- Run: `cd Server && npm run dev`, `cd Client && npm run dev`. Check the client with `npx vite build`, and the server with `node --check <file>`.

## How we work
1. **Understand before changing.** Read the code that is affected. Don't guess at behavior, and don't assume an old summary is still true.
2. **Smallest correct change.** Do what was asked, no more. No drive-by refactors, no new dependencies without a clear reason, no speculative features.
3. **Reuse before writing.** Look for an existing helper in `utils/` or a component first. Don't copy-paste logic. Extract it when it is used in a second place.
4. **Verify before saying done.** Build or run it, test the happy path and at least one failure path, and report honestly what was and wasn't tested.
5. **Ask before risky actions.** Deleting files or data, `git reset/checkout --`, force-push, dropping DB data, changing credentials, and anything sent outside the machine all need confirmation first. Look at the target before deleting or overwriting.
6. **Git hygiene.** Commit only when asked. Use small commits with a "why" message. Never commit `.env`, secrets, `node_modules` or `dist`. This is one repo: do not create nested `.git` folders.

## Code quality
- Clear names, small functions, one job each. Comments explain *why*, not *what*.
- Handle errors explicitly. Never swallow them with an empty `catch`. Log the detail on the server and send the client a generic message.
- No dead code, unused imports, `console.log` debugging or commented-out blocks left behind.
- Keep the style of the surrounding file (formatting, naming, ES modules).
- React: controlled inputs, `className`/`htmlFor` (not `class`/`for`), stable `key`s, correct `useEffect` dependencies, and loading and error states for every request.

## Security (this is a bank)
- **Never trust the client.** Identity comes from the JWT cookie (`req.user`), never from the request body. Every non-public route needs `userMiddleware` or `adminMiddleware`.
- Validate and sanitize every input: type, range and length. Amounts must be finite, positive numbers. Reject objects where strings are expected.
- OTPs and verification are checked **on the server** and expire. Never return an OTP, hash or secret in a response.
- Passwords are hashed with bcrypt (cost 12) and never logged or returned. Select `-password` on every user query that is sent out.
- No secrets or credentials in code. Use env vars. Cookies are `httpOnly`, and `secure`/`SameSite` come from `utils/cookies.js`.
- Rate-limit anything that logs in, sends email or checks OTPs.
- Don't leak internals: no raw `err.message` to the client, and as little as possible about whether an account exists.

## Money and data integrity
- Balance changes must be **atomic** (`$inc` with a `$gte` guard), never read → modify → `save()`. Use `utils/money.js`.
- Every balance change writes a matching `Transaction` record. A transfer can't be to yourself, and a failure after a debit must refund it.
- Add unique indexes for anything that must be unique (`username`).
- Keep API response strings stable unless the client is updated in the same change. The client matches on strings like `"InvalidU"`, `"exist"` and `"Invalid Password"`.

## API and UI conventions
- Use correct HTTP status codes for new endpoints. For existing endpoints that return 200 with a message, change them only together with their client code.
- When a server route changes, update every client call to it in the same change (grep for the path).
- Every protected admin or user call uses `withCredentials: true`.
- Handle loading, empty and error states in the UI, and show the user a clear message.

## Testing and review checklist (before finishing)
- [ ] Client builds (`npx vite build`) and server files pass `node --check`.
- [ ] New or changed routes were exercised (success, wrong input, no auth).
- [ ] No secrets, debug logs or unrelated changes in the diff (`git diff`).
- [ ] Client and server still agree on routes, fields and response strings.
- [ ] Anything left undone or unverified is stated plainly in the summary.

## Communication
- Reply in the language the user uses (Hindi/Hinglish or English). Keep it short and plain. Say what changed, why, and what is left.
