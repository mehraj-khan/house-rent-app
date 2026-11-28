import express from 'express';
import {
  createDirectBooking,
  createBooking,
  getBookedDates,
  getLandlordBookings,
  getTenantBookings,
  getAllBookings,
  updateBookingStatus,
} from '../controllers/bookingController.js';
import { protect, isAdmin, rateLimiter } from '../middleware/authMiddleware.js';

const router = express.Router();

const directBookingLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many booking requests. Please wait a few minutes.',
});

router.post('/direct', directBookingLimiter, createDirectBooking);
router.post('/create', protect, createBooking);
router.get('/booked-dates/:houseId', getBookedDates);
router.get('/all', protect, isAdmin, getAllBookings);
router.get('/landlord/:landlordId', protect, getLandlordBookings);
router.get('/tenant/:tenantId', protect, getTenantBookings);
router.put('/:id/status', protect, updateBookingStatus);

export default router;