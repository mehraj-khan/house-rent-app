import jwt from 'jsonwebtoken';
import Booking from '../models/Booking.js';
import House from '../models/House.js';
import Notification from '../models/Notification.js';
import { sendNewBookingEmail } from '../utils/sendEmail.js';

const ACTIVE_BOOKING_STATUSES = [
  'confirmed',
  'holding_escrow',
  'tenant_approved',
  'landlord_paid',
];

// ٹائم زون کے فرق (PKT vs UTC) سے بچنے کے لیے محفوظ YYYY-MM-DD ہیلپرز
const toUTCYMD = (input) => {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const addDaysUTCYMD = (ymd, days) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return toUTCYMD(dt);
};

const getNightDatesYMD = (startInput, endInput) => {
  const startStr = toUTCYMD(startInput);
  const endStr = toUTCYMD(endInput);
  if (!startStr || !endStr || endStr <= startStr) return [];

  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  const cursor = new Date(Date.UTC(sy, sm - 1, sd));
  const end = new Date(Date.UTC(ey, em - 1, ed));

  const nights = [];
  let safety = 0;
  while (cursor < end && safety < 365) {
    nights.push(toUTCYMD(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    safety++;
  }
  return nights;
};

// ہوٹل میں کسی تاریخ پر پہلے سے کنفرم کمروں کی گنتی چیک کرنے کا ہیلپر
const checkHotelCapacity = async ({ house, checkIn, checkOut, requestedRooms = 1, excludeBookingId = null }) => {
  const totalRooms = Math.max(1, Number(house.totalRooms) || 1);
  const nights = getNightDatesYMD(checkIn, checkOut);

  if (nights.length === 0) {
    return { ok: false, message: 'Check-out date must be after Check-in date!' };
  }

  if (requestedRooms > totalRooms) {
    return {
      ok: false,
      message: `Is room category mein sirf ${totalRooms} room(s) mojood hain.`,
    };
  }

  // 1. مالک کی طرف سے کیلنڈر میں بلاک کی گئی تاریخیں چیک کریں
  const blockedSet = new Set(Array.isArray(house.blockedDates) ? house.blockedDates : []);
  const blockedHit = nights.find((d) => blockedSet.has(d));
  if (blockedHit) {
    return {
      ok: false,
      message: `Tareekh ${blockedHit} hotel ki taraf se blocked / unavailable hai.`,
    };
  }

  // 2. پہلے سے Confirmed بکنگز کے کمرے گنیں
  const bookingFilter = {
    house: house._id,
    status: { $in: ACTIVE_BOOKING_STATUSES },
    checkIn: { $lt: new Date(checkOut) },
    checkOut: { $gt: new Date(checkIn) },
  };
  if (excludeBookingId) {
    bookingFilter._id = { $ne: excludeBookingId };
  }

  const overlappingBookings = await Booking.find(bookingFilter)
    .select('checkIn checkOut roomsCount')
    .lean();

  const nightCounts = {};
  for (const b of overlappingBookings) {
    const bNights = getNightDatesYMD(b.checkIn, b.checkOut);
    const rCount = Math.max(1, Number(b.roomsCount) || 1);
    for (const n of bNights) {
      nightCounts[n] = (nightCounts[n] || 0) + rCount;
    }
  }

  const fullNight = nights.find((n) => (nightCounts[n] || 0) + requestedRooms > totalRooms);
  if (fullNight) {
    return {
      ok: false,
      message: `Maazrat! Tareekh ${fullNight} ko sab rooms pehle se booked hain.`,
    };
  }

  return { ok: true };
};

// 1. 🏨 براہِ راست ہوٹل / کمرہ بکنگ ریکوئسٹ (0 روپے آن لائن — Pay at Hotel)
export const createDirectBooking = async (req, res) => {
  try {
    const {
      houseId,
      guestName,
      guestPhone,
      rentType,
      checkIn,
      checkOut,
      durationCount,
      guestsCount,
      roomsCount,
      totalAmount,
      note,
    } = req.body;

    if (!houseId || !guestName || !guestPhone || !checkIn || !checkOut) {
      return res.status(400).json({
        message: 'Name, phone, check-in and check-out dates are required!',
      });
    }

    const house = await House.findById(houseId).populate('owner', 'name phone email');
    if (!house) {
      return res.status(404).json({ message: 'Property or Hotel not found!' });
    }
    if (house.purpose === 'sale') {
      return res.status(400).json({ message: 'Sale properties cannot be booked as a rental stay.' });
    }
    if (!house.owner) {
      return res.status(400).json({ message: 'Owner information not available for this listing.' });
    }

    const newStart = new Date(checkIn);
    const newEnd = new Date(checkOut);
    if (Number.isNaN(newStart.getTime()) || Number.isNaN(newEnd.getTime()) || newEnd <= newStart) {
      return res.status(400).json({
        message: 'Check-out date must be after Check-in date!',
      });
    }

    const requestedRooms = Math.max(1, Number(roomsCount) || 1);

    if (house.propertyType === 'hotel') {
      if (house.isAvailable === false) {
        return res.status(400).json({
          message: 'Yeh hotel room filhal Full / Unavailable mark hai.',
        });
      }

      const capacity = await checkHotelCapacity({
        house,
        checkIn: newStart,
        checkOut: newEnd,
        requestedRooms,
      });
      if (!capacity.ok) {
        return res.status(400).json({ message: capacity.message });
      }
    } else {
      const existingConflict = await Booking.findOne({
        house: houseId,
        status: { $in: ACTIVE_BOOKING_STATUSES },
        $or: [{ checkIn: { $lt: newEnd }, checkOut: { $gt: newStart } }],
      });

      if (existingConflict) {
        return res.status(400).json({
          message: 'Yeh dates pehle se booked hain! Baraye meherbani doosri dates select karein.',
        });
      }
    }

    // اگر یوزر لاگ ان ہے تو محفوظ طریقے سے JWT سے ID نکالیں
    let verifiedTenantId = null;
    try {
      const token = req.headers.authorization?.split(' ')[1];
      if (token && token !== 'null' && token !== 'undefined') {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        verifiedTenantId = decoded.id;
      }
    } catch {
      // مہمان بغیر لاگ ان کے بھی بک کر سکتا ہے
    }

    const newBooking = await Booking.create({
      house: houseId,
      tenant: verifiedTenantId,
      landlord: house.owner._id,
      bookingMode: 'direct',
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      guestsCount: Number(guestsCount) || 1,
      roomsCount: requestedRooms,
      note: note || '',
      rentType: rentType || 'daily',
      checkIn: newStart,
      checkOut: newEnd,
      durationCount: Number(durationCount) || 1,
      totalAmount: Number(totalAmount) || 0,
      platformFee: 0,
      landlordAmount: Number(totalAmount) || 0,
      paymentMethod: 'Pay at Property',
      transactionId: '',
      status: 'pending_hotel',
    });

    const checkInText = newStart.toLocaleDateString();
    const checkOutText = newEnd.toLocaleDateString();

    // 🔔 1. ہوٹل/مالک کو فوری لائیو نوٹیفیکیشن بھیجیں
    try {
      await Notification.create({
        user: house.owner._id,
        sender: verifiedTenantId,
        title: `🏨 New Booking Request: ${house.title}`,
        message: `${guestName} (${guestPhone}) booked ${requestedRooms} room(s) for ${checkInText} → ${checkOutText}. Open Dashboard to Call/Confirm!`,
        type: 'booking',
        link: '/dashboard',
        isRead: false,
      });
    } catch {
      // ignore notification error
    }

    // 📧 2. ہوٹل/مالک کو Email بھی بھیجیں (اگر EMAIL_USER سیٹ ہو)
    if (house.owner.email) {
      sendNewBookingEmail({
        toEmail: house.owner.email,
        toName: house.owner.name,
        houseTitle: house.title,
        guestName,
        guestPhone,
        checkIn: checkInText,
        checkOut: checkOutText,
        durationCount: durationCount || 1,
        rentType: rentType || 'daily',
        guestsCount: guestsCount || 1,
        roomsCount: requestedRooms,
        totalAmount: totalAmount || 0,
        note,
      }).catch(() => {});
    }

    res.status(201).json({
      message: 'Booking request sent directly to the Hotel / Owner! They will contact you shortly. 🏨✅',
      booking: newBooking,
      ownerName: house.owner.name || 'Owner',
      ownerPhone: house.owner.phone || '',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. پرانا Escrow بکنگ فنکشن (محفوظ اور اپڈیٹڈ)
export const createBooking = async (req, res) => {
  try {
    const {
      houseId,
      tenantId,
      landlordId,
      rentType,
      checkIn,
      checkOut,
      durationCount,
      roomsCount,
      totalAmount,
      platformFee,
      landlordAmount,
      paymentMethod,
      transactionId,
    } = req.body;

    const newStart = new Date(checkIn);
    const newEnd = new Date(checkOut);
    const house = await House.findById(houseId).lean();
    if (!house) return res.status(404).json({ message: 'Property nahi mili!' });

    if (house.propertyType === 'hotel') {
      const capacity = await checkHotelCapacity({
        house,
        checkIn: newStart,
        checkOut: newEnd,
        requestedRooms: Math.max(1, Number(roomsCount) || 1),
      });
      if (!capacity.ok) {
        return res.status(400).json({ message: capacity.message });
      }
    } else {
      const existingConflict = await Booking.findOne({
        house: houseId,
        status: { $in: ACTIVE_BOOKING_STATUSES },
        $or: [{ checkIn: { $lt: newEnd }, checkOut: { $gt: newStart } }],
      });

      if (existingConflict) {
        return res.status(400).json({
          message: 'Yeh dates pehle se booked hain! Baraye meherbani doosri dates select karein.',
        });
      }
    }

    const newBooking = await Booking.create({
      house: houseId,
      tenant: req.user?._id || tenantId,
      landlord: landlordId,
      bookingMode: 'escrow',
      rentType,
      checkIn: newStart,
      checkOut: newEnd,
      durationCount,
      roomsCount: Math.max(1, Number(roomsCount) || 1),
      totalAmount,
      platformFee,
      landlordAmount,
      paymentMethod,
      transactionId,
      status: 'pending_admin',
    });

    res.status(201).json({ message: 'Booking submitted successfully! 🎉', booking: newBooking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. کسی مکان یا ہوٹل کی بک شدہ / فل تاریخیں لانا
export const getBookedDates = async (req, res) => {
  try {
    const { houseId } = req.params;
    const house = await House.findById(houseId).select('propertyType totalRooms').lean();
    if (!house) return res.status(200).json([]);

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const activeBookings = await Booking.find({
      house: houseId,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      checkOut: { $gte: todayStart },
    })
      .select('checkIn checkOut roomsCount')
      .lean();

    // اگر عام گھر یا فلیٹ ہے تو سیدھی بکنگ تاریخیں بھیجیں
    if (house.propertyType !== 'hotel') {
      return res.status(200).json(activeBookings);
    }

    // اگر ہوٹل ہے تو صرف وہ تاریخیں بھیجیں جن پر تمام totalRooms فل ہو چکے ہوں
    const totalRooms = Math.max(1, Number(house.totalRooms) || 1);
    const dateRoomCounts = {};

    for (const b of activeBookings) {
      const nights = getNightDatesYMD(b.checkIn, b.checkOut);
      const rCount = Math.max(1, Number(b.roomsCount) || 1);
      for (const n of nights) {
        dateRoomCounts[n] = (dateRoomCounts[n] || 0) + rCount;
      }
    }

    const soldOutRanges = Object.entries(dateRoomCounts)
      .filter(([, count]) => count >= totalRooms)
      .map(([dateStr]) => ({
        checkIn: dateStr,
        checkOut: addDaysUTCYMD(dateStr, 1),
      }));

    res.status(200).json(soldOutRanges);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. ہوٹل / مالک کو موصول ہونے والی بکنگز
export const getLandlordBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ landlord: req.params.landlordId })
      .populate('house', 'title address city rentPrice pricePerDay propertyType images')
      .populate('tenant', 'name phone email')
      .sort({ createdAt: -1 });
    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 5. کسٹمر کی اپنی بکنگز
export const getTenantBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ tenant: req.params.tenantId })
      .populate('house', 'title address city rentPrice pricePerDay propertyType images')
      .populate('landlord', 'name phone email')
      .sort({ createdAt: -1 });
    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 6. ایڈمن کے لیے تمام بکنگز
export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('house', 'title address city rentPrice pricePerDay')
      .populate('tenant', 'name phone email')
      .populate('landlord', 'name phone email')
      .sort({ createdAt: -1 });
    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 7. ہوٹل مالک یا ایڈمن کا بکنگ Confirm / Decline کرنا
export const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id).populate(
      'house',
      'title propertyType totalRooms blockedDates'
    );
    if (!booking) return res.status(404).json({ message: 'Booking nahi mili!' });

    const requesterId = req.user?._id?.toString();
    const isAdminUser = req.user?.role === 'admin';
    const isLandlord = booking.landlord?.toString() === requesterId;
    const isTenant = booking.tenant?.toString() === requesterId;

    if (!isAdminUser && !isLandlord && !(isTenant && status === 'cancelled')) {
      return res.status(403).json({ message: 'Not authorized to update this booking!' });
    }

    // Confirm کرتے وقت چیک کریں کہ کمرے/تاریخیں واقعی خالی ہیں
    if (status === 'confirmed' && booking.house) {
      if (booking.house.propertyType === 'hotel') {
        const capacity = await checkHotelCapacity({
          house: booking.house,
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          requestedRooms: Math.max(1, Number(booking.roomsCount) || 1),
          excludeBookingId: booking._id,
        });
        if (!capacity.ok) {
          return res.status(400).json({ message: capacity.message });
        }
      } else {
        const conflict = await Booking.findOne({
          _id: { $ne: booking._id },
          house: booking.house._id,
          status: { $in: ACTIVE_BOOKING_STATUSES },
          checkIn: { $lt: booking.checkOut },
          checkOut: { $gt: booking.checkIn },
        });
        if (conflict) {
          return res.status(400).json({
            message: 'In tareekhon par pehle se ek confirmed booking mojood hai!',
          });
        }
      }
    }

    booking.status = status;
    await booking.save();

    // گاہک کو واپسی نوٹیفیکیشن بھیجیں
    if (booking.tenant && (status === 'confirmed' || status === 'declined')) {
      try {
        await Notification.create({
          user: booking.tenant,
          sender: req.user?._id || null,
          title:
            status === 'confirmed'
              ? `✅ Booking Confirmed: ${booking.house?.title || 'Room'}`
              : `❌ Booking Unavailable: ${booking.house?.title || 'Room'}`,
          message:
            status === 'confirmed'
              ? 'Great news! The Hotel/Owner confirmed your booking and will contact you shortly.'
              : 'Sorry, this room is unavailable on your selected dates. Please try another option.',
          type: 'booking',
          link: '/dashboard',
          isRead: false,
        });
      } catch {
        // ignore notification error
      }
    }

    res.status(200).json({ message: `Booking ${status} successfully!`, booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};