const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const connectDB = require("./db");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Connect DB
connectDB()
  .then(() => console.log("MongoDB connected"))
  .catch((err) => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });

// Routes
app.use("/api/auth", require("./routes/AuthRoute"));
app.use("/api/class", require("./routes/ClassRoute"));
app.use("/api/attendance", require("./routes/AttendanceRoute"));

// Add this new route for getting today's attendance
app.get("/api/attendance/today/:classId", async (req, res) => {
  try {
    const { classId } = req.params;
    
    // Get today's date (start and end)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    
    const attendance = await Attendance.find({ 
      class: classId,
      date: { $gte: todayStart, $lt: todayEnd }
    }).populate("student", "name rollNo");
    
    res.json({ success: true, attendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something broke!", error: err.message });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0", () => console.log(`Server running on http://0.0.0.0:${PORT}`));