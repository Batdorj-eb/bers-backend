import express from "express";
import cors from "cors";
import "dotenv/config";
import categoriesRouter from "./routes/categories.js";
import newsRouter from "./routes/news.js";
import uploadRouter, { uploadsDir } from "./routes/upload.js";
import authRouter from "./routes/auth.js";
import usersRouter from "./routes/users.js";
import adsRouter from "./routes/ads.js";
import commentsRouter from "./routes/comments.js";

const app = express();
const port = Number(process.env.PORT) || 4000;
const corsOrigins = [
  "https://bers.mn",
  "https://www.bers.mn",
  "http://localhost:3000",
];

app.use(cors({
  origin: corsOrigins,
}));
app.use(express.json());
app.use("/uploads", express.static(uploadsDir));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/ads", adsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/news/:slug/comments", commentsRouter);
app.use("/api/news", newsRouter);
app.use("/api/upload", uploadRouter);

app.use((_req, res) => {
  res.status(404).json({ data: null, error: "Not found" });
});

app.listen(port, () => {
  console.log(`BERS API running on http://localhost:${port}`);
});
