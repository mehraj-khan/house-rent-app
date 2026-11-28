import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    house: { type: mongoose.Schema.Types.ObjectId, ref: 'House', required: true },
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false, default: null },
    landlord: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // 'direct' = بغیر آن لائن پیمنٹ کے ہوٹل/مالک سے براہِ راست بکنگ
    bookingMode: { type: String, enum: ['direct', 'escrow'], default: 'direct' },

    // گاہک کی براہِ راست تفصیلات (ہوٹل مالک کے کال کرنے کے لیے)
    guestName: { type: String, default: '' },
    guestPhone: { type: String, default: '' },
    guestsCount: { type: Number, default: 1 },
    roomsCount: { type: Number, default: 1 },
    note: { type: String, default: '' },

    rentType: {
      type: String,
      enum: ['daily', 'monthly', 'yearly', 'sale', 'visit'],
      default: 'daily',
    },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    durationCount: { type: Number, default: 1 },
    totalAmount: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },
    landlordAmount: { type: Number, default: 0 },

    paymentMethod: {
      type: String,
      enum: ['JazzCash', 'EasyPaisa', 'Pay at Property'],
      default: 'Pay at Property',
    },
    transactionId: { type: String, default: '' },

    status: {
      type: String,
      enum: [
        'pending_hotel',
        'confirmed',
        'declined',
        'cancelled',
        'pending_admin',
        'holding_escrow',
        'tenant_approved',
        'landlord_paid',
        'refunded',
      ],
      default: 'pending_hotel',
    },
  },
  { timestamps: true }
);

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;