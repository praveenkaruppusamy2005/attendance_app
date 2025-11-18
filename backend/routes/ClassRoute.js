const express = require("express");
const Class = require("../models/Class");
const User = require("../models/User");
const router = express.Router();

// ✅ New Route: Get classes by teacher email
router.get("/teacher/email/:email", async (req, res) => {
  try {
    const { email } = req.params;

    // Find teacher by email
    const teacher = await User.findOne({ email, role: "teacher" });
    if (!teacher) {
      return res.status(404).json({ success: false, message: "Teacher not found" });
    }

    // Find classes by teacherId
    const classes = await Class.find({ teacher: teacher._id })
      .populate("teacher", "name email")
      .populate("students", "name email rollNo");

    res.json({ success: true, classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get classes by teacher ID
router.get("/teacher/:teacherId", async (req, res) => {
  try {
    const { teacherId } = req.params;
    
    const classes = await Class.find({ teacher: teacherId })
      .populate("teacher", "name email")
      .populate("students", "name email rollNo");
    
    res.json({ success: true, classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get students for a specific class
router.get("/:classId/students", async (req, res) => {
  try {
    const { classId } = req.params;
    
    // Find the class and populate the students
    const cls = await Class.findById(classId).populate("students", "name email rollNo");
    
    if (!cls) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }
    
    res.json({ success: true, students: cls.students });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update PIN by className
router.post("/update-pin-by-name", async (req, res) => {
  try {
    const { className, pin } = req.body;
    
    if (!className || !pin) {
      return res.status(400).json({ success: false, message: "Missing className or pin" });
    }
    
    const cls = await Class.findOneAndUpdate(
      { name: className }, 
      { pin }, 
      { new: true }
    );
    
    if (!cls) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    res.json({ success: true, message: "PIN updated by name", class: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get class by name
router.get("/name/:className", async (req, res) => {
  try {
    const { className } = req.params;
    
    const cls = await Class.findOne({ name: className }).populate("teacher", "name email");
    
    if (!cls) {
      return res.status(404).json({ success: false, message: "Class not found" });
    }

    res.json({ success: true, class: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get all classes
router.get("/all", async (req, res) => {
  try {
    const classes = await Class.find({}).populate("teacher", "name email");
    res.json({ success: true, classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get classes for a student
router.get("/student/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const classes = await Class.find({ students: studentId })
      .populate("teacher", "name email")
      .populate("students", "name email rollNo");
    res.json({ success: true, classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get attendance summary for teacher
router.get("/teacher/:teacherId/attendance-summary", async (req, res) => {
  try {
    const { teacherId } = req.params;
    const classes = await Class.find({ teacher: teacherId });

    const summaries = await Promise.all(classes.map(async (cls) => {
      const totalAttendance = await Attendance.countDocuments({ class: cls._id });
      const presentCount = await Attendance.countDocuments({ class: cls._id, status: "present" });

      return {
        classId: cls._id,
        className: cls.name,
        totalAttendance,
        presentCount,
        attendanceRate: totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0
      };
    }));

    res.json({ success: true, summaries });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
