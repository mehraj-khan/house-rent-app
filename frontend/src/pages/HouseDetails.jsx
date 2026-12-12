/* eslint-disable */
import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  MapPin, Bed, Bath, ArrowLeft, MessageCircle,
  ShieldCheck, Sparkles, Clock, Star, Send,
  FileText, Video, X, Handshake, Target, Layers, Eye, Calendar, Phone,
  CheckCircle, ChevronLeft, ChevronRight, BedDouble, Save, Heart,
  Share2, Copy, Check, Flag
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import RentAgreementModal from '../components/RentAgreementModal.jsx';
import ChatModal from '../components/ChatModal.jsx';
import HouseCard from '../components/HouseCard.jsx';

const API_URL =
  window.location.hostname === 'localhost'
    ? 'http://localhost:5000'
    : 'https://house-rent-app-ten.vercel.app';

// 🔒 ابھی اعتماد بنانے کے لیے آن لائن پیمنٹ بند ہے (جب بعد میں آن کرنی ہو تو true کر دیں)
const ENABLE_ONLINE_PAYMENT = false;

const formatPKR = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `${(num / 10000000).toFixed(2)} Crore`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)} Lac`;
  return num.toLocaleString();
};

const toYMD = (year, monthIndex, day) => {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

const addDaysYMD = (dateStr, days) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toYMD(dt.getFullYear(), dt.getMonth(), dt.getDate());
};

const getNightDates = (startStr, endStr) => {
  if (!startStr || !endStr || endStr <= startStr) return [];
  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  const cursor = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  const nights = [];
  let safety = 0;
  while (cursor < end && safety < 365) {
    nights.push(toYMD(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
    cursor.setDate(cursor.getDate() + 1);
    safety++;
  }
  return nights;
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const HouseDetails = () => {
  const { id } = useParams();
  const [house, setHouse] = useState(null);
  const [similarHouses, setSimilarHouses] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const { currentUser, lang, savedIds, toggleSaveHouse } = useAuth();
  const isSaved = savedIds?.includes(String(id));

  const navigate = useNavigate();

  const now = new Date();
  const todayStr = toYMD(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrowStr = addDaysYMD(todayStr, 1);

  const [calMonth, setCalMonth] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [pickStep, setPickStep] = useState('start');

  // Owner Availability Edit States
  const [ownerAvailable, setOwnerAvailable] = useState(true);
  const [ownerBlockedDates, setOwnerBlockedDates] = useState([]);
  const [savingAvailability, setSavingAvailability] = useState(false);

  const [bookedDates, setBookedDates] = useState([]);
  const [selectedDuration, setSelectedDuration] = useState('monthly');
  const [checkIn, setCheckIn] = useState(todayStr);
  const [checkOut, setCheckOut] = useState(tomorrowStr);
  const [durationCount, setDurationCount] = useState(1);
  const [dateError, setDateError] = useState('');

  const [reviews, setReviews] = useState([]);
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [showTokenModal, setShowTokenModal] = useState(false);
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);

  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offeredRent, setOfferedRent] = useState('');
  const [offerNote, setOfferNote] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  const [matchingTenants, setMatchingTenants] = useState([]);

  const [paymentMethod, setPaymentMethod] = useState('JazzCash');
  const [transactionId, setTransactionId] = useState('');
  const [submittingToken, setSubmittingToken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const [showReportModal, setShowReportModal] = useState(false);
const [reportReason, setReportReason] = useState('already_sold_rented');
const [reportDetails, setReportDetails] = useState('');
const [reportPhone, setReportPhone] = useState('');
const [submittingReport, setSubmittingReport] = useState(false);

const handleReportSubmit = async (e) => {
  e.preventDefault();
  setSubmittingReport(true);
  try {
    const res = await axios.post(`${API_URL}/api/houses/${id}/report`, {
      reason: reportReason,
      details: reportDetails,
      reporterName: currentUser?.name || 'Guest User',
      reporterPhone: reportPhone || currentUser?.phone || '',
    });
    alert(res.data?.message || 'Report submitted to Admin! 🚩');
    setShowReportModal(false);
    setReportDetails('');
  } catch (err) {
    alert('Error: ' + (err.response?.data?.message || err.message));
  } finally {
    setSubmittingReport(false);
  }
};

  // 🏨 Direct Hotel / Property Booking Modal States
  const [showDirectBookModal, setShowDirectBookModal] = useState(false);
  const [bookName, setBookName] = useState('');
  const [bookPhone, setBookPhone] = useState('');
  const [bookRooms, setBookRooms] = useState(1);
  const [bookGuests, setBookGuests] = useState(2);
  const [bookNote, setBookNote] = useState('');
  const [submittingDirectBook, setSubmittingDirectBook] = useState(false);
  const [bookingSuccessInfo, setBookingSuccessInfo] = useState(null);

  // 📅 Free Visit Request States
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [visitName, setVisitName] = useState('');
  const [visitPhone, setVisitPhone] = useState('');
  const [visitDate, setVisitDate] = useState(tomorrowStr);
  const [visitTime, setVisitTime] = useState('Morning (10 AM - 1 PM)');
  const [visitNote, setVisitNote] = useState('');
  const [submittingVisit, setSubmittingVisit] = useState(false);

  const adminPaymentDetails = {
    JazzCash: { number: '03001234567', title: 'Muhammad Mehraj' },
    EasyPaisa: { number: '03119876543', title: 'Muhammad Mehraj' },
  };

  const fetchHouseAndReviews = async () => {
    try {
      const [houseRes, bookedRes, reviewsRes, similarRes] = await Promise.all([
        axios.get(`${API_URL}/api/houses/${id}`),
        axios.get(`${API_URL}/api/bookings/booked-dates/${id}`).catch(() => ({ data: [] })),
        axios.get(`${API_URL}/api/reviews/${id}`).catch(() => ({ data: [] })),
        axios.get(`${API_URL}/api/houses/${id}/similar`).catch(() => ({ data: [] })),
      ]);
      const data = houseRes.data;
      setHouse(data);
      setActiveImage(data.images?.[0] || '');
      setOwnerAvailable(data.isAvailable !== false);
      setOwnerBlockedDates(Array.isArray(data.blockedDates) ? data.blockedDates : []);

      if (data.propertyType === 'hotel') {
        setSelectedDuration('daily');
      } else if (data.availableFor?.length > 0) {
        setSelectedDuration(data.availableFor[0]);
      }
      setBookedDates(bookedRes.data || []);
      setReviews(reviewsRes.data || []);
      setSimilarHouses(similarRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHouseAndReviews();
    window.scrollTo(0, 0);
  }, [id]);

  const isSale = house?.purpose === 'sale';
  const isHotel = !isSale && house?.propertyType === 'hotel';
  const isShop = house?.propertyType === 'shop';
  const dealStatus = house?.dealStatus || 'active';
const isDealInactive = dealStatus !== 'active';
  const isFeatured = Boolean(
    house?.isFeaturedActive ||
      (house?.isFeatured &&
        house?.featuredUntil &&
        new Date(house.featuredUntil).getTime() > Date.now())
  );
  const currentUserId = currentUser?.id || currentUser?._id;
  const houseOwnerId = house?.owner?._id || house?.owner;
  const isActualOwner = Boolean(
    currentUserId && houseOwnerId && String(currentUserId) === String(houseOwnerId)
  );

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      alert(window.location.href);
    }
  };

  const handleWhatsAppShare = () => {
    if (!house) return;
    const priceLine = isSale
      ? `💰 Price: PKR ${formatPKR(house.salePrice)}`
      : isHotel
      ? `💰 Rate: PKR ${(house.pricePerDay || 0).toLocaleString()} / night (0% Fee)`
      : `💰 Rent: PKR ${(house.rentPrice || 0).toLocaleString()} / month`;

    const icon = isHotel ? '🏨' : isShop ? '🏪' : isSale ? '🏷️' : '🏠';
    const shareMessage = `${icon} *${house.title}*\n📍 ${house.address}, ${house.city}\n${priceLine}\n\n🔗 View photos & details:\n${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(shareMessage)}`, '_blank', 'noopener,noreferrer');
  };

  const effectiveBlockedSet = useMemo(() => {
    const sourceDates = isActualOwner
      ? ownerBlockedDates
      : Array.isArray(house?.blockedDates)
      ? house.blockedDates
      : [];
    const set = new Set(sourceDates);

    if (Array.isArray(bookedDates)) {
      bookedDates.forEach((b) => {
        if (b?.checkIn && b?.checkOut) {
          const s = new Date(b.checkIn);
          const e = new Date(b.checkOut);
          const sStr = toYMD(s.getFullYear(), s.getMonth(), s.getDate());
          const eStr = toYMD(e.getFullYear(), e.getMonth(), e.getDate());
          getNightDates(sStr, eStr).forEach((d) => set.add(d));
        }
      });
    }
    return set;
  }, [isActualOwner, ownerBlockedDates, house?.blockedDates, bookedDates]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(calMonth.year, calMonth.month, 1).getDay();
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, dateStr: toYMD(calMonth.year, calMonth.month, day) });
    }
    return cells;
  }, [calMonth]);

  const selectedNightsSet = useMemo(() => {
    return new Set(getNightDates(checkIn, checkOut));
  }, [checkIn, checkOut]);

  useEffect(() => {
    if (isActualOwner && id) {
      axios
        .get(`${API_URL}/api/matches/for-house/${id}`)
        .then((res) => setMatchingTenants(res.data || []))
        .catch(() => {});
    }
  }, [isActualOwner, id]);

  useEffect(() => {
    if (isSale) {
      setDateError('');
      return;
    }
    setDateError('');
    if (checkIn && checkOut) {
      const [sy, sm, sd] = checkIn.split('-').map(Number);
      const [ey, em, ed] = checkOut.split('-').map(Number);
      const start = new Date(sy, sm - 1, sd);
      const end = new Date(ey, em - 1, ed);

      if (end <= start) {
        setDurationCount(1);
        if (isHotel || selectedDuration === 'daily') {
          setDateError(
            lang === 'en'
              ? 'Check-out date must be at least 1 day after Check-in!'
              : 'چیک آؤٹ کی تاریخ چیک ان کے کم از کم ایک دن بعد ہونی چاہیے!'
          );
          return;
        }
      }

      const diffTime = Math.max(0, end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

      if (selectedDuration === 'daily') setDurationCount(diffDays);
      else if (selectedDuration === 'monthly') setDurationCount(Math.ceil(diffDays / 30) || 1);
      else if (selectedDuration === 'yearly') setDurationCount(Math.ceil(diffDays / 365) || 1);

      if (house?.availableFrom && start < new Date(house.availableFrom)) {
        setDateError(`Available starting from ${new Date(house.availableFrom).toLocaleDateString()}!`);
        return;
      }
      if (house?.availableTo && end > new Date(house.availableTo)) {
        setDateError(`Available only until ${new Date(house.availableTo).toLocaleDateString()}!`);
        return;
      }

      if (isHotel) {
        if (house?.isAvailable === false) {
          setDateError(
            lang === 'en'
              ? 'This room category is currently marked Full / Occupied by the hotel.'
              : 'ہوٹل نے ابھی اس کمرے کو بُک / فل قرار دیا ہوا ہے۔'
          );
          return;
        }

        const requestedNights = getNightDates(checkIn, checkOut);
        const blockedHit = requestedNights.find((d) => effectiveBlockedSet.has(d));
        if (blockedHit) {
          setDateError(
            lang === 'en'
              ? `Date ${blockedHit} is blocked / unavailable. Please choose green dates from the calendar.`
              : `تاریخ ${blockedHit} دستیاب نہیں ہے! براہِ کرم کیلنڈر سے ہری تاریخیں منتخب کریں۔`
          );
          return;
        }
      }

      const hasConflict = bookedDates.some((b) => {
        const bStart = new Date(b.checkIn);
        const bEnd = new Date(b.checkOut);
        return start < bEnd && end > bStart;
      });

      if (hasConflict) {
        setDateError('These dates are already booked! Please pick other dates.');
      }
    }
  }, [checkIn, checkOut, selectedDuration, bookedDates, house, isSale, isHotel, effectiveBlockedSet, lang]);

  const handleCheckInChange = (val) => {
    setCheckIn(val);
    if (!checkOut || val >= checkOut) {
      setCheckOut(addDaysYMD(val, 1));
    }
  };

  const handleCalendarDayClick = (dateStr) => {
    if (dateStr < todayStr) return;

    if (isActualOwner && isHotel) {
      setOwnerBlockedDates((prev) =>
        prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr].sort()
      );
      return;
    }

    if (effectiveBlockedSet.has(dateStr)) return;

    if (pickStep === 'start' || dateStr <= checkIn) {
      setCheckIn(dateStr);
      setCheckOut(addDaysYMD(dateStr, 1));
      setPickStep('end');
    } else {
      setCheckOut(dateStr);
      setPickStep('start');
    }
  };

  const handleSaveOwnerAvailability = async () => {
    setSavingAvailability(true);
    try {
      const res = await axios.put(`${API_URL}/api/houses/${id}/availability`, {
        isAvailable: ownerAvailable,
        blockedDates: ownerBlockedDates,
      });
      setHouse((prev) => ({
        ...prev,
        isAvailable: res.data.house.isAvailable,
        blockedDates: res.data.house.blockedDates,
      }));
      alert(res.data?.message || 'Hotel Availability Calendar updated! ✅');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingAvailability(false);
    }
  };

  const calculateBill = () => {
    if (isSale) {
      const salePrice = Number(house?.salePrice) || 0;
      const bayanaToken = Math.min(Math.max(Math.round(salePrice * 0.01), 25000), 100000);
      const platformFee = Math.round(bayanaToken * 0.05) || 1000;
      return {
        totalRent: bayanaToken,
        platformFee,
        totalAmount: bayanaToken + platformFee,
        landlordAmount: bayanaToken,
      };
    }

    let baseRate = 0;
    if (selectedDuration === 'daily') baseRate = house?.pricePerDay || 2000;
    if (selectedDuration === 'monthly') baseRate = house?.rentPrice || 35000;
    if (selectedDuration === 'yearly') baseRate = house?.pricePerYear || ((house?.rentPrice || 0) * 12) || 400000;

    const totalRent = baseRate * durationCount * (isHotel ? Number(bookRooms) || 1 : 1);
    const platformFee = Math.round(totalRent * 0.1) || 500;
    const totalAmount = totalRent + platformFee;
    const landlordAmount = totalRent;

    return { totalRent, platformFee, totalAmount, landlordAmount };
  };

  const bill = calculateBill();

  const handleDirectBookingSubmit = async (e) => {
    e.preventDefault();
    if (dateError) {
      alert(dateError);
      return;
    }
    setSubmittingDirectBook(true);
    try {
      const res = await axios.post(`${API_URL}/api/bookings/direct`, {
        houseId: id,
        guestName: bookName,
        guestPhone: bookPhone,
        rentType: isHotel ? 'daily' : selectedDuration,
        checkIn,
        checkOut,
        durationCount,
        roomsCount: isHotel ? Number(bookRooms) || 1 : 1,
        guestsCount: Number(bookGuests) || 1,
        totalAmount: bill.totalRent,
        note: bookNote,
      });

      setBookingSuccessInfo({
        ownerName: res.data?.ownerName || house?.owner?.name || 'Hotel / Owner',
        ownerPhone: res.data?.ownerPhone || house?.owner?.phone || '',
      });
      setBookNote('');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingDirectBook(false);
    }
  };

  const handleVisitSubmit = async (e) => {
    e.preventDefault();
    setSubmittingVisit(true);
    try {
      const res = await axios.post(`${API_URL}/api/houses/${id}/request-visit`, {
        name: visitName,
        phone: visitPhone,
        visitDate,
        visitTime,
        note: visitNote,
      });
      alert(res.data?.message || 'Visit request sent! The owner will call you shortly. 📅✅');
      setShowVisitModal(false);
      setVisitNote('');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingVisit(false);
    }
  };

  const handleCopyNumber = () => {
    navigator.clipboard.writeText(adminPaymentDetails[paymentMethod].number);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenBookingModal = () => {
    if (!isSale && dateError) {
      alert(dateError);
      return;
    }
    setShowTokenModal(true);
  };

  const handleOfferSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert('Please log in first to make an offer!');
      navigate('/login');
      return;
    }
    if (!isSale && dateError) {
      alert(dateError);
      return;
    }

    setSubmittingOffer(true);
    try {
      await axios.post(`${API_URL}/api/offers/create`, {
        houseId: id,
        tenantId: currentUserId,
        landlordId: houseOwnerId,
        rentType: isSale ? 'sale' : selectedDuration,
        checkIn: new Date(checkIn),
        checkOut: new Date(checkOut),
        durationCount: isSale ? 1 : durationCount,
        originalRent: isSale ? (house.salePrice || 0) : bill.totalRent,
        offeredRent: Number(offeredRent),
        note: offerNote,
      });

      alert(
        isSale
          ? 'Purchase Offer sent to Seller! Track responses in the Offers page 🤝🎉'
          : 'Offer sent to Host! Track responses in the Offers page 🤝🎉'
      );
      setShowOfferModal(false);
      setOfferedRent('');
      setOfferNote('');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert('Please log in first!');
      navigate('/login');
      return;
    }

    setSubmittingToken(true);
    try {
      await axios.post(`${API_URL}/api/bookings/create`, {
        houseId: id,
        tenantId: currentUserId,
        landlordId: houseOwnerId,
        rentType: isSale ? 'sale' : selectedDuration,
        checkIn: new Date(checkIn),
        checkOut: new Date(checkOut),
        durationCount: isSale ? 1 : durationCount,
        totalAmount: bill.totalAmount,
        platformFee: bill.platformFee,
        landlordAmount: bill.landlordAmount,
        paymentMethod,
        transactionId,
      });

      alert(
        isSale
          ? 'Bayana / Token submitted to Escrow! Property hold request sent 🎉'
          : 'Reservation submitted to Escrow! Dates are locked 🎉'
      );
      setShowTokenModal(false);
      setTransactionId('');
      window.location.reload();
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingToken(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert('Please log in to submit a review!');
      navigate('/login');
      return;
    }

    setSubmittingReview(true);
    try {
      await axios.post(`${API_URL}/api/reviews/add`, {
        houseId: id,
        userId: currentUserId,
        rating: userRating,
        comment: userComment,
      });

      alert('Review posted successfully! ⭐🎉');
      setUserComment('');
      fetchHouseAndReviews();
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingReview(false);
    }
  };

  const formatWhatsAppNumber = (phone) => {
    if (!phone) return '';
    let cleaned = phone.replace(/[^0-9]/g, '');
    if (cleaned.startsWith('0')) cleaned = '92' + cleaned.substring(1);
    return cleaned;
  };

  if (!house) {
    return (
      <div className="container" style={{ textAlign: 'center', marginTop: '60px' }}>
        Loading property details...
      </div>
    );
  }

  const whatsappText = isSale
    ? `Assalam-o-Alaikum! I saw your ${isShop ? 'shop' : 'property'} "${house.title}" (${house.areaSize || ''} ${house.areaUnit || ''}) for PKR ${formatPKR(house.salePrice)} on HouseRent PK. Is it still available?`
    : isHotel
    ? `Assalam-o-Alaikum! I want to book a room at "${house.title}" from ${checkIn} to ${checkOut}. Is it available?`
    : `Assalam-o-Alaikum! I saw your ${isShop ? 'shop' : 'property'} "${house.title}" on HouseRent PK. Is it available to visit?`;

  const whatsappUrl = `https://wa.me/${formatWhatsAppNumber(house.owner?.phone)}?text=${encodeURIComponent(whatsappText)}`;

  const availableDurationOptions = isHotel
    ? ['daily']
    : house.availableFor?.length > 0
    ? house.availableFor
    : ['daily', 'monthly', 'yearly'];

  return (
    <div className="container" style={{ maxWidth: '1080px', marginTop: '26px', paddingBottom: '75px' }}>
      <style>{`
        .hd-layout {
          display: flex;
          gap: 26px;
          flex-wrap: wrap;
          align-items: flex-start;
        }
        .hd-left {
          flex: 1 1 560px;
          min-width: 0;
          width: 100%;
        }
        .hd-right {
          flex: 1 1 340px;
          min-width: 0;
          width: 100%;
          position: sticky;
          top: 80px;
        }
        .hd-main-img {
          width: 100%;
          height: clamp(220px, 48vw, 380px);
          object-fit: cover;
          border-radius: 10px;
          margin-bottom: 12px;
        }
        .hd-cal-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 5px;
        }
        .hd-cal-cell {
          height: 36px;
          border-radius: 8px;
          font-size: 12.5px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        @media (max-width: 860px) {
          .hd-right {
            position: static;
          }
        }
      `}</style>

      {/* Top Back + Share + Copy + Save Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '15px' }}>
        <Link
          to={isSale ? '/buy' : isHotel ? '/hotels' : '/'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: isHotel ? '#7c3aed' : isSale ? '#047857' : '#2563eb',
            textDecoration: 'none',
            fontWeight: 'bold',
          }}
        >
          <ArrowLeft size={18} />
          {isSale ? 'Back to Buy Listings' : isHotel ? 'Back to Hotels' : 'Back to Rent Listings'}
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 13px',
              borderRadius: '999px',
              border: '1.5px solid #86efac',
              background: '#f0fdf4',
              color: '#15803d',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            <Share2 size={15} />
            {lang === 'en' ? 'Share' : 'شیئر کریں'}
          </button>

          <button
            type="button"
            onClick={handleCopyShareLink}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 13px',
              borderRadius: '999px',
              border: linkCopied ? '1.5px solid #2563eb' : '1.5px solid #cbd5e1',
              background: linkCopied ? '#eff6ff' : '#ffffff',
              color: linkCopied ? '#1d4ed8' : '#334155',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            {linkCopied ? <Check size={15} /> : <Copy size={15} />}
            {linkCopied ? (lang === 'en' ? 'Copied!' : 'کاپی ہو گیا!') : (lang === 'en' ? 'Copy Link' : 'لنک کاپی')}
          </button>

          <button
            type="button"
            onClick={() => toggleSaveHouse(id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '999px',
              border: isSaved ? '1.5px solid #ef4444' : '1.5px solid #cbd5e1',
              background: isSaved ? '#fef2f2' : '#ffffff',
              color: isSaved ? '#dc2626' : '#334155',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            <Heart size={16} fill={isSaved ? '#ef4444' : 'none'} color={isSaved ? '#ef4444' : '#475569'} />
            {isSaved ? (lang === 'en' ? 'Saved' : 'محفوظ شدہ') : (lang === 'en' ? 'Save' : 'محفوظ کریں')}
          </button>
        </div>
      </div>

      {/* Auto-Match Radar */}
      {isActualOwner && matchingTenants.length > 0 && (
        <div style={{ background: 'linear-gradient(135deg, #0f172a, #1e3a8a)', color: '#fff', padding: '18px 20px', borderRadius: '14px', marginBottom: '22px', boxShadow: '0 8px 25px rgba(30,58,138,0.2)' }}>
          <h3 style={{ margin: '0 0 10px', fontSize: '17px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Target size={20} color="#4ade80" />
            Smart Auto-Match Radar: {matchingTenants.length} People Looking in {house.city}!
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
            {matchingTenants.slice(0, 4).map((t) => {
              const tWa = `https://wa.me/${formatWhatsAppNumber(t.phone)}?text=${encodeURIComponent(
                `Assalam-o-Alaikum ${t.user?.name || ''}! I saw your requirement "${t.title}". My property "${house.title}" in ${house.city} matches your budget!`
              )}`;
              return (
                <div key={t._id} style={{ background: 'rgba(255,255,255,0.1)', padding: '12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.15)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <b style={{ fontSize: '13px' }}>{t.user?.name || 'Client'}</b>
                    <span style={{ background: '#22c55e', color: '#fff', fontSize: '10px', fontWeight: 'bold', padding: '2px 7px', borderRadius: '999px' }}>
                      {t.matchPercent}% Match
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#cbd5e1', marginBottom: '8px' }}>
                    {t.area} • Budget: PKR {t.maxBudget?.toLocaleString()}
                  </div>
                  <a href={tWa} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#22c55e', color: '#fff', padding: '5px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', textDecoration: 'none' }}>
                    <MessageCircle size={12} /> Send My Property
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isDealInactive && (
     <div
       style={{
         background: '#fef2f2',
         border: '1.5px solid #fca5a5',
         color: '#991b1b',
         padding: '14px 18px',
         borderRadius: '12px',
         marginBottom: '18px',
         display: 'flex',
         justifyContent: 'space-between',
         alignItems: 'center',
         flexWrap: 'wrap',
         gap: '10px',
         fontWeight: '700',
         fontSize: '14px',
       }}
     >
       <span>
         {dealStatus === 'rented'
           ? '✅ This property has been Rented Out! (یہ پراپرٹی کرایہ پر جا چکی ہے)'
           : dealStatus === 'sold'
           ? '🏷️ This property has been Sold! (یہ پراپرٹی فروخت ہو چکی ہے)'
           : '⏸️ This listing is currently Paused by the owner.'}
       </span>
       {isActualOwner && (
         <button
           type="button"
           onClick={async () => {
             try {
               await axios.put(`${API_URL}/api/houses/${id}/deal-status`, { dealStatus: 'active' });
               setHouse((prev) => ({ ...prev, dealStatus: 'active' }));
             } catch {}
           }}
           style={{
             background: '#16a34a',
             color: '#fff',
             border: 'none',
             padding: '7px 14px',
             borderRadius: '8px',
             fontWeight: 'bold',
             fontSize: '12.5px',
             cursor: 'pointer',
           }}
         >
           ▶️ Re-Activate Listing
         </button>
       )}
     </div>
   )}

      <div className="hd-layout">
        {/* بایاں حصہ */}
        <div className="hd-left">
          <div className="house-card" style={{ padding: '20px', marginBottom: '20px' }}>
            <img
              src={activeImage || 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600'}
              alt={house.title}
              className="hd-main-img"
            />

            {house.images && house.images.length > 1 && (
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '15px' }}>
                {house.images.map((img, index) => (
                  <img
                    key={index}
                    src={img}
                    alt={`Thumb ${index}`}
                    onClick={() => setActiveImage(img)}
                    style={{
                      width: '80px',
                      height: '60px',
                      objectFit: 'cover',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      flexShrink: 0,
                      border: activeImage === img ? '2.5px solid #2563eb' : '1px solid #cbd5e1',
                    }}
                  />
                ))}
              </div>
            )}

            {house.videoUrl && (
              <div style={{ margin: '10px 0 15px' }}>
                <button
                  type="button"
                  onClick={() => setShowVideoModal(true)}
                  style={{
                    width: '100%', padding: '12px',
                    background: 'linear-gradient(135deg, #dc2626, #b91c1c)',
                    color: 'white', border: 'none', borderRadius: '8px',
                    fontSize: '15px', fontWeight: 'bold', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                    boxShadow: '0 4px 12px rgba(220, 38, 38, 0.3)',
                  }}
                >
                  <Video size={18} /> Watch Video Walkthrough Tour (ویڈیو ٹور دیکھیں)
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
              {isFeatured && (
                <span style={{ fontSize: '11px', fontWeight: '800', padding: '4px 10px', borderRadius: '999px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#fff' }}>
                  ⚡ FEATURED
                </span>
              )}
              {house.owner?.isVerified && (
                <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '4px 10px', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                  ✅ Verified {isHotel ? 'Hotel' : 'Owner'}
                </span>
              )}
              <span
                style={{
                  fontSize: '11px', fontWeight: 'bold', padding: '4px 10px', borderRadius: '999px',
                  background: isHotel ? '#f5f3ff' : isShop ? '#fef3c7' : isSale ? '#ecfdf5' : '#eff6ff',
                  color: isHotel ? '#6d28d9' : isShop ? '#b45309' : isSale ? '#047857' : '#1d4ed8',
                  border: isHotel ? '1px solid #ddd6fe' : isShop ? '1px solid #fcd34d' : isSale ? '1px solid #a7f3d0' : '1px solid #bfdbfe',
                }}
              >
                {isHotel
                  ? '🏨 HOTEL / STAY'
                  : isShop && isSale
                  ? '🏪 SHOP FOR SALE'
                  : isShop
                  ? '🏪 SHOP FOR RENT'
                  : isSale
                  ? '🏷️ FOR SALE'
                  : '🏢 FOR RENT'}
              </span>
              {isHotel && (
                <span
                  style={{
                    fontSize: '11px', fontWeight: 'bold', padding: '4px 10px', borderRadius: '999px',
                    background: house.isAvailable !== false ? '#dcfce7' : '#fee2e2',
                    color: house.isAvailable !== false ? '#15803d' : '#b91c1c',
                  }}
                >
                  {house.isAvailable !== false ? '🟢 Available Now' : '🔴 Currently Full'}
                </span>
              )}
              {house.propertyType && !isHotel && !isShop && (
                <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '4px 10px', borderRadius: '999px', background: '#f1f5f9', color: '#334155', textTransform: 'capitalize' }}>
                  {house.propertyType}
                </span>
              )}
              {isSale && house.possessionStatus && (
                <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '4px 10px', borderRadius: '999px', background: '#fef3c7', color: '#b45309' }}>
                  {house.possessionStatus === 'ready' ? '✅ Ready for Possession' : house.possessionStatus === 'file' ? (isShop ? '📄 Allotment' : '📄 Plot File') : '🏗️ Under Construction'}
                </span>
              )}
              <span style={{ fontSize: '12px', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: 'auto' }}>
                <Eye size={14} /> {house.views || 1} views
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h1 style={{ fontSize: '24px', margin: 0 }}>{house.title}</h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: '#fefce8', border: '1px solid #fef08a', padding: '6px 12px', borderRadius: '20px', color: '#854d0e', fontWeight: 'bold' }}>
                <Star size={16} fill="#eab308" color="#eab308" />
                <span>{house.averageRating > 0 ? `${house.averageRating} (${house.totalReviews} Reviews)` : 'No Reviews Yet (New)'}</span>
              </div>
            </div>

            <p style={{ color: '#64748b', fontSize: '15px', margin: '8px 0 15px' }}>
              <MapPin size={16} style={{ verticalAlign: 'middle', marginInlineEnd: '4px' }} />
              {house.address}, {house.city}
            </p>

            {!isSale && !isHotel && (house.availableFrom || house.availableTo) && (
              <div style={{ background: '#eff6ff', padding: '12px 16px', borderRadius: '8px', border: '1px solid #bfdbfe', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock color="#2563eb" size={18} />
                <span style={{ fontSize: '13px', color: '#1e40af' }}>
                  <b>Availability Window:</b> Available {house.availableFrom ? `from ${new Date(house.availableFrom).toLocaleDateString()}` : 'anytime'} {house.availableTo ? `until ${new Date(house.availableTo).toLocaleDateString()}` : 'onwards'}.
                </span>
              </div>
            )}

            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', padding: '12px 0', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', marginBottom: '15px' }}>
              {house.areaSize && (
                <span><Layers size={18} /> <b>{house.areaSize}</b> {house.areaUnit || 'Marla'}</span>
              )}
              {isHotel && (
                <span><BedDouble size={18} /> <b>{house.totalRooms || 1}</b> Total Room(s)</span>
              )}
              {house.bedrooms > 0 && (
                <span><Bed size={18} /> <b>{house.bedrooms}</b> {isHotel ? 'Bed(s)' : 'Bedrooms'}</span>
              )}
              {house.bathrooms > 0 && (
                <span><Bath size={18} /> <b>{house.bathrooms}</b> Bathrooms</span>
              )}
            </div>

            {/* 🏨 LIVE HOTEL AVAILABILITY & BOOKING CALENDAR */}
            {isHotel && (
              <div style={{ background: '#ffffff', border: '1.5px solid #ddd6fe', borderRadius: '14px', padding: '16px', marginBottom: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '15.5px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={17} color="#7c3aed" />
                      {lang === 'en' ? 'Live Room Availability Calendar' : 'کمرے کی لائیو دستیابی کا کیلنڈر'}
                    </h4>
                    <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748b' }}>
                      {isActualOwner
                        ? (lang === 'en'
                            ? 'Owner Mode: Tap dates to Block / Unblock, then Save.'
                            : 'مالک موڈ: تاریخوں کو بند/کھولنے کے لیے کلک کر کے Save کریں۔')
                        : (lang === 'en'
                            ? 'Tap green dates to select Check-in & Check-out.'
                            : 'بکنگ کے لیے ہری (Available) تاریخوں پر کلک کریں۔')}
                    </p>
                  </div>

                  {isActualOwner && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setOwnerAvailable((v) => !v)}
                        style={{
                          padding: '6px 11px',
                          borderRadius: '8px',
                          border: ownerAvailable ? '1.5px solid #16a34a' : '1.5px solid #dc2626',
                          background: ownerAvailable ? '#dcfce7' : '#fee2e2',
                          color: ownerAvailable ? '#15803d' : '#b91c1c',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        {ownerAvailable ? '🟢 Room Open' : '🔴 Marked Full'}
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveOwnerAvailability}
                        disabled={savingAvailability}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: 'none',
                          background: '#7c3aed',
                          color: '#fff',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <Save size={13} /> {savingAvailability ? 'Saving...' : 'Save Calendar'}
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '7px 10px', borderRadius: '10px', marginBottom: '8px', border: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={() =>
                      setCalMonth((prev) =>
                        prev.month === 0
                          ? { year: prev.year - 1, month: 11 }
                          : { year: prev.year, month: prev.month - 1 }
                      )
                    }
                    style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>
                    {MONTH_NAMES[calMonth.month]} {calMonth.year}
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      setCalMonth((prev) =>
                        prev.month === 11
                          ? { year: prev.year + 1, month: 0 }
                          : { year: prev.year, month: prev.month + 1 }
                      )
                    }
                    style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                <div className="hd-cal-grid" style={{ marginBottom: '5px' }}>
                  {WEEK_DAYS.map((wd) => (
                    <div key={wd} style={{ textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#64748b' }}>
                      {wd}
                    </div>
                  ))}
                </div>

                <div className="hd-cal-grid">
                  {calendarCells.map((cell, idx) => {
                    if (!cell) return <div key={`empty-${idx}`} />;
                    const isPast = cell.dateStr < todayStr;
                    const isBlocked = effectiveBlockedSet.has(cell.dateStr);
                    const isSelected =
                      !isActualOwner &&
                      (selectedNightsSet.has(cell.dateStr) || cell.dateStr === checkIn);

                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        disabled={isPast || (!isActualOwner && isBlocked)}
                        onClick={() => handleCalendarDayClick(cell.dateStr)}
                        className="hd-cal-cell"
                        title={isPast ? 'Past' : isBlocked ? 'Occupied / Blocked' : 'Available'}
                        style={{
                          cursor: isPast || (!isActualOwner && isBlocked) ? 'not-allowed' : 'pointer',
                          border: isSelected ? '2px solid #7c3aed' : isBlocked ? '1px solid #fca5a5' : '1px solid #bbf7d0',
                          background: isPast ? '#f1f5f9' : isSelected ? '#7c3aed' : isBlocked ? '#fee2e2' : '#f0fdf4',
                          color: isPast ? '#94a3b8' : isSelected ? '#ffffff' : isBlocked ? '#b91c1c' : '#15803d',
                          textDecoration: isBlocked ? 'line-through' : 'none',
                        }}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '10px', fontSize: '11.5px', fontWeight: '600', color: '#475569' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '11px', height: '11px', borderRadius: '3px', background: '#f0fdf4', border: '1px solid #86efac', display: 'inline-block' }} />
                    Available (خالی)
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '11px', height: '11px', borderRadius: '3px', background: '#fee2e2', border: '1px solid #ef4444', display: 'inline-block' }} />
                    Booked / Blocked (بند)
                  </span>
                  {!isActualOwner && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ width: '11px', height: '11px', borderRadius: '3px', background: '#7c3aed', display: 'inline-block' }} />
                      Selected Stay
                    </span>
                  )}
                </div>
              </div>
            )}

            {house.nearLandmark && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: '10px 14px', borderRadius: '8px', marginBottom: '15px', fontSize: '13px', fontWeight: '600' }}>
                📍 Nearby Landmark: {house.nearLandmark}
              </div>
            )}

            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '18px' }}>
              <h4 style={{ margin: '0 0 10px', fontSize: '15px', color: '#0f172a' }}>
                🔍 {lang === 'en' ? 'Facilities & Amenities' : 'سہولیات کی تفصیلات'}
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
                {[
                  { key: 'separateMeter', label: isHotel ? '❄️ AC / Heating' : isShop ? '⚡ Commercial Meter' : '⚡ Separate Bijli Meter' },
                  { key: 'solarOrUps', label: '☀️ Solar / UPS / Generator' },
                  { key: 'suiGas', label: isHotel ? '🔥 Hot Water / Gas' : '🔥 Sui Gas' },
                  { key: 'water24x7', label: '💧 24/7 Water Supply' },
                  { key: 'wifi', label: '📶 Fiber WiFi' },
                  { key: 'parking', label: isShop ? '🚗 Customer Parking' : '🚗 Free Parking' },
                ].map((item) => {
                  const hasIt = Boolean(house.utilities?.[item.key]);
                  return (
                    <div
                      key={item.key}
                      style={{
                        padding: '8px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: '600',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        background: hasIt ? '#ecfdf5' : '#f1f5f9',
                        color: hasIt ? '#065f46' : '#64748b',
                        border: hasIt ? '1px solid #a7f3d0' : '1px solid #e2e8f0',
                      }}
                    >
                      <span>{item.label}</span>
                      <span>{hasIt ? '✅ Yes' : '— No'}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {!isSale && !isHotel && !isShop && house.marketStats && house.marketStats.sampleCount > 0 && (
              <div
                style={{
                  padding: '16px', borderRadius: '12px', marginBottom: '18px',
                  border: house.marketStats.verdict === 'great_deal' ? '1.5px solid #22c55e' : house.marketStats.verdict === 'above_average' ? '1.5px solid #f59e0b' : '1.5px solid #3b82f6',
                  background: house.marketStats.verdict === 'great_deal' ? '#f0fdf4' : house.marketStats.verdict === 'above_average' ? '#fffbeb' : '#eff6ff',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                  <b style={{ fontSize: '14px', color: '#0f172a' }}>📊 Live Fair Rent Meter ({house.city})</b>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', padding: '3px 10px', borderRadius: '999px', background: '#ffffff', color: house.marketStats.verdict === 'great_deal' ? '#15803d' : house.marketStats.verdict === 'above_average' ? '#b45309' : '#1d4ed8' }}>
                    {house.marketStats.verdict === 'great_deal'
                      ? `💚 Great Deal (${Math.abs(house.marketStats.percentDiff)}% Cheaper)`
                      : house.marketStats.verdict === 'above_average'
                      ? `⚠️ ${house.marketStats.percentDiff}% Above Avg`
                      : '⚖️ Fair Market Price'}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: '#334155' }}>
                  This property: <b>PKR {(house.rentPrice || 0).toLocaleString()}/mo</b> vs {house.city} Average:{' '}
                  <b>PKR {house.marketStats.avgRent?.toLocaleString()}/mo</b> (compared with {house.marketStats.sampleCount} similar listings).
                </p>
              </div>
            )}

            <h3>About this {isHotel ? 'hotel / room' : isShop ? 'shop' : 'property'}</h3>
            <p style={{ lineHeight: '1.6', color: '#334155', margin: '8px 0 20px', whiteSpace: 'pre-line' }}>{house.description}</p>

            {/* Contact, Live Chat & Agreement */}
            <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '25px' }}>
              <p style={{ fontSize: '14px', marginBottom: '6px' }}>
                {isHotel ? 'Hotel / Manager:' : isSale ? 'Owner / Seller:' : 'Host / Owner:'} <b>{house.owner?.name || 'Property Owner'}</b> ({house.owner?.phone || 'N/A'})
                {house.owner?.isVerified && (
                  <span style={{ marginLeft: '6px', fontSize: '11px', fontWeight: 'bold', background: '#dbeafe', color: '#1d4ed8', padding: '2px 7px', borderRadius: '999px' }}>
                    ✅ Verified
                  </span>
                )}
              </p>

              {house.owner?.phone && (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-whatsapp" style={{ marginTop: '8px' }}>
                  <MessageCircle size={18} /> {isHotel ? 'WhatsApp Hotel Directly' : isSale ? 'Message Seller on WhatsApp' : 'Message Owner on WhatsApp'}
                </a>
              )}

              {house.owner && !isActualOwner && (
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) {
                      alert('Please log in first to chat!');
                      navigate('/login');
                      return;
                    }
                    setShowChatModal(true);
                  }}
                  style={{
                    width: '100%', padding: '12px', background: '#0f172a', color: '#ffffff',
                    border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    gap: '8px', marginTop: '8px',
                  }}
                >
                  <MessageCircle size={18} color="#60a5fa" />
                  {isHotel ? 'Live Chat with Hotel' : isSale ? 'Live Chat with Seller' : 'Live Chat with Owner'}
                </button>
              )}

              {!isSale && !isHotel && (
                <button
                  type="button"
                  onClick={() => setShowAgreementModal(true)}
                  style={{
                    width: '100%', padding: '12px', background: '#ffffff', color: '#15803d',
                    border: '2px solid #15803d', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    gap: '8px', marginTop: '10px',
                  }}
                >
                  <FileText size={18} color="#15803d" />
                  Download Legal Rent Agreement PDF (قانونی کرایہ نامہ)
                </button>
              )}
            </div>

            {/* Reviews Section */}
            <div style={{ borderTop: '2px solid #f1f5f9', paddingTop: '25px' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px' }}>
                <Star size={20} fill="#eab308" color="#eab308" />
                Guest Reviews &amp; Ratings ({reviews.length})
              </h3>

              <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '25px' }}>
                <h4 style={{ fontSize: '15px', marginBottom: '10px' }}>Leave a Review:</h4>
                <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Your Rating:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setUserRating(star)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}
                    >
                      <Star size={22} fill={star <= userRating ? '#eab308' : '#cbd5e1'} color={star <= userRating ? '#eab308' : '#cbd5e1'} />
                    </button>
                  ))}
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#854d0e', marginLeft: '6px' }}>({userRating} Stars)</span>
                </div>

                <form onSubmit={handleReviewSubmit}>
                  <textarea
                    rows="3"
                    required
                    placeholder="Write your review..."
                    value={userComment}
                    onChange={(e) => setUserComment(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '10px', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                  <button type="submit" disabled={submittingReview} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Send size={15} /> {submittingReview ? 'Posting Review...' : 'Post Review'}
                  </button>
                </form>
              </div>

              {reviews.length === 0 ? (
                <p style={{ color: '#64748b', fontSize: '14px' }}>No reviews yet. Be the first guest to leave a review!</p>
              ) : (
                <div style={{ display: 'grid', gap: '15px' }}>
                  {reviews.map((rev) => (
                    <div key={rev._id} style={{ background: '#ffffff', padding: '15px', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '32px', height: '32px', background: '#eff6ff', color: '#2563eb', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                            {rev.user?.name ? rev.user.name[0].toUpperCase() : 'G'}
                          </div>
                          <div>
                            <h5 style={{ fontSize: '14px', margin: 0 }}>{rev.user?.name || 'Verified Guest'}</h5>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>{new Date(rev.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '2px' }}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star key={s} size={14} fill={s <= rev.rating ? '#eab308' : '#e2e8f0'} color={s <= rev.rating ? '#eab308' : '#e2e8f0'} />
                          ))}
                        </div>
                      </div>
                      <p style={{ fontSize: '13px', color: '#475569', lineHeight: '1.5', marginTop: '6px' }}>{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* دایاں اسٹکی کارڈ */}
        <div className="hd-right">
          <div
            className="house-card"
            style={{
              padding: '24px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.09)',
              border: isHotel ? '1.5px solid #ddd6fe' : isSale ? '1.5px solid #a7f3d0' : '1.5px solid #bfdbfe',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span
                style={{
                  fontSize: '11px', fontWeight: 'bold',
                  color: isHotel ? '#6d28d9' : isShop ? '#b45309' : isSale ? '#047857' : '#1d4ed8',
                  background: isHotel ? '#f5f3ff' : isShop ? '#fef3c7' : isSale ? '#ecfdf5' : '#eff6ff',
                  padding: '4px 10px', borderRadius: '999px',
                }}
              >
                {isHotel ? '🏨 PAY AT HOTEL' : isShop ? '🏪 SHOP DEAL' : isSale ? '🏷️ DEMAND PRICE' : '🏢 DIRECT RENTAL'}
              </span>
              <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#15803d', background: '#dcfce7', padding: '4px 9px', borderRadius: '999px' }}>
                0% Fee
              </span>
            </div>

            {isSale ? (
              <>
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '28px', fontWeight: '800', color: '#047857' }}>
                    PKR {formatPKR(house.salePrice)}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Exact: PKR {(house.salePrice || 0).toLocaleString()} {house.isNegotiable ? '• Negotiable' : '• Fixed Price'}
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '14px', fontSize: '13px', display: 'grid', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Area Size:</span>
                    <b>{house.areaSize ? `${house.areaSize} ${house.areaUnit}` : 'N/A'}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Possession:</span>
                    <b style={{ textTransform: 'capitalize' }}>{house.possessionStatus?.replace('_', ' ') || 'Ready'}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Installments:</span>
                    <b>{house.installmentAvailable ? '✅ Available' : 'Cash / Full Payment'}</b>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
                  <div>
                    <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a' }}>
                      PKR {selectedDuration === 'daily'
                        ? (house.pricePerDay || 2000).toLocaleString()
                        : selectedDuration === 'monthly'
                        ? (house.rentPrice || 0).toLocaleString()
                        : (house.pricePerYear || (house.rentPrice || 0) * 12).toLocaleString()}
                    </span>
                    <span style={{ color: '#64748b', fontSize: '14px' }}>
                      {selectedDuration === 'daily' ? ' / night' : selectedDuration === 'monthly' ? ' / month' : ' / year'}
                    </span>
                  </div>
                </div>

                {availableDurationOptions.length > 1 && (
                  <>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', textTransform: 'uppercase' }}>Stay Type:</label>
                    <div style={{ display: 'flex', gap: '6px', margin: '6px 0 12px' }}>
                      {availableDurationOptions.map((type) => (
                        <button
                          key={type} type="button" onClick={() => setSelectedDuration(type)}
                          style={{ flex: 1, padding: '8px 4px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', border: selectedDuration === type ? '2px solid #2563eb' : '1px solid #cbd5e1', background: selectedDuration === type ? '#eff6ff' : '#fff', color: selectedDuration === type ? '#2563eb' : '#64748b', textTransform: 'capitalize' }}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <div style={{ border: dateError ? '2px solid #dc2626' : '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', borderBottom: '1px solid #cbd5e1' }}>
                    <div style={{ flex: 1, padding: '8px 10px', borderRight: '1px solid #cbd5e1' }}>
                      <label style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', display: 'block' }}>
                        {isHotel || selectedDuration === 'daily' ? 'CHECK-IN' : 'MOVE-IN'}
                      </label>
                      <input
                        type="date" required min={todayStr} value={checkIn}
                        onChange={(e) => handleCheckInChange(e.target.value)}
                        style={{ border: 'none', outline: 'none', width: '100%', fontSize: '12px', cursor: 'pointer' }}
                      />
                    </div>
                    <div style={{ flex: 1, padding: '8px 10px' }}>
                      <label style={{ fontSize: '10px', fontWeight: 'bold', color: '#64748b', display: 'block' }}>
                        {isHotel || selectedDuration === 'daily' ? 'CHECK-OUT' : 'UNTIL'}
                      </label>
                      <input
                        type="date" required min={addDaysYMD(checkIn || todayStr, 1)} value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        style={{ border: 'none', outline: 'none', width: '100%', fontSize: '12px', cursor: 'pointer' }}
                      />
                    </div>
                  </div>
                  <div style={{ padding: '8px 10px', background: '#f8fafc', fontSize: '12px', color: '#334155', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Est. ({durationCount} {selectedDuration === 'daily' ? 'Night(s)' : selectedDuration}):</span>
                    <b>PKR {bill.totalRent.toLocaleString()}</b>
                  </div>
                </div>

                {dateError && (
                  <div style={{ background: '#fee2e2', border: '1px solid #f87171', color: '#991b1b', padding: '10px', borderRadius: '6px', fontSize: '12px', marginBottom: '12px', fontWeight: '600' }}>
                    {dateError}
                  </div>
                )}

                {!isActualOwner && (
                  <button
                    type="button"
                    disabled={Boolean(dateError)}
                    onClick={() => {
                      if (dateError) {
                        alert(dateError);
                        return;
                      }
                      setBookingSuccessInfo(null);
                      setBookName(currentUser?.name || '');
                      setBookPhone(currentUser?.phone || '');
                      setShowDirectBookModal(true);
                    }}
                    style={{
                      width: '100%', padding: '13px', marginBottom: '10px',
                      background: dateError
                        ? '#94a3b8'
                        : isHotel
                        ? 'linear-gradient(135deg, #7c3aed, #5b21b6)'
                        : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                      color: 'white', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: 'bold',
                      cursor: dateError ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                      boxShadow: dateError ? 'none' : '0 4px 14px rgba(37, 99, 235, 0.3)',
                    }}
                  >
                    <CheckCircle size={18} />
                    {isHotel
                      ? (lang === 'en' ? 'Book Room (Pay at Hotel)' : 'کمرہ بُک کریں (پیسے ہوٹل پر دیں)')
                      : (lang === 'en' ? 'Book / Reserve Free (PKR 0 Now)' : 'مفت بُک کریں (ابھی 0 روپے)')}
                  </button>
                )}
              </>
            )}

            {!isHotel && !isActualOwner && (
              <button
                type="button"
                onClick={() => {
                  setVisitName(currentUser?.name || '');
                  setVisitPhone(currentUser?.phone || '');
                  setShowVisitModal(true);
                }}
                style={{
                  width: '100%', padding: '12px', marginBottom: '10px',
                  background: 'linear-gradient(135deg, #16a34a, #15803d)',
                  color: 'white', border: 'none', borderRadius: '8px', fontSize: '14.5px', fontWeight: 'bold',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  boxShadow: '0 4px 14px rgba(22, 163, 74, 0.28)',
                }}
              >
                <Calendar size={17} />
                {lang === 'en' ? 'Schedule Free Visit (PKR 0)' : 'مفت وزٹ بُک کریں (0 روپے)'}
              </button>
            )}

            {house.owner?.phone && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                <a
                  href={`tel:${house.owner.phone}`}
                  style={{
                    padding: '11px 8px', borderRadius: '8px', border: '1px solid #cbd5e1',
                    background: '#f8fafc', color: '#0f172a', textDecoration: 'none',
                    fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                  }}
                >
                  <Phone size={15} color="#2563eb" /> Call {isHotel ? 'Hotel' : 'Owner'}
                </a>
                <a
                  href={whatsappUrl} target="_blank" rel="noopener noreferrer"
                  style={{
                    padding: '11px 8px', borderRadius: '8px', border: '1px solid #86efac',
                    background: '#f0fdf4', color: '#15803d', textDecoration: 'none',
                    fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                  }}
                >
                  <MessageCircle size={15} /> WhatsApp
                </a>
              </div>
            )}

            {house.owner && !isActualOwner && (
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    alert('Please log in first to chat!');
                    navigate('/login');
                    return;
                  }
                  setShowChatModal(true);
                }}
                style={{
                  width: '100%', padding: '11px', marginBottom: '10px',
                  background: '#0f172a', color: '#ffffff', border: 'none',
                  borderRadius: '8px', fontSize: '13.5px', fontWeight: 'bold', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                }}
              >
                <MessageCircle size={16} color="#60a5fa" />
                {isHotel ? 'Live Chat with Hotel' : lang === 'en' ? 'Live Chat with Owner' : 'مالک سے لائیو چیٹ کریں'}
              </button>
            )}

            {!isActualOwner && (
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    alert('Please log in first to make an offer!');
                    navigate('/login');
                    return;
                  }
                  if (!isSale && dateError) {
                    alert(dateError);
                    return;
                  }
                  setOfferedRent(
                    isSale
                      ? String(Math.round((house.salePrice || 0) * 0.95))
                      : String(Math.round(bill.totalRent * 0.9))
                  );
                  setShowOfferModal(true);
                }}
                style={{
                  width: '100%', padding: '11px',
                  background: '#fef3c7', color: '#b45309', border: '1.5px solid #f59e0b',
                  borderRadius: '8px', fontSize: '13.5px', fontWeight: 'bold', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                }}
              >
                <Handshake size={17} />
                {isSale
                  ? (lang === 'en' ? 'Make Purchase Offer (قیمت لگائیں)' : 'اپنی خریداری کی آفر بھیجیں')
                  : (lang === 'en' ? 'Negotiate Price (آفر بھیجیں)' : 'اپنا کرایہ لگائیں (Make an Offer)')}
              </button>
            )}

            {ENABLE_ONLINE_PAYMENT && (
              <button
                onClick={handleOpenBookingModal}
                style={{
                  width: '100%', padding: '12px', marginTop: '10px',
                  background: 'linear-gradient(135deg, #e11d48, #be123c)',
                  color: 'white', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                }}
              >
                <Sparkles size={16} />
                {isSale ? 'Pay Token / Bayana (Escrow Hold)' : 'Reserve Dates via Escrow'}
              </button>
            )}

            <div style={{ marginTop: '14px', padding: '10px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11.5px', color: '#475569', lineHeight: '1.5' }}>
              🛡️ <b>100% Free &amp; Direct Deal:</b> {lang === 'en'
                ? 'No online payment required. The hotel/owner will contact you directly on your phone!'
                : 'آن لائن کوئی پیسے نہیں دینے۔ ہوٹل یا مالک خود آپ کے فون پر رابطہ کرے گا!'}
            </div>
            {!isActualOwner && (
           <button
             type="button"
             onClick={() => {
               setReportPhone(currentUser?.phone || '');
               setShowReportModal(true);
             }}
             style={{
               width: '100%',
               marginTop: '10px',
               padding: '8px',
               background: 'transparent',
               color: '#dc2626',
               border: '1px dashed #fca5a5',
               borderRadius: '8px',
               fontSize: '12px',
               fontWeight: 'bold',
               cursor: 'pointer',
               display: 'flex',
               alignItems: 'center',
               justifyContent: 'center',
               gap: '6px',
             }}
           >
             <Flag size={13} />
             {lang === 'en' ? 'Report Fake / Sold Listing' : 'غلط یا بُک ہو چکے اشتہار کی رپورٹ کریں'}
           </button>
         )}
          </div>
        </div>
      </div>

      {/* SIMILAR PROPERTIES */}
      {similarHouses.length > 0 && (
        <div style={{ marginTop: '36px', paddingTop: '24px', borderTop: '2px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '20px', marginBottom: '16px', color: '#0f172a' }}>
            {lang === 'en' ? 'Similar Properties You May Like' : 'ملتی جلتی مزید پراپرٹیز'}
          </h3>
          <div className="houses-grid">
            {similarHouses.map((sim) => (
              <HouseCard key={sim._id} house={sim} />
            ))}
          </div>
        </div>
      )}

      {/* 🏨 Direct Room / Stay Booking Modal */}
      {showDirectBookModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.75)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '15px' }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '14px', maxWidth: '460px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            {bookingSuccessInfo ? (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '46px', marginBottom: '8px' }}>🎉</div>
                <h3 style={{ margin: '0 0 8px', color: '#15803d' }}>Booking Request Sent!</h3>
                <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: '1.6', marginBottom: '16px' }}>
                  <b>{bookingSuccessInfo.ownerName}</b> has received your instant notification &amp; email. They will call you on <b>{bookPhone}</b> shortly!
                </p>

                {bookingSuccessInfo.ownerPhone && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                    <a
                      href={`tel:${bookingSuccessInfo.ownerPhone}`}
                      style={{ padding: '10px', borderRadius: '8px', background: '#eff6ff', color: '#1d4ed8', fontWeight: 'bold', textDecoration: 'none', fontSize: '13px', border: '1px solid #bfdbfe' }}
                    >
                      📞 Call {bookingSuccessInfo.ownerPhone}
                    </a>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ padding: '10px', borderRadius: '8px', background: '#16a34a', color: '#fff', fontWeight: 'bold', textDecoration: 'none', fontSize: '13px' }}
                    >
                      💬 WhatsApp
                    </a>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowDirectBookModal(false)}
                  className="btn-primary"
                  style={{ width: '100%', padding: '11px' }}
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#1d4ed8' }}>
                  <CheckCircle /> {isHotel ? 'Book Hotel Room' : 'Confirm Free Booking Request'}
                </h3>
                <div style={{ background: '#eff6ff', padding: '10px 12px', borderRadius: '8px', fontSize: '12.5px', color: '#1e3a8a', marginBottom: '14px' }}>
                  <div><b>{house.title}</b></div>
                  <div>📅 {checkIn} → {checkOut} ({durationCount} {selectedDuration === 'daily' ? 'Night(s)' : selectedDuration})</div>
                  <div>💰 Pay at Property: <b>PKR {bill.totalRent.toLocaleString()}</b> (0 Rs Online)</div>
                </div>

                <form onSubmit={handleDirectBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <input
                    type="text" required placeholder="Your Full Name"
                    value={bookName} onChange={(e) => setBookName(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                  <input
                    type="text" required placeholder="Your Phone / WhatsApp (e.g. 03001234567)"
                    value={bookPhone} onChange={(e) => setBookPhone(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: isHotel ? '1fr 1fr' : '1fr', gap: '8px' }}>
                    {isHotel && (
                      <div>
                        <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>
                          Rooms (Max {Math.max(1, Number(house.totalRooms) || 1)}):
                        </label>
                        <input
                          type="number" min="1" max={Math.max(1, Number(house.totalRooms) || 1)} required
                          value={bookRooms} onChange={(e) => setBookRooms(e.target.value)}
                          style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                        />
                      </div>
                    )}
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569' }}>Guests / Persons:</label>
                      <input
                        type="number" min="1" max="20" required
                        value={bookGuests} onChange={(e) => setBookGuests(e.target.value)}
                        style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <textarea
                    rows="2" placeholder="Arrival time or special request (optional)..."
                    value={bookNote} onChange={(e) => setBookNote(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />

                  <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                    <button type="submit" disabled={submittingDirectBook} className="btn-primary" style={{ flex: 1, padding: '11px', fontWeight: 'bold' }}>
                      {submittingDirectBook ? 'Sending...' : 'Confirm Booking (0 Rs Now) ✅'}
                    </button>
                    <button type="button" onClick={() => setShowDirectBookModal(false)} style={{ flex: 1, background: '#e2e8f0', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                      Cancel
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* 📅 Free Visit Request Modal */}
      {showVisitModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.75)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '15px' }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '14px', maxWidth: '450px', width: '100%' }}>
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#15803d' }}>
              <Calendar /> Book a Free Property Visit
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '14px' }}>
              No payment needed! Visit the property in person and talk directly with the owner.
            </p>
            <form onSubmit={handleVisitSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input
                type="text" required placeholder="Your Full Name"
                value={visitName} onChange={(e) => setVisitName(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              />
              <input
                type="text" required placeholder="Your Phone / WhatsApp (e.g. 03001234567)"
                value={visitPhone} onChange={(e) => setVisitPhone(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  type="date" required min={todayStr}
                  value={visitDate} onChange={(e) => setVisitDate(e.target.value)}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
                <select
                  value={visitTime} onChange={(e) => setVisitTime(e.target.value)}
                  style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                >
                  <option value="Morning (10 AM - 1 PM)">Morning (10-1)</option>
                  <option value="Afternoon (2 PM - 5 PM)">Afternoon (2-5)</option>
                  <option value="Evening (5 PM - 8 PM)">Evening (5-8)</option>
                </select>
              </div>
              <textarea
                rows="2" placeholder="Short note (optional)..."
                value={visitNote} onChange={(e) => setVisitNote(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              />
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button type="submit" disabled={submittingVisit} style={{ flex: 1, padding: '11px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  {submittingVisit ? 'Sending...' : 'Confirm Free Visit 📅'}
                </button>
                <button type="button" onClick={() => setShowVisitModal(false)} style={{ flex: 1, background: '#e2e8f0', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Make Offer Modal */}
      {showOfferModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.75)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '15px' }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '14px', maxWidth: '450px', width: '100%' }}>
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#b45309' }}>
              <Handshake /> {isSale ? 'Make Purchase Offer' : 'Make Your Offer'}
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              {isSale
                ? <>Seller Demand: <b>PKR {formatPKR(house.salePrice)}</b></>
                : <>Original Rent for {durationCount} {selectedDuration}: <b>PKR {bill.totalRent.toLocaleString()}</b></>}
            </p>
            <form onSubmit={handleOfferSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '4px' }}>
                  {isSale ? 'Your Offer Price (PKR):' : 'Your Offered Rent (PKR):'}
                </label>
                <input
                  type="number" required min="500" value={offeredRent}
                  onChange={(e) => setOfferedRent(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '15px', fontWeight: 'bold', boxSizing: 'border-box' }}
                />
                {isSale && Number(offeredRent) > 0 && (
                  <div style={{ fontSize: '12px', color: '#047857', fontWeight: 'bold', marginTop: '4px' }}>
                    💡 {formatPKR(offeredRent)}
                  </div>
                )}
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Short Note (Optional):
                </label>
                <textarea
                  rows="2"
                  placeholder={isSale ? 'e.g. Cash buyer, ready to visit this week...' : 'e.g. Family of 3, long-term stay...'}
                  value={offerNote} onChange={(e) => setOfferNote(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary" disabled={submittingOffer} style={{ flex: 1, padding: '11px' }}>
                  {submittingOffer ? 'Sending...' : 'Send Offer 🤝'}
                </button>
                <button type="button" onClick={() => setShowOfferModal(false)} style={{ flex: 1, background: '#e2e8f0', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment / Escrow Modal */}
      {ENABLE_ONLINE_PAYMENT && showTokenModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0, 0, 0, 0.75)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '15px' }}>
          <div style={{ background: '#ffffff', padding: '25px', borderRadius: '12px', maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck color="#2563eb" /> Pay PKR {bill.totalAmount.toLocaleString()}
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '15px' }}>
              {isSale
                ? `Escrow Token / Bayana for "${house.title}"`
                : <>Booked from <b>{checkIn}</b> to <b>{checkOut}</b> ({durationCount} {selectedDuration}).</>}
            </p>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              {['JazzCash', 'EasyPaisa'].map((m) => (
                <button
                  key={m} type="button" onClick={() => setPaymentMethod(m)}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', border: paymentMethod === m ? '2.5px solid #2563eb' : '1px solid #cbd5e1', background: paymentMethod === m ? '#eff6ff' : '#fff', color: paymentMethod === m ? '#2563eb' : '#64748b' }}
                >
                  {m}
                </button>
              ))}
            </div>

            <div style={{ background: '#eff6ff', padding: '16px', borderRadius: '10px', border: '1.5px solid #93c5fd', marginBottom: '15px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#1e40af' }}>{paymentMethod} OFFICIAL ESCROW</span>
                  <h2 style={{ color: '#1e3a8a', margin: '4px 0', fontSize: '22px' }}>{adminPaymentDetails[paymentMethod].number}</h2>
                  <p style={{ fontSize: '13px', color: '#334155' }}>Title: <b>{adminPaymentDetails[paymentMethod].title}</b></p>
                </div>
                <button type="button" onClick={handleCopyNumber} style={{ background: copied ? '#16a34a' : '#2563eb', color: 'white', border: 'none', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <form onSubmit={handleBookingSubmit}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Transaction ID (TID) from SMS:</label>
              <input
                type="text" placeholder="e.g. 02938475618" required value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                style={{ width: '100%', padding: '10px', margin: '6px 0 15px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary" disabled={submittingToken} style={{ flex: 1, padding: '12px' }}>
                  {submittingToken ? 'Submitting...' : isSale ? 'Submit Bayana Token' : 'Lock These Dates'}
                </button>
                <button type="button" onClick={() => setShowTokenModal(false)} style={{ flex: 1, background: '#e2e8f0', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {showVideoModal && (
        <div className="modal-overlay" style={{ zIndex: 999999 }}>
          <div className="modal-content" style={{ maxWidth: '800px', width: '100%', padding: '20px', background: '#0f172a', borderRadius: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', color: 'white' }}>
              <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>🎥 Video Tour: {house.title}</h4>
              <button onClick={() => setShowVideoModal(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                <X size={24} />
              </button>
            </div>
            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: '8px' }}>
              <iframe
                src={
                  house?.videoUrl?.includes('youtu.be')
                    ? `https://www.youtube.com/embed/${house.videoUrl.split('/').pop().split('?')[0]}?autoplay=1`
                    : house?.videoUrl?.includes('shorts')
                    ? `https://www.youtube.com/embed/${house.videoUrl.split('shorts/')[1]?.split('?')[0]}?autoplay=1`
                    : house?.videoUrl?.includes('watch?v=')
                    ? `https://www.youtube.com/embed/${house.videoUrl.split('watch?v=')[1]?.split('&')[0]}?autoplay=1`
                    : house?.videoUrl || ''
                }
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="Property Video Tour"
              />
            </div>
          </div>
        </div>
      )}

      {showAgreementModal && (
        <RentAgreementModal house={house} onClose={() => setShowAgreementModal(false)} />
      )}

      {showChatModal && (
        <ChatModal
          house={house}
          receiverId={houseOwnerId}
          receiverName={house.owner?.name}
          onClose={() => setShowChatModal(false)}
        />
      )}
      {showReportModal && (
     <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.75)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '15px' }}>
       <div style={{ background: '#fff', padding: '24px', borderRadius: '14px', maxWidth: '440px', width: '100%' }}>
         <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#dc2626' }}>
           <Flag size={20} /> Report This Listing
         </h3>
         <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '12px' }}>
           Help keep HouseRent PK clean and trustworthy!
         </p>
         <form onSubmit={handleReportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
           <select
             value={reportReason}
             onChange={(e) => setReportReason(e.target.value)}
             style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
           >
             <option value="already_sold_rented">Already Sold / Rented Out</option>
             <option value="fake_listing">Fake Photos / Fake Property</option>
             <option value="wrong_price">Misleading / Wrong Price</option>
             <option value="wrong_phone">Phone Off / Wrong Number</option>
             <option value="fraud_spam">Scam / Dealer Fraud</option>
             <option value="other">Other Issue</option>
           </select>

           <input
             type="text"
             placeholder="Your Phone (Optional)"
             value={reportPhone}
             onChange={(e) => setReportPhone(e.target.value)}
             style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
           />

           <textarea
             rows="3"
             placeholder="Briefly describe the issue (optional)..."
             value={reportDetails}
             onChange={(e) => setReportDetails(e.target.value)}
             style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
           />

           <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
             <button type="submit" disabled={submittingReport} style={{ flex: 1, padding: '11px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
               {submittingReport ? 'Sending...' : 'Submit Report 🚩'}
             </button>
             <button type="button" onClick={() => setShowReportModal(false)} style={{ flex: 1, background: '#e2e8f0', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
               Cancel
             </button>
           </div>
         </form>
       </div>
     </div>
   )}
    </div>
  );
};

export default HouseDetails;