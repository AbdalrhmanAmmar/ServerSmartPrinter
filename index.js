import express from "express";
import cors from "cors";
import zebraRouter from "./routers/Printer/zebra.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/print", zebraRouter);

app.listen(3000, () => {
  console.log("Server running on port 3000");
  console.log("Frontend: http://localhost:5173");
  console.log("Backend:  http://localhost:3000");
});
