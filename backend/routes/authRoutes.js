const express = require("express");
const router = express.Router();

const {
  register,
  login,
} = require("../controllers/authController");

const {
  registerValidation,
  loginValidation,
} = require("../middleware/authValidation");

const {
  createAuthLimiters,
} = require("../middleware/authRateLimit");

const {
  loginGlobalLimiter,
  loginAccountLimiter,
  registerGlobalLimiter,
  registerAccountLimiter,
} = createAuthLimiters();

router.post(
  "/register",
  registerGlobalLimiter,
  registerValidation,
  registerAccountLimiter,
  register
);

router.post(
  "/login",
  loginGlobalLimiter,
  loginValidation,
  loginAccountLimiter,
  login
);

module.exports = router;
