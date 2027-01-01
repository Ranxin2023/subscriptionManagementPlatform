import express from "express";
import dotenv from "dotenv";
import handler from "../api/chat.mjs";

dotenv.config();

const app = express();

app.use(express.json());

app.post("/api/chat", handler);

app.listen(3001, "127.0.0.1", () => {
  console.log("AI Server running on port 3001");
});