import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    house: { type: mongoose.Schema.Types.ObjectId, ref: 'House', required: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reporterName: { type: String, default: 'Guest' },
    reporterPhone: { type: String, default: '' },
    reason: {
      type: String,
      enum: [
        'fake_listing',
        'already_sold_rented',
        'wrong_price',
        'wrong_phone',
        'fraud_spam',
        'other',
      ],
      required: true,
    },
    details: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'resolved', 'dismissed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

const Report = mongoose.model('Report', reportSchema);
export default Report;