import express from "express";
import cors from "cors";
import userrouter from "./routes/userrouter.js";

const app = express();

app.use(cors()); // 👈 FIX HERE
app.use(express.json());
app.use(express.static("public"));

app.use("/user", userrouter);

const port = 3000;

app.listen(port, () => {
  console.log(`server is running on ${port}`);
});