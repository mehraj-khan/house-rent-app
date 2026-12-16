/* eslint-disable */
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Save,
  Edit3,
  CheckCircle,
  XCircle,
  Trash2,
  PlusCircle,
  Home,
  CalendarCheck,
  Inbox,
  Rocket,
  MessageCircle,
  Heart,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import HouseCard from '../components/HouseCard.jsx';
import OwnerVerificationCard from '../components/OwnerVerificationCard.jsx';

const API_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : 'https://house-rent-app-ten.vercel.app';

const ENABLE_ONLINE_PAYMENT = false;

const formatPKR = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `${(num / 10000000).toFixed(2)} Crore`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)} Lac`;
  return num.toLocaleString();
};

const formatWa = (phone) => {
  if (!phone) return '';
  let cleaned = String(phone).replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) cleaned = '92' + cleaned.substring(1);
  return cleaned;
};

const BOOST_PRICES = { 7: 500, 15: 900, 30: 1500 };

const Dashboard = () => {
  const { currentUser, login, lang, savedIds } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('profile');
  const [propertyFilter, setPropertyFilter] = useState('all');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [myHouses, setMyHouses] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [incomingBookings, setIncomingBookings] = useState([]);
  const [savedHouses, setSavedHouses] = useState([]);

  const [boostHouse, setBoostHouse] = useState(null);
  const [boostDays, setBoostDays] = useState(7);
  const [boostMethod, setBoostMethod] = useState('JazzCash');
  const [boostTid, setBoostTid] = useState('');
  const [submittingBoost, setSubmittingBoost] = useState(false);
  const [copiedBoost, setCopiedBoost] = useState(false);

  const currentUserId = currentUser?.id || currentUser?._id;

  const adminPaymentDetails = {
    JazzCash: { number: '03001234567', title: 'Muhammad Mehraj' },
    EasyPaisa: { number: '03119876543', title: 'Muhammad Mehraj' },
  };

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
    }
  }, [currentUser]);

  const fetchDashboardData = async () => {
    if (!currentUserId) return;
    try {
      const [housesRes, bookingsRes, incomingRes, wishlistRes] = await Promise.all([
        axios.get(`${API_URL}/api/houses/owner/${currentUserId}`).catch(() => ({ data: [] })),
        axios.get(`${API_URL}/api/bookings/tenant/${currentUserId}`).catch(() => ({ data: [] })),
        axios.get(`${API_URL}/api/bookings/landlord/${currentUserId}`).catch(() => ({ data: [] })),
        axios.get(`${API_URL}/api/auth/wishlist`).catch(() => ({ data: [] })),
      ]);

      setMyHouses(housesRes.data || []);
      setMyBookings(bookingsRes.data || []);
      setIncomingBookings(incomingRes.data || []);
      setSavedHouses(Array.isArray(wishlistRes.data) ? wishlistRes.data : []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [currentUserId]);

  useEffect(() => {
    if (Array.isArray(savedIds)) {
      setSavedHouses((prev) => prev.filter((h) => savedIds.includes(String(h._id))));
    }
  }, [savedIds]);

  if (!currentUser) {
    return (
      <div
        className="container"
        style={{ maxWidth: '450px', textAlign: 'center', marginTop: '48px', padding: '0 16px' }}
      >
        <div className="house-card" style={{ padding: '28px 20px' }}>
          <h2 style={{ marginTop: 0 }}>Please Log In</h2>
          <p style={{ color: '#64748b', margin: '10px 0 20px' }}>
            Log in to view your dashboard and profile.
          </p>
          <button className="btn-primary" onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');

    try {
      const res = await axios.put(`${API_URL}/api/auth/profile`, {
        userId: currentUserId,
        name,
        phone,
      });

      const token = localStorage.getItem('token');
      login(res.data.user, token);

      setProfileMsg(
        lang === 'en'
          ? 'Profile updated successfully! ✅'
          : 'پروفائل کامیابی سے تبدیل ہو گئی! ✅'
      );
      setIsEditing(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteHouse = async (houseId) => {
    if (!window.confirm('Delete this property?')) return;
    try {
      await axios.delete(`${API_URL}/api/houses/${houseId}`, {
        data: { userId: currentUserId },
      });
      alert('Property deleted!');
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const handleBookingRespond = async (bookingId, status) => {
    const label = status === 'confirmed' ? 'Confirm this booking?' : 'Decline this booking?';
    if (!window.confirm(label)) return;
    try {
      await axios.put(`${API_URL}/api/bookings/${bookingId}/status`, { status });
      alert(status === 'confirmed' ? 'Booking Confirmed! Guest notified ✅' : 'Booking Declined.');
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const handleToggleHotelAvailability = async (house) => {
    const nextStatus = house.isAvailable === false;
    try {
      await axios.put(`${API_URL}/api/houses/${house._id}/availability`, {
        isAvailable: nextStatus,
      });
      setMyHouses((prev) =>
        prev.map((h) => (h._id === house._id ? { ...h, isAvailable: nextStatus } : h))
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const handleUpdateDealStatus = async (houseId, dealStatus) => {
    try {
      const res = await axios.put(`${API_URL}/api/houses/${houseId}/deal-status`, {
        dealStatus,
      });
      setMyHouses((prev) =>
        prev.map((h) => (h._id === houseId ? { ...h, dealStatus: res.data.house.dealStatus } : h))
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const handleCancelMyBooking = async (bookingId) => {
    if (!window.confirm('Cancel this booking request?')) return;
    try {
      await axios.put(`${API_URL}/api/bookings/${bookingId}/status`, { status: 'cancelled' });
      fetchDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error');
    }
  };

  const handleBoostSubmit = async (e) => {
    e.preventDefault();
    if (!boostHouse) return;
    setSubmittingBoost(true);
    try {
      await axios.post(`${API_URL}/api/ads/create`, {
        adType: 'house_boost',
        houseId: boostHouse._id,
        userId: currentUserId,
        advertiserName: currentUser.name,
        advertiserPhone: currentUser.phone || '03000000000',
        title: boostHouse.title,
        city: boostHouse.city,
        packageDays: boostDays,
        paymentMethod: boostMethod,
        transactionId: boostTid,
      });

      alert('Boost request submitted! Admin will verify TID and pin your property to the top 🚀🎉');
      setBoostHouse(null);
      setBoostTid('');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingBoost(false);
    }
  };

  const filteredHouses = myHouses.filter((h) => {
    if (propertyFilter === 'sale') return h.purpose === 'sale';
    if (propertyFilter === 'hotel') return h.purpose !== 'sale' && h.propertyType === 'hotel';
    if (propertyFilter === 'rent') return h.purpose !== 'sale' && h.propertyType !== 'hotel';
    return true;
  });

  const pendingBookingsCount = incomingBookings.filter(
    (b) => b.status === 'pending_hotel'
  ).length;

  // 📊 Owner Analytics Summary
  const activeListingsCount = myHouses.filter(
    (h) => (h.dealStatus || 'active') === 'active'
  ).length;
  const totalViews = myHouses.reduce((sum, h) => sum + (Number(h.views) || 0), 0);
  const totalSaves = myHouses.reduce((sum, h) => sum + (Number(h.savesCount) || 0), 0);

  return (
    <div className="dash-wrapper">
      <style>{`
        .dash-wrapper {
          width: 100%;
          max-width: 960px;
          margin: 24px auto 80px;
          padding: 0 16px;
          box-sizing: border-box;
        }
        .dash-banner {
          padding: 22px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 20px;
          background: linear-gradient(135deg, #0f172a, #1e3a8a);
          color: #fff;
          border-radius: 14px;
        }
        .dash-user-info {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
          flex: 1 1 240px;
        }
        .dash-avatar {
          width: 54px;
          height: 54px;
          border-radius: 50%;
          background: #2563eb;
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          font-weight: bold;
          flex-shrink: 0;
        }
        .dash-user-text { min-width: 0; }
        .dash-user-text h2 { margin: 0; font-size: 20px; word-break: break-word; }
        .dash-user-text p { margin: 4px 0 0; font-size: 13px; opacity: 0.85; overflow-wrap: anywhere; }
        .dash-banner-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
        .dash-banner-actions button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; white-space: nowrap; }
        .dash-tabs {
          display: flex; gap: 8px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;
          margin-bottom: 22px; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none;
        }
        .dash-tabs::-webkit-scrollbar { display: none; }
        .dash-tab-btn {
          padding: 10px 16px; border-radius: 8px; border: none; cursor: pointer;
          font-weight: 700; font-size: 14px; display: inline-flex; align-items: center; gap: 6px;
          white-space: nowrap; flex-shrink: 0;
        }
        .dash-card { padding: 26px; }
        .dash-card-header {
          display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;
          gap: 10px; margin-bottom: 20px; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px;
        }
        .dash-info-row {
          display: flex; align-items: center; gap: 12px; padding: 12px;
          background: #f8fafc; border-radius: 8px; min-width: 0;
        }
        .dash-info-val { font-weight: 600; overflow-wrap: anywhere; }
        .dash-input {
          width: 100%; box-sizing: border-box; padding: 10px 12px;
          border-radius: 8px; border: 1px solid #cbd5e1; font-size: 16px;
        }
        .dash-booking-card {
          padding: 16px; display: flex; justify-content: space-between; align-items: center; gap: 14px;
        }
        .dash-booking-left { display: flex; gap: 14px; align-items: center; min-width: 0; flex: 1; }
        .dash-booking-img { width: 84px; height: 64px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }
        .dash-booking-right { text-align: right; flex-shrink: 0; }
        .dash-houses-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); gap: 16px;
        }
        .dash-analytics-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr));
          gap: 10px;
          margin-bottom: 18px;
        }
        .dash-stat-mini {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 12px 14px;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
        }
        .dash-section-head {
          display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 15px;
        }
        @media (max-width: 640px) {
          .dash-wrapper { margin-top: 14px; padding: 0 12px; }
          .dash-banner { padding: 16px; gap: 14px; }
          .dash-avatar { width: 46px; height: 46px; font-size: 18px; }
          .dash-user-text h2 { font-size: 17px; }
          .dash-banner-actions { width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
          .dash-banner-actions button { width: 100%; font-size: 13px; padding: 9px 10px; white-space: normal; text-align: center; }
          .dash-card { padding: 16px; }
          .dash-booking-card { flex-direction: column; align-items: stretch; }
          .dash-booking-right {
            text-align: left; display: flex; justify-content: space-between; align-items: center;
            border-top: 1px solid #f1f5f9; padding-top: 10px;
          }
          .dash-form-actions { flex-direction: column; }
          .dash-form-actions button { width: 100%; justify-content: center; }
        }
      `}</style>

      {/* Banner */}
      <div className="house-card dash-banner">
        <div className="dash-user-info">
          <div className="dash-avatar">
            {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
          </div>
          <div className="dash-user-text">
            <h2>{currentUser.name}</h2>
            <p>{currentUser.email}</p>
            <div style={{ marginTop: '6px' }}>
              {currentUser.isVerified ? (
                <span style={{ fontSize: '11px', background: '#16a34a', color: '#fff', padding: '3px 9px', borderRadius: '999px', fontWeight: 'bold' }}>
                  ✅ Verified Account
                </span>
              ) : currentUser.verificationStatus === 'pending' ? (
                <span style={{ fontSize: '11px', background: '#f59e0b', color: '#fff', padding: '3px 9px', borderRadius: '999px', fontWeight: 'bold' }}>
                  ⏳ CNIC Verification Pending
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  style={{
                    fontSize: '11.5px',
                    background: 'rgba(255,255,255,0.18)',
                    color: '#fde047',
                    border: '1px solid rgba(253,224,71,0.5)',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                  }}
                >
                  🪪 Get Verified Badge (Upload CNIC)
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="dash-banner-actions">
          <button
            className="btn-secondary"
            onClick={() => navigate('/bill-calculator')}
            style={{ background: '#fefce8', color: '#854d0e', border: '1px solid #fef08a' }}
          >
            ⚡ {lang === 'en' ? 'WAPDA Bill Splitter' : 'سب میٹر بل کیلکولیٹر'}
          </button>

          <button className="btn-primary" onClick={() => navigate('/add-house')}>
            <PlusCircle size={16} />{' '}
            {lang === 'en' ? 'List Hotel / Property' : 'ہوٹل یا گھر لگائیں'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="dash-tabs">
        <button
          className="dash-tab-btn"
          onClick={() => setActiveTab('profile')}
          style={{
            background: activeTab === 'profile' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'profile' ? '#fff' : '#475569',
          }}
        >
          <User size={16} /> {lang === 'en' ? 'My Profile & Verify' : 'پروفائل اور تصدیق'}
        </button>

        <button
          className="dash-tab-btn"
          onClick={() => setActiveTab('saved')}
          style={{
            background: activeTab === 'saved' ? '#ef4444' : '#fef2f2',
            color: activeTab === 'saved' ? '#fff' : '#dc2626',
          }}
        >
          <Heart size={16} />{' '}
          {lang === 'en'
            ? `Saved (${savedHouses.length})`
            : `پسندیدہ (${savedHouses.length})`}
        </button>

        <button
          className="dash-tab-btn"
          onClick={() => setActiveTab('my-bookings')}
          style={{
            background: activeTab === 'my-bookings' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'my-bookings' ? '#fff' : '#475569',
          }}
        >
          <CalendarCheck size={16} />{' '}
          {lang === 'en'
            ? `My Bookings (${myBookings.length})`
            : `میری بکنگز (${myBookings.length})`}
        </button>

        <button
          className="dash-tab-btn"
          onClick={() => setActiveTab('my-properties')}
          style={{
            background: activeTab === 'my-properties' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'my-properties' ? '#fff' : '#475569',
          }}
        >
          <Home size={16} />{' '}
          {lang === 'en'
            ? `My Properties (${myHouses.length})`
            : `میری پراپرٹیز (${myHouses.length})`}
        </button>

        {(incomingBookings.length > 0 || myHouses.length > 0) && (
          <button
            className="dash-tab-btn"
            onClick={() => setActiveTab('incoming-bookings')}
            style={{
              background: activeTab === 'incoming-bookings' ? '#16a34a' : '#f0fdf4',
              color: activeTab === 'incoming-bookings' ? '#fff' : '#166534',
            }}
          >
            <Inbox size={16} />{' '}
            {lang === 'en'
              ? `Guest Bookings (${incomingBookings.length})`
              : `گاہکوں کی بکنگز (${incomingBookings.length})`}
            {pendingBookingsCount > 0 && (
              <span
                style={{
                  background: '#ef4444',
                  color: '#fff',
                  fontSize: '11px',
                  padding: '1px 7px',
                  borderRadius: '999px',
                }}
              >
                {pendingBookingsCount} New
              </span>
            )}
          </button>
        )}
      </div>

      {/* TAB 1: Profile + CNIC / Owner Verification */}
      {activeTab === 'profile' && (
        <div style={{ display: 'grid', gap: '20px' }}>
          <div className="house-card dash-card">
            <div className="dash-card-header">
              <h3 style={{ margin: 0, fontSize: '18px' }}>
                {lang === 'en' ? 'Personal Profile Details' : 'ذاتی پروفائل کی تفصیلات'}
              </h3>
              {!isEditing && (
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setIsEditing(true);
                    setProfileMsg('');
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Edit3 size={15} /> {lang === 'en' ? 'Edit Profile' : 'پروفائل تبدیل کریں'}
                </button>
              )}
            </div>

            {profileMsg && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: '#ecfdf5',
                  color: '#065f46',
                  padding: '12px',
                  borderRadius: '8px',
                  marginBottom: '16px',
                  fontSize: '14px',
                }}
              >
                <CheckCircle size={18} />
                <span>{profileMsg}</span>
              </div>
            )}

            {!isEditing ? (
              <div style={{ display: 'grid', gap: '12px' }}>
                <div className="dash-info-row">
                  <User size={18} color="#64748b" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Full Name</div>
                    <div className="dash-info-val">{currentUser.name}</div>
                  </div>
                </div>
                <div className="dash-info-row">
                  <Mail size={18} color="#64748b" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Email Address</div>
                    <div className="dash-info-val">{currentUser.email}</div>
                  </div>
                </div>
                <div className="dash-info-row">
                  <Phone size={18} color="#64748b" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Phone Number</div>
                    <div className="dash-info-val">{currentUser.phone || '0300-0000000'}</div>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} style={{ display: 'grid', gap: '15px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>
                    Full Name:
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="dash-input"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>
                    Email (Cannot be changed):
                  </label>
                  <input
                    type="email"
                    disabled
                    value={currentUser.email}
                    className="dash-input"
                    style={{ borderColor: '#e2e8f0', background: '#f1f5f9', color: '#64748b' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>
                    Phone Number:
                  </label>
                  <input
                    type="text"
                    placeholder="0300-1234567"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="dash-input"
                  />
                </div>
                <div className="dash-form-actions" style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={savingProfile}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '42px' }}
                  >
                    <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setIsEditing(false)}
                    style={{ minHeight: '42px' }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          <OwnerVerificationCard />
        </div>
      )}

      {/* TAB: Saved Wishlist */}
      {activeTab === 'saved' && (
        <div>
          <h3 style={{ marginBottom: '15px' }}>
            ❤️ {lang === 'en' ? `My Saved Properties (${savedHouses.length})` : `محفوظ کردہ پراپرٹیز (${savedHouses.length})`}
          </h3>
          {savedHouses.length === 0 ? (
            <div className="house-card" style={{ padding: '30px', textAlign: 'center' }}>
              <p style={{ color: '#64748b' }}>
                {lang === 'en'
                  ? 'You have not saved any properties or hotels yet. Tap ❤️ on any listing to save it!'
                  : 'آپ نے ابھی تک کوئی پراپرٹی یا ہوٹل سیو نہیں کیا۔ کسی بھی لسٹنگ پر ❤️ دبائیں!'}
              </p>
              <button className="btn-primary" onClick={() => navigate('/')} style={{ marginTop: '10px' }}>
                Explore Properties
              </button>
            </div>
          ) : (
            <div className="dash-houses-grid">
              {savedHouses.map((house) => (
                <HouseCard key={house._id} house={house} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Guest's Own Bookings */}
      {activeTab === 'my-bookings' && (
        <div>
          <h3 style={{ marginBottom: '15px' }}>
            My Room &amp; Stay Bookings ({myBookings.length})
          </h3>
          {myBookings.length === 0 ? (
            <div className="house-card" style={{ padding: '30px', textAlign: 'center' }}>
              <p style={{ color: '#64748b' }}>You haven&apos;t booked any rooms or stays yet.</p>
              <button className="btn-secondary" onClick={() => navigate('/')} style={{ marginTop: '10px' }}>
                Explore Hotels &amp; Homes
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '14px' }}>
              {myBookings.map((b) => (
                <div key={b._id} className="house-card dash-booking-card">
                  <div className="dash-booking-left">
                    <img
                      src={b.house?.images?.[0] || 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600'}
                      alt="Property"
                      className="dash-booking-img"
                    />
                    <div style={{ minWidth: 0 }}>
                      <h4 style={{ margin: 0, fontSize: '16px', overflowWrap: 'anywhere' }}>
                        {b.house?.title || 'Property'}
                      </h4>
                      <p style={{ margin: '3px 0', fontSize: '13px', color: '#64748b', overflowWrap: 'anywhere' }}>
                        {b.house?.address}, {b.house?.city}
                      </p>
                      <p style={{ margin: '3px 0', fontSize: '12px', color: '#334155' }}>
                        📅 {new Date(b.checkIn).toLocaleDateString()} → {new Date(b.checkOut).toLocaleDateString()} ({b.roomsCount || 1} Room, {b.guestsCount || 1} Guests)
                      </p>
                      <p style={{ margin: 0, fontSize: '12px', color: '#2563eb', overflowWrap: 'anywhere' }}>
                        Hotel/Owner: <b>{b.landlord?.name}</b> ({b.landlord?.phone})
                      </p>
                    </div>
                  </div>
                  <div className="dash-booking-right">
                    <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#16a34a', marginBottom: '4px' }}>
                      PKR {b.totalAmount?.toLocaleString()}
                    </div>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        display: 'inline-block',
                        background:
                          b.status === 'confirmed' || b.status === 'tenant_approved'
                            ? '#dcfce7'
                            : b.status === 'declined' || b.status === 'cancelled'
                            ? '#fee2e2'
                            : '#fef9c3',
                        color:
                          b.status === 'confirmed' || b.status === 'tenant_approved'
                            ? '#166534'
                            : b.status === 'declined' || b.status === 'cancelled'
                            ? '#dc2626'
                            : '#854d0e',
                      }}
                    >
                      {b.status === 'pending_hotel'
                        ? 'WAITING FOR HOTEL'
                        : b.status?.replace('_', ' ').toUpperCase()}
                    </span>
                    {b.status === 'pending_hotel' && (
                      <button
                        type="button"
                        onClick={() => handleCancelMyBooking(b._id)}
                        style={{
                          marginTop: '6px',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#dc2626',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          display: 'block',
                          marginLeft: 'auto',
                        }}
                      >
                        Cancel Request
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: My Properties + Owner Analytics */}
      {activeTab === 'my-properties' && (
        <div>
          {myHouses.length > 0 && (
            <div className="dash-analytics-grid">
              <div className="dash-stat-mini" style={{ borderLeft: '4px solid #16a34a' }}>
                <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: '700' }}>
                  🟢 Active Listings
                </div>
                <div style={{ fontSize: '22px', fontWeight: '800', color: '#15803d', marginTop: '2px' }}>
                  {activeListingsCount} / {myHouses.length}
                </div>
              </div>

              <div className="dash-stat-mini" style={{ borderLeft: '4px solid #2563eb' }}>
                <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: '700' }}>
                  👁️ Total Views
                </div>
                <div style={{ fontSize: '22px', fontWeight: '800', color: '#1d4ed8', marginTop: '2px' }}>
                  {totalViews.toLocaleString()}
                </div>
              </div>

              <div className="dash-stat-mini" style={{ borderLeft: '4px solid #ef4444' }}>
                <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: '700' }}>
                  ❤️ Total Saves
                </div>
                <div style={{ fontSize: '22px', fontWeight: '800', color: '#dc2626', marginTop: '2px' }}>
                  {totalSaves.toLocaleString()}
                </div>
              </div>

              <div className="dash-stat-mini" style={{ borderLeft: '4px solid #7c3aed' }}>
                <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: '700' }}>
                  📩 Guest Bookings
                </div>
                <div style={{ fontSize: '22px', fontWeight: '800', color: '#6d28d9', marginTop: '2px' }}>
                  {incomingBookings.length}
                </div>
              </div>
            </div>
          )}

          <div className="dash-section-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>My Listed Properties ({filteredHouses.length})</h3>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[
                  { key: 'all', label: 'All' },
                  { key: 'rent', label: '🏢 Rent' },
                  { key: 'hotel', label: '🏨 Hotels' },
                  { key: 'sale', label: '🏷️ For Sale' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setPropertyFilter(f.key)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      border: propertyFilter === f.key ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: propertyFilter === f.key ? '#eff6ff' : '#fff',
                      color: propertyFilter === f.key ? '#1d4ed8' : '#475569',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <button className="btn-secondary" onClick={() => navigate('/add-house')}>
              + Add New
            </button>
          </div>

          {filteredHouses.length === 0 ? (
            <div className="house-card" style={{ padding: '30px', textAlign: 'center' }}>
              <p style={{ color: '#64748b' }}>No properties found in this category.</p>
              <button className="btn-primary" onClick={() => navigate('/add-house')} style={{ marginTop: '10px' }}>
                List Hotel or Property
              </button>
            </div>
          ) : (
            <div className="dash-houses-grid">
              {filteredHouses.map((house) => {
                const isSale = house.purpose === 'sale';
                const isHotel = !isSale && house.propertyType === 'hotel';
                const isShop = house.propertyType === 'shop';
                const dealStatus = house.dealStatus || 'active';
                const isDealClosed = dealStatus !== 'active';
                const isFeaturedActive = Boolean(
                  house.isFeatured &&
                    house.featuredUntil &&
                    new Date(house.featuredUntil).getTime() > Date.now()
                );

                return (
                  <div
                    key={house._id}
                    className="house-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      overflow: 'hidden',
                      opacity: isDealClosed ? 0.85 : 1,
                      border: isFeaturedActive ? '2px solid #f59e0b' : undefined,
                    }}
                  >
                    <div style={{ position: 'relative' }}>
                      <img
                        src={house.images?.[0] || 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600'}
                        alt={house.title}
                        className="house-img"
                        style={{ width: '100%', objectFit: 'cover' }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          top: '10px',
                          left: '10px',
                          fontSize: '10px',
                          fontWeight: 'bold',
                          padding: '3px 8px',
                          borderRadius: '8px',
                          background: isHotel ? '#7c3aed' : isShop ? '#b45309' : isSale ? '#047857' : '#2563eb',
                          color: '#fff',
                        }}
                      >
                        {isHotel ? '🏨 HOTEL' : isShop ? '🏪 SHOP' : isSale ? '🏷️ FOR SALE' : '🏢 FOR RENT'}
                      </span>

                      {isDealClosed ? (
                        <span
                          style={{
                            position: 'absolute',
                            top: '10px',
                            right: '10px',
                            fontSize: '10px',
                            fontWeight: '800',
                            padding: '3px 8px',
                            borderRadius: '8px',
                            background: dealStatus === 'paused' ? '#475569' : '#dc2626',
                            color: '#fff',
                          }}
                        >
                          {dealStatus === 'rented'
                            ? '✅ RENTED OUT'
                            : dealStatus === 'sold'
                            ? '🏷️ SOLD'
                            : '⏸️ PAUSED'}
                        </span>
                      ) : (
                        isFeaturedActive && (
                          <span
                            style={{
                              position: 'absolute',
                              top: '10px',
                              right: '10px',
                              fontSize: '10px',
                              fontWeight: '800',
                              padding: '3px 8px',
                              borderRadius: '8px',
                              background: '#f59e0b',
                              color: '#fff',
                            }}
                          >
                            ⚡ FEATURED
                          </span>
                        )
                      )}

                      <div className="house-info">
                        <div className="house-price" style={{ color: isSale ? '#047857' : '#0f172a' }}>
                          {isHotel
                            ? `PKR ${(house.pricePerDay || 0).toLocaleString()} / night`
                            : isSale
                            ? `PKR ${formatPKR(house.salePrice)}`
                            : `PKR ${(house.rentPrice || 0).toLocaleString()} / mo`}
                        </div>
                        <div className="house-title">{house.title}</div>
                        <div className="house-city">
                          {house.address}, {house.city}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            gap: '10px',
                            flexWrap: 'wrap',
                            fontSize: '11.5px',
                            color: '#475569',
                            marginTop: '7px',
                            fontWeight: '600',
                            background: '#f8fafc',
                            padding: '6px 8px',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <span>👁️ {house.views || 0}</span>
                          <span>❤️ {house.savesCount || 0}</span>
                          <span>📩 {house.bookingsCount || 0}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {isHotel && (
                        <button
                          type="button"
                          onClick={() => handleToggleHotelAvailability(house)}
                          style={{
                            width: '100%',
                            padding: '8px',
                            borderRadius: '8px',
                            border: house.isAvailable !== false ? '1px solid #86efac' : '1px solid #fecaca',
                            background: house.isAvailable !== false ? '#f0fdf4' : '#fef2f2',
                            color: house.isAvailable !== false ? '#15803d' : '#b91c1c',
                            fontWeight: 'bold',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          {house.isAvailable !== false
                            ? '🟢 Available (Click to Mark Full)'
                            : '🔴 Full (Click to Reopen)'}
                        </button>
                      )}

                      {isDealClosed ? (
                        <button
                          type="button"
                          onClick={() => handleUpdateDealStatus(house._id, 'active')}
                          style={{
                            width: '100%',
                            padding: '8px',
                            borderRadius: '8px',
                            border: '1px solid #86efac',
                            background: '#dcfce7',
                            color: '#15803d',
                            fontWeight: 'bold',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          ▶️ Re-Activate / Publish Again
                        </button>
                      ) : (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {!isHotel && (
                            <button
                              type="button"
                              onClick={() => handleUpdateDealStatus(house._id, isSale ? 'sold' : 'rented')}
                              style={{
                                flex: 1,
                                padding: '7px 6px',
                                borderRadius: '8px',
                                border: '1px solid #bfdbfe',
                                background: '#eff6ff',
                                color: '#1d4ed8',
                                fontWeight: 'bold',
                                fontSize: '11.5px',
                                cursor: 'pointer',
                              }}
                            >
                              {isSale ? '🏷️ Mark Sold' : '✅ Mark Rented'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleUpdateDealStatus(house._id, 'paused')}
                            style={{
                              flex: 1,
                              padding: '7px 6px',
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              background: '#f8fafc',
                              color: '#475569',
                              fontWeight: 'bold',
                              fontSize: '11.5px',
                              cursor: 'pointer',
                            }}
                          >
                            ⏸️ Pause Ad
                          </button>
                        </div>
                      )}

                      {ENABLE_ONLINE_PAYMENT && !isFeaturedActive && (
                        <button
                          type="button"
                          onClick={() => setBoostHouse(house)}
                          style={{
                            width: '100%',
                            padding: '8px',
                            borderRadius: '8px',
                            border: '1px solid #f59e0b',
                            background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                            color: '#92400e',
                            fontWeight: 'bold',
                            fontSize: '12.5px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                          }}
                        >
                          <Rocket size={14} /> Boost Ad to Top (PKR 500)
                        </button>
                      )}

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn-secondary"
                          style={{ flex: 1, padding: '8px', minHeight: '38px' }}
                          onClick={() => navigate(`/house/${house._id}`)}
                        >
                          View
                        </button>
                        <button
                          onClick={() => navigate(`/edit-house/${house._id}`)}
                          style={{
                            background: '#eff6ff',
                            color: '#2563eb',
                            border: '1px solid #bfdbfe',
                            padding: '8px 14px',
                            minHeight: '38px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: 'bold',
                          }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteHouse(house._id)}
                          style={{
                            background: '#fee2e2',
                            color: '#dc2626',
                            border: '1px solid #fca5a5',
                            padding: '8px 14px',
                            minHeight: '38px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: 🏨 ہوٹل / مالک کو موصول ہونے والی بکنگز */}
      {activeTab === 'incoming-bookings' && (
        <div>
          <h3 style={{ marginBottom: '15px' }}>
            🏨 Incoming Guest Bookings ({incomingBookings.length})
          </h3>

          {incomingBookings.length === 0 ? (
            <div className="house-card" style={{ padding: '30px', textAlign: 'center', color: '#64748b' }}>
              No guest booking requests yet.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '14px' }}>
              {incomingBookings.map((b) => {
                const gName = b.guestName || b.tenant?.name || 'Guest';
                const gPhone = b.guestPhone || b.tenant?.phone || '';
                const waUrl = gPhone
                  ? `https://wa.me/${formatWa(gPhone)}?text=${encodeURIComponent(
                      `Assalam-o-Alaikum ${gName}! We received your booking request for "${b.house?.title}" (${new Date(b.checkIn).toLocaleDateString()} to ${new Date(b.checkOut).toLocaleDateString()}) on HouseRent PK.`
                    )}`
                  : '';

                return (
                  <div
                    key={b._id}
                    className="house-card"
                    style={{
                      padding: '18px',
                      borderLeft:
                        b.status === 'confirmed'
                          ? '5px solid #16a34a'
                          : b.status === 'declined'
                          ? '5px solid #dc2626'
                          : '5px solid #2563eb',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h4 style={{ margin: '0 0 4px', fontSize: '17px', color: '#0f172a', overflowWrap: 'anywhere' }}>
                          {b.house?.title || 'Room / Property'}
                        </h4>
                        <div style={{ fontSize: '13.5px', color: '#334155', marginBottom: '4px' }}>
                          👤 Guest: <b>{gName}</b> {gPhone && <>• 📞 <b>{gPhone}</b></>}
                        </div>
                        <div style={{ fontSize: '13px', color: '#475569' }}>
                          📅 <b>{new Date(b.checkIn).toLocaleDateString()}</b> → <b>{new Date(b.checkOut).toLocaleDateString()}</b>{' '}
                          ({b.durationCount || 1} {b.rentType === 'daily' ? 'Night(s)' : b.rentType}) • {b.roomsCount || 1} Room(s) • {b.guestsCount || 1} Guest(s)
                        </div>
                        {b.note && (
                          <div style={{ fontSize: '12.5px', color: '#475569', background: '#f8fafc', padding: '6px 10px', borderRadius: '6px', marginTop: '6px', border: '1px solid #e2e8f0' }}>
                            📝 Note: &ldquo;{b.note}&rdquo;
                          </div>
                        )}
                        <div style={{ fontSize: '13.5px', color: '#16a34a', fontWeight: 'bold', marginTop: '6px' }}>
                          💰 Pay at Property: PKR {(b.totalAmount || b.landlordAmount || 0).toLocaleString()}
                        </div>
                      </div>

                      <span
                        style={{
                          padding: '5px 12px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          textTransform: 'uppercase',
                          background:
                            b.status === 'confirmed'
                              ? '#dcfce7'
                              : b.status === 'declined'
                              ? '#fee2e2'
                              : '#eff6ff',
                          color:
                            b.status === 'confirmed'
                              ? '#15803d'
                              : b.status === 'declined'
                              ? '#b91c1c'
                              : '#1d4ed8',
                        }}
                      >
                        {b.status === 'pending_hotel' ? 'NEW REQUEST' : b.status?.replace('_', ' ')}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
                      {gPhone && (
                        <a
                          href={`tel:${gPhone}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            textDecoration: 'none',
                          }}
                        >
                          <Phone size={14} /> Call Guest
                        </a>
                      )}

                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            background: '#16a34a',
                            color: '#fff',
                            fontWeight: 'bold',
                            fontSize: '13px',
                            textDecoration: 'none',
                          }}
                        >
                          <MessageCircle size={14} /> WhatsApp Guest
                        </a>
                      )}

                      {b.status === 'pending_hotel' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleBookingRespond(b._id, 'confirmed')}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '8px 14px',
                              borderRadius: '8px',
                              border: 'none',
                              background: '#0f172a',
                              color: '#fff',
                              fontWeight: 'bold',
                              fontSize: '13px',
                              cursor: 'pointer',
                            }}
                          >
                            <CheckCircle size={14} color="#4ade80" /> Confirm Booking
                          </button>

                          <button
                            type="button"
                            onClick={() => handleBookingRespond(b._id, 'declined')}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '8px 14px',
                              borderRadius: '8px',
                              border: '1px solid #fecaca',
                              background: '#fee2e2',
                              color: '#dc2626',
                              fontWeight: 'bold',
                              fontSize: '13px',
                              cursor: 'pointer',
                            }}
                          >
                            <XCircle size={14} /> Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* House Boost Payment Modal */}
      {ENABLE_ONLINE_PAYMENT && boostHouse && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.75)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '15px' }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '14px', maxWidth: '470px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#b45309' }}>
              <Rocket size={20} /> Boost Property to Top ⚡
            </h3>
            <p style={{ fontSize: '13px', color: '#475569', marginBottom: '14px' }}>
              Property: <b>{boostHouse.title}</b> ({boostHouse.city})
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
              {[7, 15, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setBoostDays(d)}
                  style={{
                    padding: '10px 6px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    border: boostDays === d ? '2px solid #f59e0b' : '1px solid #cbd5e1',
                    background: boostDays === d ? '#fef3c7' : '#fff',
                    color: boostDays === d ? '#92400e' : '#475569',
                  }}
                >
                  <div>{d} Days</div>
                  <div style={{ fontSize: '12px' }}>PKR {BOOST_PRICES[d]}</div>
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              {['JazzCash', 'EasyPaisa'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBoostMethod(m)}
                  style={{
                    flex: 1,
                    padding: '9px',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    border: boostMethod === m ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    background: boostMethod === m ? '#eff6ff' : '#fff',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
            <div style={{ background: '#eff6ff', padding: '12px', borderRadius: '10px', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#1d4ed8' }}>
                  PAY PKR {BOOST_PRICES[boostDays]} TO {boostMethod.toUpperCase()}
                </div>
                <div style={{ fontSize: '18px', fontWeight: '800', color: '#1e3a8a' }}>
                  {adminPaymentDetails[boostMethod].number}
                </div>
                <div style={{ fontSize: '12px', color: '#334155' }}>
                  Title: <b>{adminPaymentDetails[boostMethod].title}</b>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(adminPaymentDetails[boostMethod].number);
                  setCopiedBoost(true);
                  setTimeout(() => setCopiedBoost(false), 2000);
                }}
                style={{ background: copiedBoost ? '#16a34a' : '#2563eb', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
              >
                {copiedBoost ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <form onSubmit={handleBoostSubmit}>
              <input
                type="text"
                required
                placeholder="Enter Transaction ID (TID)"
                value={boostTid}
                onChange={(e) => setBoostTid(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '12px', boxSizing: 'border-box' }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn-primary" disabled={submittingBoost} style={{ flex: 1, padding: '11px' }}>
                  {submittingBoost ? 'Submitting...' : 'Submit Boost Request 🚀'}
                </button>
                <button type="button" onClick={() => setBoostHouse(null)} style={{ flex: 1, background: '#e2e8f0', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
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

export default Dashboard;