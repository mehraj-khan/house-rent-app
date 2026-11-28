/* eslint-disable */
import { useState, useMemo } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  X, Calendar, Clock, Video, Loader2, Users, MapPin, Sparkles, Tag,
  Building2, Hotel, ChevronLeft, ChevronRight, BedDouble
} from 'lucide-react';
import { uploadToCloudinary } from '../utils/uploadCloudinary';
import { getLiveLocation } from '../utils/getLiveLocation';

const API_URL =
  window.location.hostname === 'localhost'
    ? 'http://localhost:5000'
    : 'https://house-rent-app-ten.vercel.app';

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

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const AddHouse = () => {
  const { currentUser, lang } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialUrlPurpose = searchParams.get('purpose');
  const startAsSale = initialUrlPurpose === 'sale';
  const startAsHotel = initialUrlPurpose === 'hotel';

  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [locating, setLocating] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);

  const now = new Date();
  const todayStr = toYMD(now.getFullYear(), now.getMonth(), now.getDate());

  const [calMonth, setCalMonth] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');

  const [houseData, setHouseData] = useState({
    purpose: startAsSale ? 'sale' : 'rent', // 'rent' | 'sale'
    propertyType: startAsHotel ? 'hotel' : 'house', // 'house' | 'flat' | 'plot' | 'portion' | 'commercial' | 'hotel'
    title: '',
    description: '',
    city: '',
    address: '',
    bedrooms: startAsHotel ? '1' : '',
    bathrooms: startAsHotel ? '1' : '',

    // Rent / Hotel fields
    rentPrice: '',
    pricePerDay: '',
    pricePerYear: '',
    availableFor: startAsHotel ? ['daily'] : ['monthly'],
    suitableFor: 'both',
    isShared: false,
    totalBeds: 2,
    sharedGender: 'boys',
    availableFrom: '',
    availableTo: '',

    // Hotel Calendar & Rooms fields (matches House schema)
    totalRooms: 1,
    blockedDates: [],

    // Sale fields
    salePrice: '',
    areaSize: '',
    areaUnit: 'Marla',
    isNegotiable: true,
    possessionStatus: 'ready',
    installmentAvailable: false,

    videoUrl: '',
    images: [],
    nearLandmark: '',
    utilities: {
      separateMeter: false,
      solarOrUps: false,
      suiGas: false,
      water24x7: false,
      wifi: false,
      parking: false,
    },
  });

  const isSale = houseData.purpose === 'sale';
  const isHotel = !isSale && houseData.propertyType === 'hotel';
  const activeTab = isSale ? 'sale' : isHotel ? 'hotel' : 'rent';
  const isPlotOrCommercial =
    houseData.propertyType === 'plot' || houseData.propertyType === 'commercial';

  // 3 Main Tabs Switcher: Monthly Rent | Hotel / Daily | Sell Property
  const handleTabSwitch = (tab) => {
    if (tab === 'hotel') {
      setHouseData((prev) => ({
        ...prev,
        purpose: 'rent',
        propertyType: 'hotel',
        availableFor: ['daily'],
        isShared: false,
        suitableFor: 'both',
        bedrooms: prev.bedrooms || '1',
        bathrooms: prev.bathrooms || '1',
        totalRooms: prev.totalRooms || 1,
      }));
    } else if (tab === 'sale') {
      setHouseData((prev) => ({
        ...prev,
        purpose: 'sale',
        isShared: false,
        propertyType: prev.propertyType === 'hotel' ? 'house' : prev.propertyType,
      }));
    } else {
      setHouseData((prev) => ({
        ...prev,
        purpose: 'rent',
        propertyType: prev.propertyType === 'hotel' ? 'house' : prev.propertyType,
        availableFor:
          prev.propertyType === 'hotel' || !prev.availableFor?.length
            ? ['monthly']
            : prev.availableFor,
      }));
    }
  };

  // Hotel Calendar Grid Builder
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(calMonth.year, calMonth.month, 1).getDay();
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = toYMD(calMonth.year, calMonth.month, day);
      cells.push({ day, dateStr });
    }
    return cells;
  }, [calMonth]);

  const prevCalMonth = () => {
    setCalMonth((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { year: prev.year, month: prev.month - 1 };
    });
  };

  const nextCalMonth = () => {
    setCalMonth((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { year: prev.year, month: prev.month + 1 };
    });
  };

  const toggleBlockedDate = (dateStr) => {
    if (dateStr < todayStr) return;
    setHouseData((prev) => {
      const exists = prev.blockedDates.includes(dateStr);
      const nextDates = exists
        ? prev.blockedDates.filter((d) => d !== dateStr)
        : [...prev.blockedDates, dateStr].sort();
      return { ...prev, blockedDates: nextDates };
    });
  };

  const handleBlockRange = () => {
    if (!rangeStart || !rangeEnd) {
      alert(lang === 'en' ? 'Select both Start and End dates!' : 'شروع اور اختتام کی تاریخ منتخب کریں!');
      return;
    }
    if (rangeEnd < rangeStart) {
      alert(lang === 'en' ? 'End date must be after Start date.' : 'آخری تاریخ پہلی تاریخ کے بعد ہونی چاہیے۔');
      return;
    }
    const [sy, sm, sd] = rangeStart.split('-').map(Number);
    const [ey, em, ed] = rangeEnd.split('-').map(Number);
    const cursor = new Date(sy, sm - 1, sd);
    const endDate = new Date(ey, em - 1, ed);

    const added = [];
    let safety = 0;
    while (cursor <= endDate && safety < 90) {
      const str = toYMD(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      if (str >= todayStr) added.push(str);
      cursor.setDate(cursor.getDate() + 1);
      safety++;
    }

    setHouseData((prev) => ({
      ...prev,
      blockedDates: Array.from(new Set([...prev.blockedDates, ...added])).sort(),
    }));
    setRangeStart('');
    setRangeEnd('');
  };

  const handleAiDescription = async () => {
    setAiGenerating(true);
    try {
      const res = await axios.post(`${API_URL}/api/ai/generate-description`, houseData);
      if (res.data?.description) {
        setHouseData((prev) => ({ ...prev, description: res.data.description }));
      }
    } catch (err) {
      alert('AI Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setAiGenerating(false);
    }
  };

  const handleLiveLocation = async () => {
    setLocating(true);
    try {
      const { city, area } = await getLiveLocation();
      setHouseData((prev) => ({
        ...prev,
        city: city || prev.city,
        address: area || prev.address,
      }));
    } catch (err) {
      alert(err.message);
    } finally {
      setLocating(false);
    }
  };

  const handleMultipleImages = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploadProgress(10);
    try {
      const uploadedUrls = [];
      for (let i = 0; i < files.length; i++) {
        setUploadProgress(Math.round(((i + 1) / files.length) * 100));
        const url = await uploadToCloudinary(files[i], 'image');
        uploadedUrls.push(url);
      }

      setHouseData((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls],
      }));
    } catch (err) {
      alert('Upload Error: ' + err.message);
    } finally {
      setUploadProgress(null);
    }
  };

  const removeImage = (indexToRemove) => {
    setHouseData((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 60 * 1024 * 1024) {
      alert('Video file is over 60MB! Please paste a YouTube link instead or choose a smaller clip.');
      return;
    }

    setUploadProgress(1);
    try {
      const videoUrl = await uploadToCloudinary(file, 'video', (percent) => {
        setUploadProgress(percent);
      });
      setHouseData((prev) => ({ ...prev, videoUrl }));
      alert('Video uploaded successfully to Cloud! 🎥✅');
    } catch (err) {
      alert('Video Upload Error: ' + err.message);
    } finally {
      setUploadProgress(null);
    }
  };

  const toggleAvailableFor = (type) => {
    setHouseData((prev) => {
      const exists = prev.availableFor.includes(type);
      return {
        ...prev,
        availableFor: exists
          ? prev.availableFor.filter((t) => t !== type)
          : [...prev.availableFor, type],
      };
    });
  };

  const toggleUtility = (key) => {
    setHouseData((prev) => ({
      ...prev,
      utilities: { ...prev.utilities, [key]: !prev.utilities[key] },
    }));
  };

  const splitRentPerPerson =
    !isSale &&
    !isHotel &&
    houseData.isShared &&
    Number(houseData.rentPrice) > 0 &&
    Number(houseData.totalBeds) > 0
      ? Math.round(Number(houseData.rentPrice) / Number(houseData.totalBeds))
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert('Please log in first!');
      navigate('/login');
      return;
    }

    if (houseData.images.length === 0) {
      alert('Please upload at least one property photo!');
      return;
    }

    if (isSale && Number(houseData.salePrice) <= 0) {
      alert('Please enter a valid Demand Price for sale!');
      return;
    }

    if (isHotel && Number(houseData.pricePerDay) <= 0) {
      alert('Please enter your per-night room rate!');
      return;
    }

    if (activeTab === 'rent' && houseData.availableFor.length === 0) {
      alert('Please select at least one Rental Rate option (Daily / Monthly / Yearly).');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API_URL}/api/houses/add`, {
        ...houseData,
        rentPrice: isSale
          ? 0
          : isHotel
          ? Number(houseData.pricePerDay) * 30
          : Number(houseData.rentPrice) || 0,
        pricePerDay: isSale ? 0 : Number(houseData.pricePerDay) || 0,
        pricePerYear: isSale || isHotel ? 0 : Number(houseData.pricePerYear) || 0,
        availableFor: isSale ? [] : isHotel ? ['daily'] : houseData.availableFor,
        salePrice: isSale ? Number(houseData.salePrice) || 0 : 0,
        bedrooms: isPlotOrCommercial ? Number(houseData.bedrooms) || 0 : Number(houseData.bedrooms) || 1,
        bathrooms: isPlotOrCommercial ? Number(houseData.bathrooms) || 0 : Number(houseData.bathrooms) || 1,
        totalBeds: !isSale && !isHotel && houseData.isShared ? Number(houseData.totalBeds) || 2 : 1,
        pricePerPerson: splitRentPerPerson,
        totalRooms: isHotel ? Math.max(1, Number(houseData.totalRooms) || 1) : 1,
        blockedDates: isHotel ? houseData.blockedDates : [],
        owner: currentUser?.id || currentUser?._id,
      });

      alert(
        isSale
          ? 'Property listed for Sale successfully! 🏷️🎉'
          : isHotel
          ? 'Hotel / Room & Availability Calendar published! 🏨🎉'
          : 'Property published successfully to Cloud! 🏠🎉'
      );
      navigate(isSale ? '/buy' : isHotel ? '/hotels' : '/');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ah-wrapper">
      <style>{`
        .ah-wrapper {
          width: 100%;
          max-width: 720px;
          margin: 24px auto 80px;
          padding: 0 16px;
          box-sizing: border-box;
        }
        .ah-wrapper *, .ah-wrapper *::before, .ah-wrapper *::after {
          box-sizing: border-box;
        }
        .ah-card {
          padding: 26px;
          border-radius: 16px;
        }
        .ah-title {
          margin: 0 0 18px;
          font-size: 22px;
          line-height: 1.3;
          color: #0f172a;
        }
        .ah-tabs-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 18px;
          background: #f1f5f9;
          padding: 6px;
          border-radius: 14px;
          border: 1px solid #e2e8f0;
        }
        .ah-tab-btn {
          padding: 11px 10px;
          border-radius: 10px;
          border: none;
          cursor: pointer;
          font-weight: 700;
          font-size: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: all 0.15s ease;
          text-align: center;
        }
        .ah-input {
          width: 100%;
          padding: 11px 12px;
          border-radius: 8px;
          border: 1px solid #cbd5e1;
          font-size: 15px;
          background: #ffffff;
          color: #0f172a;
          outline: none;
        }
        .ah-input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
        }
        .ah-box {
          padding: 15px;
          border-radius: 12px;
          margin-bottom: 14px;
        }
        .ah-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 12px;
        }
        .ah-grid-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }
        .ah-pill-btn {
          padding: 9px 10px;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 700;
          font-size: 13px;
          min-height: 40px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          transition: all 0.15s ease;
        }
        .ah-utilities-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
          gap: 8px;
          margin-bottom: 12px;
        }
        .ah-images-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
          gap: 8px;
          margin-top: 10px;
        }
        .ah-video-frame {
          width: 100%;
          aspect-ratio: 16 / 9;
          border: none;
          border-radius: 8px;
          background: #000;
          display: block;
        }
        .ah-desc-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 8px;
        }
        .ah-submit-btn {
          width: 100%;
          padding: 13px 16px;
          min-height: 48px;
          font-size: 16px;
          font-weight: 700;
          border-radius: 10px;
          cursor: pointer;
        }
        .ah-cal-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 5px;
        }
        .ah-cal-day {
          height: 38px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.1s ease;
        }
        @keyframes ah-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .ah-wrapper .spin {
          animation: ah-spin 1s linear infinite;
        }

        @media (max-width: 560px) {
          .ah-wrapper {
            margin: 14px auto 76px;
            padding: 0 12px;
          }
          .ah-card {
            padding: 16px;
          }
          .ah-title {
            font-size: 18px;
            margin-bottom: 14px;
          }
          .ah-tabs-3 {
            grid-template-columns: 1fr;
          }
          .ah-grid-2 {
            grid-template-columns: 1fr;
            gap: 10px;
          }
          .ah-grid-3 {
            grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
          }
          .ah-pill-btn {
            font-size: 12px;
            padding: 8px 6px;
          }
          .ah-cal-day {
            height: 34px;
            font-size: 12px;
          }
        }
      `}</style>

      <div className="house-card ah-card">
        <h2 className="ah-title">
          {isHotel
            ? (lang === 'en' ? 'Add Hotel / Daily Stay Room 🏨' : 'ہوٹل یا گیسٹ ہاؤس کا کمرہ شامل کریں 🏨')
            : isSale
            ? (lang === 'en' ? 'Sell Property with Video & Cloud Storage 🏷️' : 'پراپرٹی فروخت کے لیے لگائیں 🏷️')
            : (lang === 'en' ? 'List Monthly Rental Property 🏢' : 'ماہانہ کرایہ کے لیے گھر لسٹ کریں 🏢')}
        </h2>

        {/* 3 CLEAN TABS: Monthly Rent | Hotel / Daily Stay | Sell Property */}
        <div className="ah-tabs-3">
          <button
            type="button"
            onClick={() => handleTabSwitch('rent')}
            className="ah-tab-btn"
            style={{
              background: activeTab === 'rent' ? '#2563eb' : 'transparent',
              color: activeTab === 'rent' ? '#ffffff' : '#475569',
              boxShadow: activeTab === 'rent' ? '0 3px 10px rgba(37,99,235,0.28)' : 'none',
            }}
          >
            <Building2 size={16} />
            <span>{lang === 'en' ? 'Monthly Rent' : 'ماہانہ کرایہ'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabSwitch('hotel')}
            className="ah-tab-btn"
            style={{
              background: activeTab === 'hotel' ? '#7c3aed' : 'transparent',
              color: activeTab === 'hotel' ? '#ffffff' : '#475569',
              boxShadow: activeTab === 'hotel' ? '0 3px 10px rgba(124,58,237,0.28)' : 'none',
            }}
          >
            <Hotel size={16} />
            <span>{lang === 'en' ? 'Hotel / Daily Stay' : 'ہوٹل / روزانہ'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabSwitch('sale')}
            className="ah-tab-btn"
            style={{
              background: activeTab === 'sale' ? '#047857' : 'transparent',
              color: activeTab === 'sale' ? '#ffffff' : '#475569',
              boxShadow: activeTab === 'sale' ? '0 3px 10px rgba(4,120,87,0.28)' : 'none',
            }}
          >
            <Tag size={16} />
            <span>{lang === 'en' ? 'Sell Property' : 'فروخت کریں'}</span>
          </button>
        </div>

        {/* Property Type Selector (Hidden in Hotel Tab since Hotel is already selected) */}
        {!isHotel && (
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '6px' }}>
              Property Type:
            </label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { key: 'house', label: '🏡 House' },
                { key: 'flat', label: '🏢 Flat / Apt' },
                { key: 'portion', label: '🚪 Portion' },
                ...(isSale ? [{ key: 'plot', label: '📐 Plot / Land' }] : []),
                { key: 'commercial', label: '🏪 Commercial' },
              ].map((pt) => {
                const active = houseData.propertyType === pt.key;
                return (
                  <button
                    key={pt.key}
                    type="button"
                    onClick={() => setHouseData((prev) => ({ ...prev, propertyType: pt.key }))}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: '700',
                      border: active ? '2px solid #0f172a' : '1px solid #cbd5e1',
                      background: active ? '#0f172a' : '#fff',
                      color: active ? '#fff' : '#475569',
                    }}
                  >
                    {pt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {uploadProgress !== null && (
          <div style={{ background: '#eff6ff', color: '#1e40af', padding: '12px 14px', borderRadius: '10px', marginBottom: '14px', border: '1px solid #bfdbfe' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', fontWeight: 'bold', fontSize: '13px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Loader2 className="spin" size={16} /> Fast Cloud Uploading...
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <div style={{ width: '100%', height: '8px', background: '#dbeafe', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${uploadProgress}%`, height: '100%', background: '#2563eb', transition: 'width 0.2s ease' }} />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder={
              isHotel
                ? 'Hotel & Room Name (e.g. Pearl Inn Hotel — Deluxe AC Room)'
                : isSale
                ? 'Title (e.g. 5 Marla Brand New House in DHA Phase 6)'
                : 'Title (e.g. 2-Bed Luxury Portion / Shared Student Room)'
            }
            required
            value={houseData.title}
            onChange={(e) => setHouseData({ ...houseData, title: e.target.value })}
            className="ah-input"
            style={{ marginBottom: '12px' }}
          />

          {!isHotel && (
            <div className="ah-grid-2">
              <input
                type="text"
                placeholder="Area Size (e.g. 5, 10, 1)"
                required={isSale}
                value={houseData.areaSize}
                onChange={(e) => setHouseData({ ...houseData, areaSize: e.target.value })}
                className="ah-input"
              />
              <select
                value={houseData.areaUnit}
                onChange={(e) => setHouseData({ ...houseData, areaUnit: e.target.value })}
                className="ah-input"
              >
                <option value="Marla">Marla</option>
                <option value="Kanal">Kanal</option>
                <option value="Sq. Ft">Sq. Ft</option>
                <option value="Sq. Yds">Sq. Yds (Gaz)</option>
              </select>
            </div>
          )}

          {/* 1. HOTEL RATE, TOTAL ROOMS & LIVE AVAILABILITY CALENDAR */}
          {isHotel ? (
            <>
              <div className="ah-box" style={{ background: '#f5f3ff', border: '1.5px solid #c4b5fd' }}>
                <div className="ah-grid-2" style={{ marginBottom: '6px' }}>
                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 'bold', color: '#5b21b6', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '6px' }}>
                      <Hotel size={15} /> Per Night Rate (PKR):
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 4500"
                      required
                      min="300"
                      value={houseData.pricePerDay}
                      onChange={(e) => setHouseData({ ...houseData, pricePerDay: e.target.value })}
                      className="ah-input"
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 'bold', color: '#5b21b6', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '6px' }}>
                      <BedDouble size={15} /> Total Similar Rooms:
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={houseData.totalRooms}
                      onChange={(e) => setHouseData({ ...houseData, totalRooms: e.target.value })}
                      className="ah-input"
                    />
                  </div>
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6d28d9' }}>
                  ✅ Guests book directly with 0% online fee &amp; pay at your Hotel reception!
                </p>
              </div>

              {/* LIVE AVAILABILITY & BLOCKED DATES CALENDAR */}
              <div className="ah-box" style={{ background: '#ffffff', border: '1.5px solid #cbd5e1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={16} color="#7c3aed" />
                      {lang === 'en'
                        ? 'Live Availability & Blocked Dates Calendar'
                        : 'لائیو دستیابی اور بُک شدہ تاریخوں کا کیلنڈر'}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {lang === 'en'
                        ? 'Tap any date to mark it Occupied / Blocked (red) or Available (green).'
                        : 'جس تاریخ کو کمرہ بُک یا بند ہو اس پر کلک کر کے لال (Blocked) کر دیں۔'}
                    </div>
                  </div>
                  {houseData.blockedDates.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHouseData((prev) => ({ ...prev, blockedDates: [] }))}
                      style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', padding: '5px 10px', borderRadius: '8px', fontSize: '11.5px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                      Clear All ({houseData.blockedDates.length})
                    </button>
                  )}
                </div>

                {/* Month Navigation */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '8px 10px', borderRadius: '10px', marginBottom: '10px', border: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={prevCalMonth}
                    style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <strong style={{ fontSize: '14px', color: '#0f172a' }}>
                    {MONTH_NAMES[calMonth.month]} {calMonth.year}
                  </strong>
                  <button
                    type="button"
                    onClick={nextCalMonth}
                    style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                {/* Week Day Headers */}
                <div className="ah-cal-grid" style={{ marginBottom: '6px' }}>
                  {WEEK_DAYS.map((wd) => (
                    <div key={wd} style={{ textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#64748b' }}>
                      {wd}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="ah-cal-grid">
                  {calendarCells.map((cell, idx) => {
                    if (!cell) return <div key={`empty-${idx}`} />;
                    const isPast = cell.dateStr < todayStr;
                    const isBlocked = houseData.blockedDates.includes(cell.dateStr);
                    const isToday = cell.dateStr === todayStr;

                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        disabled={isPast}
                        onClick={() => toggleBlockedDate(cell.dateStr)}
                        title={
                          isPast
                            ? 'Past date'
                            : isBlocked
                            ? `${cell.dateStr} — Blocked / Occupied (Click to make Available)`
                            : `${cell.dateStr} — Available (Click to Block)`
                        }
                        className="ah-cal-day"
                        style={{
                          cursor: isPast ? 'not-allowed' : 'pointer',
                          border: isToday ? '2px solid #7c3aed' : isBlocked ? '1.5px solid #ef4444' : '1px solid #bbf7d0',
                          background: isPast
                            ? '#f1f5f9'
                            : isBlocked
                            ? '#fee2e2'
                            : '#f0fdf4',
                          color: isPast
                            ? '#94a3b8'
                            : isBlocked
                            ? '#b91c1c'
                            : '#15803d',
                          textDecoration: isBlocked ? 'line-through' : 'none',
                        }}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '10px', fontSize: '11.5px', fontWeight: '600', color: '#475569' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#f0fdf4', border: '1px solid #86efac', display: 'inline-block' }} />
                    Available (خالی ہے)
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#fee2e2', border: '1px solid #ef4444', display: 'inline-block' }} />
                    Blocked / Guest Staying (بُک / بند ہے)
                  </span>
                </div>

                {/* Quick Range Blocker */}
                <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1' }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Quick Block Date Range (ایک ساتھ کئی دن بند کریں):
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      type="date"
                      min={todayStr}
                      value={rangeStart}
                      onChange={(e) => setRangeStart(e.target.value)}
                      className="ah-input"
                      style={{ flex: '1 1 130px', padding: '7px 9px', fontSize: '13px' }}
                    />
                    <span style={{ fontSize: '12px', color: '#64748b' }}>to</span>
                    <input
                      type="date"
                      min={rangeStart || todayStr}
                      value={rangeEnd}
                      onChange={(e) => setRangeEnd(e.target.value)}
                      className="ah-input"
                      style={{ flex: '1 1 130px', padding: '7px 9px', fontSize: '13px' }}
                    />
                    <button
                      type="button"
                      onClick={handleBlockRange}
                      style={{ background: '#0f172a', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Block Dates
                    </button>
                  </div>
                </div>

                {/* Blocked Dates Tags */}
                {houseData.blockedDates.length > 0 && (
                  <div style={{ marginTop: '10px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {houseData.blockedDates.slice(0, 14).map((d) => (
                      <span
                        key={d}
                        onClick={() => toggleBlockedDate(d)}
                        style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '999px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        {d} <X size={11} />
                      </span>
                    ))}
                    {houseData.blockedDates.length > 14 && (
                      <span style={{ fontSize: '11px', color: '#64748b', alignSelf: 'center' }}>
                        +{houseData.blockedDates.length - 14} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : isSale ? (
            /* 2. SALE MODE BOX */
            <div className="ah-box" style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#065f46', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                <Tag size={16} /> Sale Price &amp; Ownership Details:
              </label>

              <input
                type="number"
                placeholder="Total Demand Price (PKR) e.g. 25000000"
                required
                min="10000"
                value={houseData.salePrice}
                onChange={(e) => setHouseData({ ...houseData, salePrice: e.target.value })}
                className="ah-input"
                style={{ marginBottom: '8px', borderColor: '#6ee7b7' }}
              />

              {Number(houseData.salePrice) > 0 && (
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#047857', marginBottom: '12px' }}>
                  💡 Display Price: PKR {formatPKR(houseData.salePrice)}
                </div>
              )}

              <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#065f46', display: 'block', marginBottom: '6px' }}>
                Possession Status:
              </label>
              <div className="ah-grid-3" style={{ marginBottom: '12px' }}>
                {[
                  { value: 'ready', label: '✅ Ready' },
                  { value: 'under_construction', label: '🏗️ Under Const.' },
                  { value: 'file', label: '📄 Plot File' },
                ].map((pos) => {
                  const active = houseData.possessionStatus === pos.value;
                  return (
                    <button
                      key={pos.value}
                      type="button"
                      onClick={() => setHouseData({ ...houseData, possessionStatus: pos.value })}
                      className="ah-pill-btn"
                      style={{
                        border: active ? '2px solid #047857' : '1px solid #cbd5e1',
                        background: active ? '#d1fae5' : '#fff',
                        color: active ? '#065f46' : '#475569',
                      }}
                    >
                      {pos.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600', color: '#065f46', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={houseData.isNegotiable}
                    onChange={(e) => setHouseData({ ...houseData, isNegotiable: e.target.checked })}
                  />
                  Price is Negotiable
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600', color: '#065f46', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={houseData.installmentAvailable}
                    onChange={(e) => setHouseData({ ...houseData, installmentAvailable: e.target.checked })}
                  />
                  Installments Available
                </label>
              </div>
            </div>
          ) : (
            /* 3. RENT MODE BOXES */
            <>
              <div className="ah-box" style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#1e40af', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                  <Clock size={16} style={{ flexShrink: 0 }} /> When is this space available?
                </label>

                <div className="ah-grid-2" style={{ marginBottom: 0 }}>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>AVAILABLE FROM:</label>
                    <input
                      type="date"
                      min={todayStr}
                      value={houseData.availableFrom}
                      onChange={(e) => setHouseData({ ...houseData, availableFrom: e.target.value })}
                      className="ah-input"
                      style={{ padding: '9px 10px' }}
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>AVAILABLE TO (Optional):</label>
                    <input
                      type="date"
                      min={houseData.availableFrom || todayStr}
                      value={houseData.availableTo}
                      onChange={(e) => setHouseData({ ...houseData, availableTo: e.target.value })}
                      className="ah-input"
                      style={{ padding: '9px 10px' }}
                    />
                  </div>
                </div>
              </div>

              <div className="ah-box" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                  <Calendar size={15} /> Rental Rates:
                </label>

                <div className="ah-grid-3" style={{ marginBottom: '10px' }}>
                  {['daily', 'monthly', 'yearly'].map((type) => {
                    const selected = houseData.availableFor.includes(type);
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => toggleAvailableFor(type)}
                        className="ah-pill-btn"
                        style={{
                          border: selected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          background: selected ? '#eff6ff' : '#fff',
                          color: selected ? '#2563eb' : '#64748b',
                          textTransform: 'capitalize',
                        }}
                      >
                        ✓ {type}
                      </button>
                    );
                  })}
                </div>

                {houseData.availableFor.includes('daily') && (
                  <input
                    type="number"
                    placeholder="Daily Rate (PKR/night)"
                    required
                    value={houseData.pricePerDay}
                    onChange={(e) => setHouseData({ ...houseData, pricePerDay: e.target.value })}
                    className="ah-input"
                    style={{ marginBottom: '8px' }}
                  />
                )}
                {houseData.availableFor.includes('monthly') && (
                  <input
                    type="number"
                    placeholder="Monthly Rent (PKR/month)"
                    required
                    value={houseData.rentPrice}
                    onChange={(e) => setHouseData({ ...houseData, rentPrice: e.target.value })}
                    className="ah-input"
                    style={{ marginBottom: '8px' }}
                  />
                )}
                {houseData.availableFor.includes('yearly') && (
                  <input
                    type="number"
                    placeholder="Yearly Total in PKR (Optional)"
                    value={houseData.pricePerYear}
                    onChange={(e) => setHouseData({ ...houseData, pricePerYear: e.target.value })}
                    className="ah-input"
                  />
                )}
              </div>

              <div className="ah-grid-3" style={{ marginBottom: '14px' }}>
                {['family', 'bachelors', 'both'].map((s) => {
                  const active = houseData.suitableFor === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setHouseData({ ...houseData, suitableFor: s })}
                      className="ah-pill-btn"
                      style={{
                        border: active ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: active ? '#eff6ff' : '#fff',
                        color: active ? '#2563eb' : '#64748b',
                      }}
                    >
                      {s === 'family' ? '👨‍👩‍👧‍👦 Family' : s === 'bachelors' ? '👤 Bachelors' : '🤝 Both'}
                    </button>
                  );
                })}
              </div>

              <div
                className="ah-box"
                style={{
                  background: houseData.isShared ? '#f0fdf4' : '#f8fafc',
                  border: houseData.isShared ? '1.5px solid #22c55e' : '1px solid #cbd5e1',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', color: '#0f172a', lineHeight: '1.4' }}>
                  <input
                    type="checkbox"
                    checked={houseData.isShared}
                    onChange={(e) =>
                      setHouseData((prev) => ({
                        ...prev,
                        isShared: e.target.checked,
                        suitableFor: e.target.checked && prev.suitableFor === 'family' ? 'bachelors' : prev.suitableFor,
                      }))
                    }
                    style={{ width: '18px', height: '18px', marginTop: '2px', flexShrink: 0, cursor: 'pointer' }}
                  />
                  <Users size={18} color="#16a34a" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    {lang === 'en'
                      ? '🎓 Allow Shared Room / Hostel / Roommates (Split Rent)'
                      : '🎓 مشترکہ کمرہ / ہاسٹل / روم میٹ (Split Rent) کی اجازت دیں'}
                  </span>
                </label>

                {houseData.isShared && (
                  <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #bbf7d0' }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#166534', display: 'block', marginBottom: '6px' }}>
                      Sharing Preference:
                    </label>
                    <div className="ah-grid-3" style={{ marginBottom: '12px' }}>
                      {[
                        { value: 'boys', label: '👨 Boys / Male' },
                        { value: 'girls', label: '👩 Girls / Female' },
                        { value: 'any', label: '🤝 Anyone' },
                      ].map((g) => {
                        const active = houseData.sharedGender === g.value;
                        return (
                          <button
                            key={g.value}
                            type="button"
                            onClick={() => setHouseData({ ...houseData, sharedGender: g.value })}
                            className="ah-pill-btn"
                            style={{
                              border: active ? '2px solid #16a34a' : '1px solid #cbd5e1',
                              background: active ? '#dcfce7' : '#fff',
                              color: active ? '#15803d' : '#64748b',
                            }}
                          >
                            {g.label}
                          </button>
                        );
                      })}
                    </div>

                    <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#166534', display: 'block', marginBottom: '6px' }}>
                      Split Rent Between (Total Persons):
                    </label>
                    <input
                      type="number"
                      min="2"
                      max="10"
                      value={houseData.totalBeds}
                      onChange={(e) => setHouseData({ ...houseData, totalBeds: e.target.value })}
                      className="ah-input"
                      style={{ borderColor: '#86efac' }}
                    />

                    {splitRentPerPerson > 0 && (
                      <div style={{ marginTop: '10px', background: '#dcfce7', color: '#14532d', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', lineHeight: '1.4' }}>
                        💡 Auto Split Rent: PKR {splitRentPerPerson.toLocaleString()} / person per month ({houseData.totalBeds} roommates)
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Live Location */}
          <button
            type="button"
            onClick={handleLiveLocation}
            disabled={locating}
            style={{
              width: '100%', padding: '11px 12px', marginBottom: '12px', borderRadius: '8px',
              border: '1.5px solid #2563eb', background: '#eff6ff', color: '#1d4ed8',
              fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', display: 'flex',
              alignItems: 'center', justifyContent: 'center', gap: '6px', minHeight: '42px', textAlign: 'center',
            }}
          >
            <MapPin size={16} style={{ flexShrink: 0 }} />
            <span>{locating ? 'Detecting Live Location...' : '📍 Use My Live Location (Auto-Fill City & Address)'}</span>
          </button>

          {/* City & Address */}
          <div className="ah-grid-2">
            <input
              type="text"
              placeholder="City (e.g. Murree, Lahore, Swat)"
              required
              value={houseData.city}
              onChange={(e) => setHouseData({ ...houseData, city: e.target.value })}
              className="ah-input"
            />
            <input
              type="text"
              placeholder="Address / Mall Road / Sector"
              required
              value={houseData.address}
              onChange={(e) => setHouseData({ ...houseData, address: e.target.value })}
              className="ah-input"
            />
          </div>

          {/* Bedrooms & Bathrooms */}
          {!isPlotOrCommercial && (
            <div className="ah-grid-2">
              <input
                type="number"
                placeholder={isHotel ? 'Beds in Room (e.g. 1 or 2)' : 'Bedrooms'}
                required
                value={houseData.bedrooms}
                onChange={(e) => setHouseData({ ...houseData, bedrooms: e.target.value })}
                className="ah-input"
              />
              <input
                type="number"
                placeholder="Bathrooms"
                required
                value={houseData.bathrooms}
                onChange={(e) => setHouseData({ ...houseData, bathrooms: e.target.value })}
                className="ah-input"
              />
            </div>
          )}

          {/* Photos Upload */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '6px' }}>
              Photos (Fast Cloud Upload):
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleMultipleImages}
              disabled={uploadProgress !== null}
              style={{ padding: '10px', border: '1.5px dashed #2563eb', background: '#eff6ff', width: '100%', borderRadius: '8px', cursor: 'pointer', fontSize: '14px' }}
            />

            {houseData.images.length > 0 && (
              <div className="ah-images-grid">
                {houseData.images.map((img, index) => (
                  <div key={index} style={{ position: 'relative' }}>
                    <img src={img} alt={`Preview ${index}`} style={{ width: '100%', height: '76px', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label="Remove image"
                      style={{ position: 'absolute', top: '4px', right: '4px', background: 'rgba(220, 38, 38, 0.9)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Utilities */}
          <div className="ah-box" style={{ background: '#f8fafc', border: '1px solid #cbd5e1' }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#0f172a', display: 'block', marginBottom: '10px', lineHeight: '1.4' }}>
              ⚡ Utilities &amp; Facilities:
            </label>

            <div className="ah-utilities-grid">
              {[
                { key: 'separateMeter', label: isHotel ? '❄️ AC / Heating' : '⚡ Separate Bijli Meter' },
                { key: 'solarOrUps', label: '☀️ Solar / UPS / Generator' },
                { key: 'suiGas', label: '🔥 Hot Water / Gas' },
                { key: 'water24x7', label: '💧 24/7 Water Supply' },
                { key: 'wifi', label: '📶 Free Fast WiFi' },
                { key: 'parking', label: '🚗 Free Car Parking' },
              ].map((u) => {
                const active = houseData.utilities[u.key];
                return (
                  <button
                    key={u.key}
                    type="button"
                    onClick={() => toggleUtility(u.key)}
                    style={{
                      padding: '10px 10px', minHeight: '40px', borderRadius: '8px', cursor: 'pointer',
                      fontSize: '13px', fontWeight: '600', textAlign: 'left',
                      border: active ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: active ? '#eff6ff' : '#ffffff',
                      color: active ? '#1d4ed8' : '#475569',
                    }}
                  >
                    {active ? '✅ ' : ''}{u.label}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="📍 Nearby Landmark (e.g. 2 min walk from Mall Road)"
              value={houseData.nearLandmark}
              onChange={(e) => setHouseData({ ...houseData, nearLandmark: e.target.value })}
              className="ah-input"
            />
          </div>

          {/* Video Walkthrough */}
          <div className="ah-box" style={{ background: '#fef2f2', border: '1.5px dashed #f87171', marginBottom: '16px' }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px', lineHeight: '1.4' }}>
              <Video size={18} color="#dc2626" style={{ flexShrink: 0 }} />
              <span>Video Tour (Optional — File OR YouTube Link):</span>
            </label>

            {houseData.videoUrl ? (
              <div style={{ marginTop: '10px', position: 'relative', background: '#000', borderRadius: '10px', padding: '10px' }}>
                <p style={{ color: '#fff', fontSize: '12px', margin: '0 0 8px' }}>Selected Video Preview:</p>
                {houseData.videoUrl.includes('youtu') ? (
                  <iframe
                    title="Property video preview"
                    allowFullScreen
                    src={
                      houseData.videoUrl.includes('youtu.be')
                        ? `https://www.youtube.com/embed/${houseData.videoUrl.split('/').pop().split('?')[0]}`
                        : houseData.videoUrl.includes('shorts')
                        ? `https://www.youtube.com/embed/${houseData.videoUrl.split('shorts/')[1]?.split('?')[0]}`
                        : `https://www.youtube.com/embed/${houseData.videoUrl.split('watch?v=')[1]?.split('&')[0]}`
                    }
                    className="ah-video-frame"
                  />
                ) : (
                  <video src={houseData.videoUrl} controls className="ah-video-frame" />
                )}

                <button
                  type="button"
                  onClick={() => setHouseData({ ...houseData, videoUrl: '' })}
                  style={{ width: '100%', marginTop: '8px', padding: '10px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <X size={15} /> Remove Video
                </button>
              </div>
            ) : (
              <div>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                  disabled={uploadProgress !== null}
                  style={{ padding: '10px', background: '#ffffff', width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer', fontSize: '14px' }}
                />

                <div style={{ margin: '12px 0 8px', fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'center' }}>
                  <span style={{ flex: 1, height: '1px', background: '#cbd5e1' }} />
                  <span>OR PASTE VIDEO LINK (YouTube / Shorts)</span>
                  <span style={{ flex: 1, height: '1px', background: '#cbd5e1' }} />
                </div>

                <input
                  type="text"
                  placeholder="https://youtu.be/... or ..."
                  value={houseData.videoUrl}
                  onChange={(e) => setHouseData({ ...houseData, videoUrl: e.target.value })}
                  className="ah-input"
                />
              </div>
            )}
          </div>

          {/* Description + AI */}
          <div className="ah-desc-header">
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Description:</label>
            <button
              type="button"
              onClick={handleAiDescription}
              disabled={aiGenerating}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'linear-gradient(135deg, #7c3aed, #2563eb)', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              {aiGenerating ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
              {aiGenerating ? 'Writing...' : '✨ Write Description with AI'}
            </button>
          </div>

          <textarea
            placeholder="Description..."
            rows="3"
            required
            value={houseData.description}
            onChange={(e) => setHouseData({ ...houseData, description: e.target.value })}
            className="ah-input"
            style={{ marginBottom: '16px', resize: 'vertical' }}
          />

          <button
            type="submit"
            className="btn-primary ah-submit-btn"
            disabled={loading || uploadProgress !== null}
            style={
              isSale
                ? { background: '#047857', borderColor: '#047857' }
                : isHotel
                ? { background: '#7c3aed', borderColor: '#7c3aed' }
                : {}
            }
          >
            {loading
              ? 'Publishing...'
              : isHotel
              ? 'Publish Hotel / Room & Calendar 🏨'
              : isSale
              ? 'Publish Property For Sale 🏷️'
              : 'Publish Rental Property 🏠'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddHouse;