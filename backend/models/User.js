import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, required: true },
    role: {
      type: String,
      enum: ['tenant', 'landlord', 'admin', 'user'],
      default: 'tenant',
    },
    resetOtp: { type: String, default: null },
    resetOtpExpires: { type: Date, default: null },

    // ✅ Owner / Hotel Verification Fields
    isVerified: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['none', 'pending', 'verified', 'rejected'],
      default: 'none',
    },
    verificationDocUrl: { type: String, default: '' },
    verificationCnicNumber: { type: String, default: '' },
    verificationNote: { type: String, default: '' },

    // ❤️ Wishlist
    savedHouses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'House' }],
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
export default User;