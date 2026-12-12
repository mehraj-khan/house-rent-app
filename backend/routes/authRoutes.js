import express from 'express';
import {
  registerUser,
  loginUser,
  googleLogin,
  updateProfile,
  sendVerificationOTP,
  verifyOTPAndRegister,
  sendResetOtp,
  resetPassword,
  toggleWishlist,
  getWishlist,
  getMyProfile,
  applyForVerification,
} from '../controllers/authController.js';
import { protect, rateLimiter } from '../middleware/authMiddleware.js';

const router = express.Router();

const authLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many login/register attempts. Please wait 15 minutes.',
});

const otpLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 6,
  message: 'Too many OTP requests. Please try again after 15 minutes.',
});

router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);
router.post('/google', authLimiter, googleLogin);
router.get('/me', protect, getMyProfile);
router.put('/profile', protect, updateProfile);
router.post('/apply-verification', protect, applyForVerification);
router.post('/forgot-password', otpLimiter, sendResetOtp);
router.post('/reset-password', authLimiter, resetPassword);

router.post('/send-otp', otpLimiter, sendVerificationOTP);
router.post('/verify-otp', authLimiter, verifyOTPAndRegister);

router.get('/wishlist', protect, getWishlist);
router.post('/wishlist/:houseId', protect, toggleWishlist);

export default router;