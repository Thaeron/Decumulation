import express from "express";
import cors from "cors";
import { simulateRouter } from "./routes/simulate";

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/simulate", simulateRouter);

app.listen(PORT, () => {
  console.log(`RRIF/LIF planner API listening on http://localhost:${PORT}`);
});
