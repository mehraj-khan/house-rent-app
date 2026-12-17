import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import dns from 'dns';
import authRoutes from './routes/authRoutes.js';
import houseRoutes from './routes/houseRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import requirementRoutes from './routes/requirementRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import offerRoutes from './routes/offerRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import tenantRequestRoutes from './routes/tenantRequestRoutes.js';
import adRoutes from './routes/adRoutes.js';

dotenv.config();

// 1. DNS صرف لوکل کمپیوٹر پر چلے، Vercel کلاؤڈ میں بلاک نہ کرے
if (!process.env.VERCEL) {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ limit: '25mb', extended: true }));

// لوکل پر ہر API کی اسپیڈ دیکھنے کے لیے ٹائمر
if (!process.env.VERCEL) {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
    });
    next();
  });
}

// 2. کلاؤڈ اور لوکل کے لیے تیز Connection Caching
let cachedPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;
  if (!cachedPromise) {
    cachedPromise = mongoose
      .connect(process.env.MONGO_URI, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 8000,
      })
      .then((m) => {
        console.log('MongoDB Database kamyabi se connect ho gaya hai! ✅');
        return m;
      })
      .catch((error) => {
        cachedPromise = null;
        console.error('❌ Database connection error:', error.message);
        throw error;
      });
  }
  await cachedPromise;
};

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: 'Database connection error', error: err.message });
  }
});

// تمام روٹس
app.use('/api/auth', authRoutes);
app.use('/api/houses', houseRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/requirements', requirementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/tenant-requests', tenantRequestRoutes);
app.use('/api/ads', adRoutes);

app.get('/', (req, res) => {
  res.send('House Rent Web App Server is Running Successfully! 🏠');
});

if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server chal raha hai: http://localhost:${PORT}`);
      });
    })
    .catch((err) => console.error('Startup DB error:', err.message));
}

export default app;