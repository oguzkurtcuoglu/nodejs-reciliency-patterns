import express from "express";
import { rateLimit } from "express-rate-limit";

const app = express();
const PORT = 3456;
const LIMIT = 5;
const WINDOW_MS = 3 * 1000;
const RATE_LIMIT_MESSAGE = "Too Many Requests";

const limiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: LIMIT,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: RATE_LIMIT_MESSAGE },
});

app.use(limiter);

app.get("/", (req, res) => {
  res.json({ message: "Hello" });
});

app.get("/api", (req, res) => {
  res.json({ data: "API response" });
});

const log = (message) => {
  const ts = new Date().toISOString().split("T")[1].slice(0, -1);
  console.log(`${ts} ${message}`);
};

async function runTestRequests() {
  await new Promise((r) => setTimeout(r, 500));
  const url = `http://localhost:${PORT}/`;
  while (true) {
    try {
      const res = await fetch(url);
      if (res.status === 200) {
        log(`[OK] ${res.status} ${url}`);
      } else if (res.status === 429) {
        log(`[RATE LIMIT] ${res.status} ${url}`);
      }
    } catch (err) {
      log(`[ERROR] ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 300));
  }
}

app.listen(PORT, () => {
  log(`Application is running on http://localhost:${PORT}`);
  runTestRequests();
});
