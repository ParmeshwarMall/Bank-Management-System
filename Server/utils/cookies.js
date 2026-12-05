// Cross-site cookies (SameSite=None) need HTTPS. When the client runs on https
// (production) use them; on plain http://localhost use normal dev cookies.
const isSecureDeploy = (process.env.CLIENT_ORIGIN || "").startsWith("https");

export const cookieOptions = {
  httpOnly: true,
  secure: isSecureDeploy,
  sameSite: isSecureDeploy ? "None" : "Lax",
};
