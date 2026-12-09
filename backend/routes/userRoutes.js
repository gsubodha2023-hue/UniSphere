const express = require("express");
const router = express.Router();

const {
  getProfile,
  updateProfile,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

const {
  profileValidation,
} = require("../middleware/authValidation");

router.get("/profile", protect, getProfile);

router.put(
  "/profile",
  protect,
  profileValidation,
  updateProfile
);

module.exports = router;
