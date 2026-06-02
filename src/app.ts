import express from "express";
import agendamentosRoute from "./routes/agendamentos.route";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/agendamentos", agendamentosRoute);

export default app;
