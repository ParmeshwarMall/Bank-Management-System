import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import { v2 as cloudinary } from "cloudinary";
import { noSqlGuard } from "./middlewares/noSqlGuard.js";
import { notFound, errorHandler } from "./utils/http.js";
import { requireMigrated } from "./utils/migrations.js";
import { ensureIndexes } from "./utils/indexes.js";
const app = express();
const port = process.env.PORT || 8000;

// Set TRUST_PROXY=1 when deployed behind a proxy (Render, Heroku, ...) so rate
// limiting sees the real client IP.
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY));
}

// Allowed browser origin(s), comma separated. Example for production:
// CLIENT_ORIGIN=https://bharat-bank.netlify.app
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_APIKEY,
  api_secret: process.env.CLOUDINARY_SECRETKEY,
});

import userRoutes from "./routes/user.js";
import adminRoutes from "./routes/admin.js";

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(noSqlGuard);

const mongoUrl = process.env.MONGO_URL;

main()
  .then(async () => {
    console.log("Connection success");
    await ensureIndexes();
  })
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect(mongoUrl);
}

// nothing may touch money until the database has been migrated (npm run migrate:apply)
app.use(requireMigrated);

app.use("/user", userRoutes);
app.use("/admin", adminRoutes);

// must come after the routes
app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Server start on port ${port}`);
});
