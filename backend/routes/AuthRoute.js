const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user (teacher or student)
 */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check if user already exists
    if (await User.findOne({ email })) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // For students, generate a uniqueId later (null for now)
    // For teachers, always keep it null
    let uniqueId = null;

    const user = new User({
      name,
      email,
      password: hashedPassword,
      role,
      uniqueId,
    });

    await user.save();

    res.status(201).json({
      message: "User registered successfully",
      email: user.email,
      role: user.role,
      uniqueId: user.uniqueId, // null at register
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    res.json({
      _id: user._id,
      email: user.email,
      role: user.role,
      uniqueId: user.uniqueId,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/**
 * @route   POST /api/auth/bind-uniqueid
 * @desc    Bind device uniqueId to student
 */
router.post("/bind-uniqueid", async (req, res) => {
  try {
    const { email, uniqueId } = req.body;

    if (!email || !uniqueId) {
      return res.status(400).json({ message: "Email and uniqueId are required" });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    // Only students can bind
    if (user.role !== "student") {
      return res.status(400).json({ message: "Only students can bind a device" });
    }

    // If student not bound yet → bind new device
    if (!user.uniqueId) {
      // Prevent binding same device to multiple students
      const existing = await User.findOne({ uniqueId });
      if (existing) {
        return res
          .status(403)
          .json({ message: "Device already bound to another student" });
      }

      user.uniqueId = uniqueId;
      await user.save();
      return res.json({ success: true, message: "Device bound successfully" });
    }

    // Already bound → check if same device
    if (user.uniqueId === uniqueId) {
      return res.json({ success: true, message: "Device already bound to this student" });
    }

    // Trying to bind to another device
    return res
      .status(403)
      .json({ message: "Student already bound to another device" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});
// Get user by email
router.post("/get-user", async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });
    
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
