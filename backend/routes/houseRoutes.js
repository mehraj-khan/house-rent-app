import express from 'express';
import {
  addHouse,
  getAllHouses,
  getHouseById,
  getSimilarHouses,
  deleteHouse,
  getMyHouses,
  updateHouse,
  requestFreeVisit,
  updateHouseAvailability,
  updateDealStatus,
  reportHouse,
  getAllReports,
  updateReportStatus,
} from '../controllers/houseController.js';
import { protect, isAdmin, rateLimiter } from '../middleware/authMiddleware.js';

const router = express.Router();

const visitLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many visit requests. Please wait a few minutes.',
});

const reportLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many reports submitted. Please wait a few minutes.',
});

router.get('/', getAllHouses);
router.get('/owner/:ownerId', protect, getMyHouses);
router.get('/admin/reports', protect, isAdmin, getAllReports);
router.put('/admin/reports/:reportId', protect, isAdmin, updateReportStatus);
router.get('/:id/similar', getSimilarHouses);
router.get('/:id', getHouseById);
router.post('/add', protect, addHouse);
router.post('/:id/request-visit', visitLimiter, requestFreeVisit);
router.post('/:id/report', reportLimiter, reportHouse);
router.put('/:id', protect, updateHouse);
router.delete('/:id', protect, deleteHouse);
router.put('/:id/availability', protect, updateHouseAvailability);
router.put('/:id/deal-status', protect, updateDealStatus);

export default router;