const express = require("express");

const router = express.Router();

// Importing individual route files
const authRoutes = require("./auth");
const assitantRoutes = require("./assistant");
const profileRoutes = require("./profile");
const taskRouter = require("./task-router");
const adminUserRoutes = require("./users");
const paymentRoutes = require("./payment");
const otpRoutes = require("./otp");
const fileRoutes = require("./files");
const subscriptionRoutes = require("./subscription");
const chatRoutes = require("./chat");

router.use("/api", authRoutes);
router.use("/api", assitantRoutes);
router.use("/api", profileRoutes);
router.use("/api", taskRouter);
router.use("/api", adminUserRoutes);
router.use("/api", paymentRoutes);
router.use("/api", otpRoutes);
router.use("/api", fileRoutes);
router.use("/api", subscriptionRoutes);
router.use("/api", chatRoutes);

// Export the router
module.exports = router;
