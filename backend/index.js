require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 3000;


//connect to the database
require("./conn");
//cors setup
app.use(
  cors({
    credentials: true,
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  })
);
// Middleware to parse JSON bodies
app.use(express.json());
// Sample route
app.get("/", (req, res) => {
  res.send("Hello World!");
});
// routes
// Resume routes
const resumeRouter = require("./router/resume");
app.use("/api/resume", resumeRouter);
// User routes
const userRouter = require("./router/user");
app.use("/api/user", userRouter);


// Start the server
app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
