/* eslint-disable */
import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Image as ImageIcon, X, Loader2, ArrowLeft, Video, Calendar, Clock,
  Users, MapPin, Tag, Building2, Hotel, ChevronLeft, ChevronRight, BedDouble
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

const EditHouse = () => {
  const { id } = useParams();
  const { currentUser, lang } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [locating, setLocating] = useState(false);

  const now = new Date();
  const todayStr = toYMD(now.getFullYear(), now.getMonth(), now.getDate());
  const [calMonth, setCalMonth] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');

  const [houseData, setHouseData] = useState({
    purpose: 'rent',
    propertyType: 'house',
    title: '',
    description: '',
    city: '',
    address: '',
    bedrooms: '',
    bathrooms: '',
    rentPrice: '',
    pricePerDay: '',
    pricePerYear: '',
    availableFor: ['monthly'],
    suitableFor: 'both',
    isShared: false,
    totalBeds: 2,
    sharedGender: 'boys',
    availableFrom: '',
    availableTo: '',
    totalRooms: 1,
    isAvailable: true,
    blockedDates: [],
    salePrice: '',
    areaSize: '',
    areaUnit: 'Marla',
    isNegotiable: true,
    possessionStatus: 'ready',
    installmentAvailable: false,
    images: [],
    videoUrl: '',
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

  const currentUserId = currentUser?.id || currentUser?._id;
  const isAdminUser = currentUser?.role === 'admin';

  useEffect(() => {
    const fetchExistingData = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/houses/${id}`);
        const house = res.data;

        const houseOwnerId = house.owner?._id || house.owner;
        if (
          !isAdminUser &&
          houseOwnerId &&
          currentUserId &&
          String(houseOwnerId) !== String(currentUserId)
        ) {
          alert(
            lang === 'en'
              ? 'You are not allowed to edit this property!'
              : 'آپ اس پراپرٹی کو تبدیل نہیں کر سکتے!'
          );
          navigate('/');
          return;
        }

        setHouseData({
          purpose: house.purpose || 'rent',
          propertyType: house.propertyType || 'house',
          title: house.title || '',
          description: house.description || '',
          rentPrice: house.rentPrice || '',
          pricePerDay: house.pricePerDay || '',
          pricePerYear: house.pricePerYear || '',
          availableFor: house.availableFor?.length
            ? house.availableFor
            : house.propertyType === 'hotel'
            ? ['daily']
            : ['monthly'],
          suitableFor: house.suitableFor || 'both',
          isShared: Boolean(house.isShared),
          totalBeds: house.totalBeds || 2,
          sharedGender: house.sharedGender || 'boys',
          availableFrom: house.availableFrom
            ? new Date(house.availableFrom).toISOString().split('T')[0]
            : '',
          availableTo: house.availableTo
            ? new Date(house.availableTo).toISOString().split('T')[0]
            : '',
          totalRooms: house.totalRooms || 1,
          isAvailable: house.isAvailable !== false,
          blockedDates: Array.isArray(house.blockedDates) ? house.blockedDates : [],
          salePrice: house.salePrice || '',
          areaSize: house.areaSize || '',
          areaUnit: house.areaUnit || 'Marla',
          isNegotiable: house.isNegotiable !== undefined ? Boolean(house.isNegotiable) : true,
          possessionStatus: house.possessionStatus || 'ready',
          installmentAvailable: Boolean(house.installmentAvailable),
          city: house.city || '',
          address: house.address || '',
          bedrooms: house.bedrooms ?? '',
          bathrooms: house.bathrooms ?? '',
          images: house.images || [],
          videoUrl: house.videoUrl || '',
          nearLandmark: house.nearLandmark || '',
          utilities: {
            separateMeter: Boolean(house.utilities?.separateMeter),
            solarOrUps: Boolean(house.utilities?.solarOrUps),
            suiGas: Boolean(house.utilities?.suiGas),
            water24x7: Boolean(house.utilities?.water24x7),
            wifi: Boolean(house.utilities?.wifi),
            parking: Boolean(house.utilities?.parking),
          },
        });
      } catch (err) {
        console.error(err);
      } finally {
        setFetching(false);
      }
    };

    fetchExistingData();
  }, [id, currentUserId, isAdminUser]);

  const isSale = houseData.purpose === 'sale';
  const isHotel = !isSale && houseData.propertyType === 'hotel';
  const isShop = houseData.propertyType === 'shop';
  const isPlot = houseData.propertyType === 'plot';
  const activeTab = isSale ? 'sale' : isHotel ? 'hotel' : 'rent';
  const isPlotOrCommercial =
    houseData.propertyType === 'plot' ||
    houseData.propertyType === 'commercial' ||
    houseData.propertyType === 'shop';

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
        propertyType:
          prev.propertyType === 'hotel' || prev.propertyType === 'plot'
            ? 'house'
            : prev.propertyType,
        availableFor:
          prev.propertyType === 'hotel' || !prev.availableFor?.length
            ? ['monthly']
            : prev.availableFor,
      }));
    }
  };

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
      alert('Video file is over 60MB! Please compress it via WhatsApp or select a smaller video.');
      return;
    }

    setUploadProgress(1);
    try {
      const videoUrl = await uploadToCloudinary(file, 'video', (percent) => {
        setUploadProgress(percent);
      });
      setHouseData((prev) => ({ ...prev, videoUrl }));
      alert('New video uploaded to Cloud successfully! 🎥✅');
    } catch (err) {
      alert('Video Upload Error: ' + err.message);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleRemoveVideo = () => {
    if (
      window.confirm(
        lang === 'en'
          ? 'Are you sure you want to remove the video tour?'
          : 'کیا آپ واقعی ویڈیو ٹور ڈیلیٹ کرنا چاہتے ہیں؟'
      )
    ) {
      setHouseData((prev) => ({ ...prev, videoUrl: '' }));
    }
  };

  const toggleAvailableFor = (type) => {
    setHouseData((prev) => {
      const exists = prev.availableFor.includes(type);
      return {
        ...prev,
        availableFor: exists ? prev.availableFor.filter((t) => t !== type) : [...prev.availableFor, type],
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
    !isPlotOrCommercial &&
    houseData.isShared &&
    Number(houseData.rentPrice) > 0 &&
    Number(houseData.totalBeds) > 0
      ? Math.round(Number(houseData.rentPrice) / Number(houseData.totalBeds))
      : 0;

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (isSale && Number(houseData.salePrice) <= 0) {
      alert('Please enter a valid Sale Demand Price!');
      return;
    }
    if (isHotel && Number(houseData.pricePerDay) <= 0) {
      alert('Please enter a valid Per Night Room Rate!');
      return;
    }
    if (activeTab === 'rent' && houseData.availableFor.length === 0) {
      alert('Please select at least one Rental Rate option (Monthly / Daily / Yearly).');
      return;
    }
    setLoading(true);

    try {
      await axios.put(`${API_URL}/api/houses/${id}`, {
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
        bedrooms: isPlotOrCommercial ? 0 : Number(houseData.bedrooms) || 1,
        bathrooms: isPlotOrCommercial ? 0 : Number(houseData.bathrooms) || 1,
        isShared: !isSale && !isHotel && !isPlotOrCommercial ? Boolean(houseData.isShared) : false,
        totalBeds:
          !isSale && !isHotel && !isPlotOrCommercial && houseData.isShared
            ? Number(houseData.totalBeds) || 2
            : 1,
        pricePerPerson: splitRentPerPerson,
        totalRooms: isHotel ? Math.max(1, Number(houseData.totalRooms) || 1) : 1,
        isAvailable: isHotel ? Boolean(houseData.isAvailable) : true,
        blockedDates: isHotel ? houseData.blockedDates : [],
        userId: currentUserId,
        videoUrl: houseData.videoUrl,
      });

      alert(
        lang === 'en'
          ? 'Property updated successfully! ✏️'
          : 'پراپرٹی کی تفصیلات کامیابی سے تبدیل ہو گئیں! ✏️'
      );
      navigate(`/house/${id}`);
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="container" style={{ textAlign: 'center', marginTop: '50px' }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="eh-wrapper">
      <style>{`
        .eh-wrapper {
          width: 100%;
          max-width: 700px;
          margin: 24px auto 80px;
          padding: 0 16px;
          box-sizing: border-box;
        }
        .eh-wrapper *, .eh-wrapper *::before, .eh-wrapper *::after {
          box-sizing: border-box;
        }
        .eh-card {
          padding: 26px;
          border-radius: 16px;
        }
        .eh-input {
          width: 100%;
          padding: 10px 12px;
          border-radius: 8px;
          border: 1px solid #cbd5e1;
          font-size: 15px;
          background: #ffffff;
          color: #0f172a;
          outline: none;
        }
        .eh-input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
        }
        .eh-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-bottom: 12px;
        }
        .eh-cal-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 5px;
        }
        .eh-cal-day {
          height: 36px;
          border-radius: 8px;
          font-size: 12.5px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .eh-tabs-3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 16px;
          background: #f1f5f9;
          padding: 6px;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
        }
        @keyframes eh-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .eh-wrapper .spin {
          animation: eh-spin 1s linear infinite;
        }
        @media (max-width: 540px) {
          .eh-wrapper {
            margin: 14px auto 76px;
            padding: 0 12px;
          }
          .eh-card {
            padding: 16px;
          }
          .eh-tabs-3 {
            grid-template-columns: 1fr;
          }
          .eh-grid-2 {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <button
        onClick={() => navigate(-1)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: 'none',
          border: 'none',
          color: '#2563eb',
          cursor: 'pointer',
          fontWeight: 'bold',
          marginBottom: '15px',
        }}
      >
        <ArrowLeft size={18} /> {lang === 'en' ? 'Cancel & Go Back' : 'منسوخ کریں اور واپس جائیں'}
      </button>

      <div className="house-card eh-card">
        <h2 style={{ marginBottom: '16px', marginTop: 0 }}>
          {isHotel
            ? lang === 'en'
              ? 'Edit Hotel Room & Calendar 🏨'
              : 'ہوٹل کا کمرہ اور کیلنڈر تبدیل کریں 🏨'
            : isShop
            ? lang === 'en'
              ? 'Edit Shop Details 🏪'
              : 'دکان کی تفصیلات تبدیل کریں 🏪'
            : lang === 'en'
            ? 'Edit Property & Video ✏️'
            : 'پراپرٹی اور ویڈیو کی تفصیلات تبدیل کریں ✏️'}
        </h2>

        {/* 3 Clean Tabs */}
        <div className="eh-tabs-3">
          <button
            type="button"
            onClick={() => handleTabSwitch('rent')}
            style={{
              padding: '10px 8px',
              borderRadius: '9px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              background: activeTab === 'rent' ? '#2563eb' : 'transparent',
              color: activeTab === 'rent' ? '#fff' : '#475569',
            }}
          >
            <Building2 size={15} /> Rent Out
          </button>

          <button
            type="button"
            onClick={() => handleTabSwitch('hotel')}
            style={{
              padding: '10px 8px',
              borderRadius: '9px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              background: activeTab === 'hotel' ? '#7c3aed' : 'transparent',
              color: activeTab === 'hotel' ? '#fff' : '#475569',
            }}
          >
            <Hotel size={15} /> Hotel / Daily
          </button>

          <button
            type="button"
            onClick={() => handleTabSwitch('sale')}
            style={{
              padding: '10px 8px',
              borderRadius: '9px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              background: activeTab === 'sale' ? '#047857' : 'transparent',
              color: activeTab === 'sale' ? '#fff' : '#475569',
            }}
          >
            <Tag size={15} /> Sell Property
          </button>
        </div>

        {/* Property Type (Hidden for Hotel tab) */}
        {!isHotel && (
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '6px' }}>
              Property Type:
            </label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { key: 'house', label: '🏡 House' },
                { key: 'flat', label: '🏢 Flat' },
                { key: 'portion', label: '🚪 Portion' },
                { key: 'shop', label: '🏪 Shop' },
                ...(isSale ? [{ key: 'plot', label: '📐 Plot' }] : []),
                { key: 'commercial', label: '🏬 Commercial' },
              ].map((pt) => {
                const active = houseData.propertyType === pt.key;
                return (
                  <button
                    key={pt.key}
                    type="button"
                    onClick={() => setHouseData({ ...houseData, propertyType: pt.key })}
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
          <div style={{ background: '#eff6ff', color: '#1e40af', padding: '12px', borderRadius: '8px', marginBottom: '15px', border: '1px solid #bfdbfe' }}>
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

        <form onSubmit={handleUpdate}>
          <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>
            Title:
          </label>
          <input
            type="text"
            required
            value={houseData.title}
            onChange={(e) => setHouseData({ ...houseData, title: e.target.value })}
            className="eh-input"
            style={{ marginBottom: '12px' }}
          />

          {!isHotel && (
            <div className="eh-grid-2">
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>
                  {isShop ? 'Shop Size:' : 'Area Size:'}
                </label>
                <input
                  type="text"
                  placeholder={isShop ? 'e.g. 200, 10x15, 2' : 'e.g. 5, 10, 1'}
                  required={isSale || isShop || isPlot}
                  value={houseData.areaSize}
                  onChange={(e) => setHouseData({ ...houseData, areaSize: e.target.value })}
                  className="eh-input"
                />
              </div>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Unit:
                </label>
                <select
                  value={houseData.areaUnit}
                  onChange={(e) => setHouseData({ ...houseData, areaUnit: e.target.value })}
                  className="eh-input"
                >
                  <option value="Marla">Marla</option>
                  <option value="Kanal">Kanal</option>
                  <option value="Sq. Ft">Sq. Ft</option>
                  <option value="Sq. Yds">Sq. Yds (Gaz)</option>
                </select>
              </div>
            </div>
          )}

          {/* 1. HOTEL EDIT BOX + CALENDAR */}
          {isHotel ? (
            <>
              <div style={{ background: '#f5f3ff', padding: '15px', borderRadius: '10px', border: '1.5px solid #c4b5fd', marginBottom: '14px' }}>
                <div className="eh-grid-2">
                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 'bold', color: '#5b21b6', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '5px' }}>
                      <Hotel size={15} /> Per Night Rate (PKR):
                    </label>
                    <input
                      type="number"
                      required
                      min="300"
                      value={houseData.pricePerDay}
                      onChange={(e) => setHouseData({ ...houseData, pricePerDay: e.target.value })}
                      className="eh-input"
                      style={{ borderColor: '#c4b5fd' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 'bold', color: '#5b21b6', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '5px' }}>
                      <BedDouble size={15} /> Total Similar Rooms:
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="100"
                      value={houseData.totalRooms}
                      onChange={(e) => setHouseData({ ...houseData, totalRooms: e.target.value })}
                      className="eh-input"
                      style={{ borderColor: '#c4b5fd' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setHouseData((prev) => ({ ...prev, isAvailable: true }))}
                    style={{
                      flex: 1,
                      padding: '9px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '12.5px',
                      border: houseData.isAvailable ? '2px solid #16a34a' : '1px solid #cbd5e1',
                      background: houseData.isAvailable ? '#dcfce7' : '#fff',
                      color: houseData.isAvailable ? '#15803d' : '#64748b',
                    }}
                  >
                    🟢 Available for Guests
                  </button>
                  <button
                    type="button"
                    onClick={() => setHouseData((prev) => ({ ...prev, isAvailable: false }))}
                    style={{
                      flex: 1,
                      padding: '9px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '12.5px',
                      border: !houseData.isAvailable ? '2px solid #dc2626' : '1px solid #cbd5e1',
                      background: !houseData.isAvailable ? '#fee2e2' : '#fff',
                      color: !houseData.isAvailable ? '#b91c1c' : '#64748b',
                    }}
                  >
                    🔴 Occupied / Full
                  </button>
                </div>
              </div>

              <div style={{ background: '#fff', padding: '15px', borderRadius: '10px', border: '1.5px solid #cbd5e1', marginBottom: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={16} color="#7c3aed" /> Live Availability &amp; Blocked Dates Calendar
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                      Tap any date to mark Occupied / Blocked (red) or Available (green).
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

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '8px 10px', borderRadius: '10px', marginBottom: '8px', border: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={() =>
                      setCalMonth((prev) =>
                        prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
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
                        prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
                      )
                    }
                    style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                <div className="eh-cal-grid" style={{ marginBottom: '6px' }}>
                  {WEEK_DAYS.map((wd) => (
                    <div key={wd} style={{ textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#64748b' }}>
                      {wd}
                    </div>
                  ))}
                </div>

                <div className="eh-cal-grid">
                  {calendarCells.map((cell, idx) => {
                    if (!cell) return <div key={`empty-${idx}`} />;
                    const isPast = cell.dateStr < todayStr;
                    const isBlocked = houseData.blockedDates.includes(cell.dateStr);

                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        disabled={isPast}
                        onClick={() => toggleBlockedDate(cell.dateStr)}
                        className="eh-cal-day"
                        style={{
                          cursor: isPast ? 'not-allowed' : 'pointer',
                          border: isBlocked ? '1.5px solid #ef4444' : '1px solid #bbf7d0',
                          background: isPast ? '#f1f5f9' : isBlocked ? '#fee2e2' : '#f0fdf4',
                          color: isPast ? '#94a3b8' : isBlocked ? '#b91c1c' : '#15803d',
                          textDecoration: isBlocked ? 'line-through' : 'none',
                        }}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>

                <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #cbd5e1' }}>
                  <div style={{ fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Quick Block Date Range:
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      type="date"
                      min={todayStr}
                      value={rangeStart}
                      onChange={(e) => setRangeStart(e.target.value)}
                      style={{ flex: '1 1 125px', padding: '7px 9px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    />
                    <span style={{ fontSize: '12px', color: '#64748b' }}>to</span>
                    <input
                      type="date"
                      min={rangeStart || todayStr}
                      value={rangeEnd}
                      onChange={(e) => setRangeEnd(e.target.value)}
                      style={{ flex: '1 1 125px', padding: '7px 9px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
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
              </div>
            </>
          ) : isSale ? (
            /* 2. SALE EDIT BOX */
            <div style={{ background: '#ecfdf5', padding: '15px', borderRadius: '10px', border: '1.5px solid #a7f3d0', marginBottom: '15px' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#065f46', display: 'block', marginBottom: '8px' }}>
                🏷️ {isShop ? 'Shop Demand Price (PKR):' : 'Sale Demand Price (PKR):'}
              </label>
              <input
                type="number"
                required
                min="10000"
                value={houseData.salePrice}
                onChange={(e) => setHouseData({ ...houseData, salePrice: e.target.value })}
                className="eh-input"
                style={{ borderColor: '#6ee7b7', marginBottom: '6px' }}
              />
              {Number(houseData.salePrice) > 0 && (
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#047857', marginBottom: '10px' }}>
                  💡 Display Price: PKR {formatPKR(houseData.salePrice)}
                </div>
              )}

              <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#065f46', display: 'block', marginBottom: '6px' }}>
                Possession Status:
              </label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                {[
                  { value: 'ready', label: '✅ Ready' },
                  { value: 'under_construction', label: '🏗️ Under Const.' },
                  { value: 'file', label: isShop ? '📄 Allotment' : '📄 Plot File' },
                ].map((pos) => (
                  <button
                    key={pos.value}
                    type="button"
                    onClick={() => setHouseData({ ...houseData, possessionStatus: pos.value })}
                    style={{
                      flex: 1,
                      padding: '8px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '12px',
                      border: houseData.possessionStatus === pos.value ? '2px solid #047857' : '1px solid #cbd5e1',
                      background: houseData.possessionStatus === pos.value ? '#d1fae5' : '#fff',
                      color: houseData.possessionStatus === pos.value ? '#065f46' : '#475569',
                    }}
                  >
                    {pos.label}
                  </button>
                ))}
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
            /* 3. RENT EDIT BOXES */
            <>
              <div style={{ background: '#eff6ff', padding: '14px', borderRadius: '8px', border: '1px solid #bfdbfe', marginBottom: '12px' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#1e40af', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                  <Clock size={15} /> Availability Window:
                </label>
                <div className="eh-grid-2" style={{ marginBottom: 0 }}>
                  <input
                    type="date"
                    min={todayStr}
                    value={houseData.availableFrom}
                    onChange={(e) => setHouseData({ ...houseData, availableFrom: e.target.value })}
                    className="eh-input"
                  />
                  <input
                    type="date"
                    min={houseData.availableFrom || todayStr}
                    value={houseData.availableTo}
                    onChange={(e) => setHouseData({ ...houseData, availableTo: e.target.value })}
                    className="eh-input"
                  />
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '15px' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#1e293b', display: 'block', marginBottom: '8px' }}>
                  <Calendar size={15} style={{ verticalAlign: 'middle', marginInlineEnd: '4px' }} />
                  {isShop ? 'Shop Rental Rates:' : 'Rental Rates:'}
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {['monthly', 'yearly', 'daily'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleAvailableFor(type)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        fontSize: '13px',
                        border: houseData.availableFor.includes(type) ? '2px solid #2563eb' : '1px solid #cbd5e1',
                        background: houseData.availableFor.includes(type) ? '#eff6ff' : '#fff',
                        color: houseData.availableFor.includes(type) ? '#2563eb' : '#64748b',
                        textTransform: 'capitalize',
                      }}
                    >
                      ✓ {type}
                    </button>
                  ))}
                </div>

                {houseData.availableFor.includes('monthly') && (
                  <input
                    type="number"
                    placeholder={isShop ? 'Monthly Shop Rent (PKR/month)' : 'Monthly Rent (PKR/month)'}
                    required
                    value={houseData.rentPrice}
                    onChange={(e) => setHouseData({ ...houseData, rentPrice: e.target.value })}
                    className="eh-input"
                    style={{ marginBottom: '8px' }}
                  />
                )}
                {houseData.availableFor.includes('daily') && (
                  <input
                    type="number"
                    placeholder="Daily Rate (PKR/day)"
                    required
                    value={houseData.pricePerDay}
                    onChange={(e) => setHouseData({ ...houseData, pricePerDay: e.target.value })}
                    className="eh-input"
                    style={{ marginBottom: '8px' }}
                  />
                )}
                {houseData.availableFor.includes('yearly') && (
                  <input
                    type="number"
                    placeholder="Yearly Total in PKR"
                    value={houseData.pricePerYear}
                    onChange={(e) => setHouseData({ ...houseData, pricePerYear: e.target.value })}
                    className="eh-input"
                  />
                )}
              </div>

              {/* Residential Only: Family/Bachelors & Shared Roommates */}
              {!isPlotOrCommercial && (
                <>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '15px' }}>
                    {['family', 'bachelors', 'both'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setHouseData({ ...houseData, suitableFor: s })}
                        style={{
                          flex: 1,
                          padding: '8px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          border: houseData.suitableFor === s ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          background: houseData.suitableFor === s ? '#eff6ff' : '#fff',
                          color: houseData.suitableFor === s ? '#2563eb' : '#64748b',
                          textTransform: 'capitalize',
                        }}
                      >
                        {s === 'family' ? '👨‍👩‍👧‍👦 Family' : s === 'bachelors' ? '👤 Bachelors' : '🤝 Both'}
                      </button>
                    ))}
                  </div>

                  <div style={{ background: houseData.isShared ? '#f0fdf4' : '#f8fafc', padding: '15px', borderRadius: '10px', border: houseData.isShared ? '1.5px solid #22c55e' : '1px solid #cbd5e1', marginBottom: '15px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', color: '#0f172a' }}>
                      <input
                        type="checkbox"
                        checked={houseData.isShared}
                        onChange={(e) => setHouseData({ ...houseData, isShared: e.target.checked })}
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <Users size={18} color="#16a34a" />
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
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                          {[
                            { value: 'boys', label: '👨 Boys / Male' },
                            { value: 'girls', label: '👩 Girls / Female' },
                            { value: 'any', label: '🤝 Anyone' },
                          ].map((g) => (
                            <button
                              key={g.value}
                              type="button"
                              onClick={() => setHouseData({ ...houseData, sharedGender: g.value })}
                              style={{
                                flex: 1,
                                padding: '8px',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontWeight: 'bold',
                                fontSize: '12px',
                                border: houseData.sharedGender === g.value ? '2px solid #16a34a' : '1px solid #cbd5e1',
                                background: houseData.sharedGender === g.value ? '#dcfce7' : '#fff',
                                color: houseData.sharedGender === g.value ? '#15803d' : '#64748b',
                              }}
                            >
                              {g.label}
                            </button>
                          ))}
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
                          className="eh-input"
                          style={{ borderColor: '#86efac' }}
                        />

                        {splitRentPerPerson > 0 && (
                          <div style={{ marginTop: '10px', background: '#dcfce7', color: '#14532d', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold' }}>
                            💡 Auto Split Rent: PKR {splitRentPerPerson.toLocaleString()} / person per month
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          <button
            type="button"
            onClick={handleLiveLocation}
            disabled={locating}
            style={{
              width: '100%',
              padding: '10px 12px',
              marginBottom: '12px',
              borderRadius: '8px',
              border: '1.5px solid #2563eb',
              background: '#eff6ff',
              color: '#1d4ed8',
              fontWeight: 'bold',
              fontSize: '13px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <MapPin size={16} />
            {locating ? 'Detecting Live Location...' : '📍 Use My Live Location (Auto-Fill City & Address)'}
          </button>

          <div className="eh-grid-2">
            <div>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>
                City:
              </label>
              <input
                type="text"
                required
                value={houseData.city}
                onChange={(e) => setHouseData({ ...houseData, city: e.target.value })}
                className="eh-input"
              />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>
                {isShop ? 'Market / Road Name:' : 'Address:'}
              </label>
              <input
                type="text"
                required
                value={houseData.address}
                onChange={(e) => setHouseData({ ...houseData, address: e.target.value })}
                className="eh-input"
              />
            </div>
          </div>

          {!isPlotOrCommercial && (
            <div className="eh-grid-2">
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>
                  {isHotel ? 'Beds in Room:' : 'Bedrooms:'}
                </label>
                <input
                  type="number"
                  required
                  value={houseData.bedrooms}
                  onChange={(e) => setHouseData({ ...houseData, bedrooms: e.target.value })}
                  className="eh-input"
                />
              </div>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Bathrooms:
                </label>
                <input
                  type="number"
                  required
                  value={houseData.bathrooms}
                  onChange={(e) => setHouseData({ ...houseData, bathrooms: e.target.value })}
                  className="eh-input"
                />
              </div>
            </div>
          )}

          <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '10px', border: '1px solid #cbd5e1', marginBottom: '15px' }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#0f172a', display: 'block', marginBottom: '10px' }}>
              ⚡ Utilities &amp; Facilities:
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', marginBottom: '12px' }}>
              {[
                { key: 'separateMeter', label: isHotel ? '❄️ AC / Heating' : isShop ? '⚡ Commercial Meter' : '⚡ Separate Bijli Meter' },
                { key: 'solarOrUps', label: '☀️ Solar / UPS Backup' },
                { key: 'suiGas', label: isHotel ? '🔥 Hot Water / Gas' : '🔥 Sui Gas Available' },
                { key: 'water24x7', label: '💧 24/7 Water / Boring' },
                { key: 'wifi', label: '📶 Fiber WiFi' },
                { key: 'parking', label: isShop ? '🚗 Customer Parking' : '🚗 Bike/Car Parking' },
              ].map((u) => {
                const active = houseData.utilities[u.key];
                return (
                  <button
                    key={u.key}
                    type="button"
                    onClick={() => toggleUtility(u.key)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: '600',
                      textAlign: 'left',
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
              placeholder={isShop ? '📍 Famous Market / Chowk Nearby' : '📍 Nearby University / Metro / Landmark'}
              value={houseData.nearLandmark}
              onChange={(e) => setHouseData({ ...houseData, nearLandmark: e.target.value })}
              className="eh-input"
              style={{ fontSize: '13px' }}
            />
          </div>

          <div style={{ margin: '10px 0 15px' }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '6px' }}>
              <ImageIcon size={16} style={{ verticalAlign: 'middle', marginInlineEnd: '4px' }} />
              Photos (Add / Delete):
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleMultipleImages}
              disabled={uploadProgress !== null}
              style={{ padding: '8px', border: '1.5px dashed #2563eb', background: '#eff6ff', width: '100%', borderRadius: '6px', cursor: 'pointer' }}
            />

            {houseData.images.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(85px, 1fr))', gap: '8px', marginTop: '10px' }}>
                {houseData.images.map((img, index) => (
                  <div key={index} style={{ position: 'relative' }}>
                    <img src={img} alt={`Preview ${index}`} style={{ width: '100%', height: '75px', objectFit: 'cover', borderRadius: '6px' }} />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      style={{ position: 'absolute', top: '2px', right: '2px', background: 'rgba(220, 38, 38, 0.85)', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ margin: '15px 0 20px', background: '#fef2f2', padding: '16px', borderRadius: '10px', border: '1.5px dashed #f87171' }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
              <Video size={18} color="#dc2626" />
              Property Video Walkthrough (ویڈیو تبدیل یا ڈیلیٹ کریں):
            </label>

            {houseData.videoUrl ? (
              <div style={{ marginTop: '10px', position: 'relative', background: '#000', borderRadius: '8px', padding: '10px' }}>
                <p style={{ color: '#fff', fontSize: '12px', margin: '0 0 6px' }}>Current Video Tour:</p>
                {houseData.videoUrl.includes('youtu') ? (
                  <iframe
                    title="Video tour preview"
                    src={
                      houseData.videoUrl.includes('youtu.be')
                        ? `https://www.youtube.com/embed/${houseData.videoUrl.split('/').pop().split('?')[0]}`
                        : houseData.videoUrl.includes('shorts')
                        ? `https://www.youtube.com/embed/${houseData.videoUrl.split('shorts/')[1]?.split('?')[0]}`
                        : `https://www.youtube.com/embed/${houseData.videoUrl.split('watch?v=')[1]?.split('&')[0]}`
                    }
                    style={{ width: '100%', height: '180px', border: 'none', borderRadius: '6px' }}
                  />
                ) : (
                  <video src={houseData.videoUrl} controls style={{ width: '100%', maxHeight: '200px', borderRadius: '6px' }} />
                )}

                <button
                  type="button"
                  onClick={handleRemoveVideo}
                  style={{ width: '100%', marginTop: '10px', padding: '8px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <X size={16} /> Remove / Delete Video (ویڈیو ڈیلیٹ کریں)
                </button>
              </div>
            ) : (
              <div>
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleVideoUpload}
                  disabled={uploadProgress !== null}
                  style={{ padding: '8px', background: '#ffffff', width: '100%', borderRadius: '6px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                />
                <p style={{ fontSize: '12px', color: '#475569', margin: '8px 0 4px', fontWeight: 'bold' }}>
                  OR Paste YouTube / Reels Video Link:
                </p>
                <input
                  type="text"
                  placeholder="https://youtu.be/... or video link"
                  value={houseData.videoUrl}
                  onChange={(e) => setHouseData({ ...houseData, videoUrl: e.target.value })}
                  className="eh-input"
                  style={{ fontSize: '13px' }}
                />
              </div>
            )}
          </div>

          <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>
            Description:
          </label>
          <textarea
            rows="3"
            required
            value={houseData.description}
            onChange={(e) => setHouseData({ ...houseData, description: e.target.value })}
            className="eh-input"
            style={{ marginBottom: '15px', resize: 'vertical' }}
          />

          <button
            type="submit"
            className="btn-primary"
            disabled={loading || uploadProgress !== null}
            style={{
              width: '100%',
              padding: '13px',
              opacity: loading ? 0.7 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontWeight: 'bold',
              fontSize: '15px',
              background: isSale ? '#047857' : isHotel ? '#7c3aed' : undefined,
              borderColor: isSale ? '#047857' : isHotel ? '#7c3aed' : undefined,
            }}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="spin" /> Updating...
              </>
            ) : isHotel ? (
              'Save Hotel & Calendar Updates 🏨'
            ) : isShop ? (
              'Save Shop Updates 🏪'
            ) : (
              'Save & Update Property'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditHouse;