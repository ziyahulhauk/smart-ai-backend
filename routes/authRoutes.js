const express =
  require("express");

const router =
  express.Router();

const {
  loginUser,
    forgotPassword,
resetPassword,
verifyOtp,
register,
} = require(
  "../controllers/authController"
);

router.post(
  "/register",
  register
);

router.post(
  "/login",
  loginUser
);
router.post(
  "/forgot-password",
  forgotPassword
);

router.post(
  "/reset-password/:token",
  resetPassword
);
router.post(
  "/verify-otp",
  verifyOtp
);

module.exports = router;