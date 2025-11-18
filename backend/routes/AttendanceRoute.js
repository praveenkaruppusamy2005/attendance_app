const express = require("express");
const Attendance = require("../models/Attendance");
const User = require("../models/User");
const Class = require("../models/Class");

const router = express.Router();

// Mark attendance
router.post("/mark", async (req, res) => {
  try {
    const { email, uniqueId, className, pin, timestamp } = req.body;

    if (!email || !uniqueId || !className || !pin || !timestamp) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Verify user
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    // Check device binding for students
    if (user.role === "student") {
      if (!user.uniqueId) {
        user.uniqueId = uniqueId;
        await user.save();
      } else if (user.uniqueId !== uniqueId) {
        return res.status(403).json({ message: "Device mismatch. Please use your registered device." });
      }
    }

    // Find class by name
    const cls = await Class.findOne({ name: className });
    if (!cls) return res.status(404).json({ message: "Class not found" });

    // Check if QR code is expired (more than 10 seconds old)
    const currentTime = Date.now();
    if (currentTime - timestamp > 10000) { // 10 seconds
      return res.status(403).json({ message: "QR code has expired. Please ask your teacher for a new one." });
    }

    // Check PIN
    if (cls.pin !== pin) {
      return res.status(403).json({ message: "Invalid PIN" });
    }

    // Check if attendance already marked for today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const existing = await Attendance.findOne({
      class: cls._id,
      student: user._id,
      date: { $gte: todayStart, $lt: todayEnd },
    });

    if (existing) {
      return res.status(400).json({ message: "Attendance already marked for today" });
    }

    // Mark attendance
    const attendance = new Attendance({
      class: cls._id,
      student: user._id,
      status: "present",
    });

    await attendance.save();

    res.json({ message: "Attendance marked successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get attendance history for a class
router.get("/history/class/:classId", async (req, res) => {
  try {
    const { classId } = req.params;
    
    const history = await Attendance.find({ class: classId })
      .populate("student", "name email rollNo")
      .sort({ date: -1 });
    
    res.json({ success: true, history });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get attendance history for a student
router.get("/history/student/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const history = await Attendance.find({ student: studentId })
      .populate("class", "name subject")
      .sort({ date: -1 });
    
    res.json({ success: true, history });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get today's attendance for a class
router.get("/today/:classId", async (req, res) => {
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

module.exports = router;