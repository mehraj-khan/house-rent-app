/* eslint-disable */
import { useState, useMemo } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  X, Calendar, Clock, Video, Loader2, Users, MapPin, Sparkles, Tag,
  Building2, Hotel, ChevronLeft, ChevronRight, BedDouble, Store,
  Home as HomeIcon, Layers, ArrowLeft, GraduationCap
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

const CATEGORIES = [
  // SELL CATEGORIES
  {
    key: 'sell_house',
    group: 'sale',
    purpose: 'sale',
    propertyType: 'house',
    isShared: false,
    defaultUnit: 'Marla',
    icon: HomeIcon,
    color: '#047857',
    bg: '#ecfdf5',
    titleEn: 'Sell a House / Villa',
    titleUr: 'گھر / کوٹھی فروخت کریں',
    subEn: 'Houses, villas & bungalows',
    subUr: 'مکان یا بنگلہ بیچیں',
  },
  {
    key: 'sell_flat',
    group: 'sale',
    purpose: 'sale',
    propertyType: 'flat',
    isShared: false,
    defaultUnit: 'Sq. Ft',
    icon: Building2,
    color: '#047857',
    bg: '#ecfdf5',
    titleEn: 'Sell a Flat / Apartment',
    titleUr: 'فلیٹ / اپارٹمنٹ بیچیں',
    subEn: 'Apartments & studios',
    subUr: 'اپارٹمنٹ فروخت کریں',
  },
  {
    key: 'sell_portion',
    group: 'sale',
    purpose: 'sale',
    propertyType: 'portion',
    isShared: false,
    defaultUnit: 'Marla',
    icon: Layers,
    color: '#047857',
    bg: '#ecfdf5',
    titleEn: 'Sell a Portion',
    titleUr: 'پورشن فروخت کریں',
    subEn: 'Upper or lower floor',
    subUr: 'اوپر یا نیچے کا پورشن',
  },
  {
    key: 'sell_shop',
    group: 'sale',
    purpose: 'sale',
    propertyType: 'shop',
    isShared: false,
    defaultUnit: 'Sq. Ft',
    icon: Store,
    color: '#b45309',
    bg: '#fef3c7',
    titleEn: 'Sell a Shop / Showroom',
    titleUr: 'دکان / شوروم بیچیں',
    subEn: 'Market shops & showrooms',
    subUr: 'مارکیٹ کی دکان فروخت کریں',
  },
  {
    key: 'sell_plot',
    group: 'sale',
    purpose: 'sale',
    propertyType: 'plot',
    isShared: false,
    defaultUnit: 'Marla',
    icon: MapPin,
    color: '#047857',
    bg: '#ecfdf5',
    titleEn: 'Sell a Plot / Land',
    titleUr: 'پلاٹ / زمین فروخت کریں',
    subEn: 'Residential, commercial & files',
    subUr: 'پلاٹ یا فائل بیچیں',
  },
  {
    key: 'sell_commercial',
    group: 'sale',
    purpose: 'sale',
    propertyType: 'commercial',
    isShared: false,
    defaultUnit: 'Sq. Ft',
    icon: Building2,
    color: '#047857',
    bg: '#ecfdf5',
    titleEn: 'Sell Office / Plaza',
    titleUr: 'آفس / کمرشل جگہ بیچیں',
    subEn: 'Offices, warehouses & plazas',
    subUr: 'دفتر یا پلازہ بیچیں',
  },

  // RENT CATEGORIES
  {
    key: 'rent_house',
    group: 'rent',
    purpose: 'rent',
    propertyType: 'house',
    isShared: false,
    defaultUnit: 'Marla',
    icon: HomeIcon,
    color: '#1d4ed8',
    bg: '#eff6ff',
    titleEn: 'Rent Out a House',
    titleUr: 'گھر کرایہ پر دیں',
    subEn: 'Full house for family/bachelors',
    subUr: 'مکمل گھر کرایہ کے لیے',
  },
  {
    key: 'rent_flat',
    group: 'rent',
    purpose: 'rent',
    propertyType: 'flat',
    isShared: false,
    defaultUnit: 'Sq. Ft',
    icon: Building2,
    color: '#1d4ed8',
    bg: '#eff6ff',
    titleEn: 'Rent Out a Flat',
    titleUr: 'فلیٹ کرایہ پر دیں',
    subEn: 'Apartments & studio flats',
    subUr: 'ماہانہ کرایہ پر فلیٹ',
  },
  {
    key: 'rent_portion',
    group: 'rent',
    purpose: 'rent',
    propertyType: 'portion',
    isShared: false,
    defaultUnit: 'Marla',
    icon: Layers,
    color: '#1d4ed8',
    bg: '#eff6ff',
    titleEn: 'Rent Out a Portion',
    titleUr: 'پورشن کرایہ پر دیں',
    subEn: 'Separate upper/lower portion',
    subUr: 'الگ پورشن کرایہ کے لیے',
  },
  {
    key: 'rent_shop',
    group: 'rent',
    purpose: 'rent',
    propertyType: 'shop',
    isShared: false,
    defaultUnit: 'Sq. Ft',
    icon: Store,
    color: '#b45309',
    bg: '#fef3c7',
    titleEn: 'Rent Out a Shop',
    titleUr: 'دکان کرایہ پر دیں',
    subEn: 'Retail shop, store or showroom',
    subUr: 'مارکیٹ یا روڈ کی دکان کرایہ پر دیں',
  },
  {
    key: 'rent_commercial',
    group: 'rent',
    purpose: 'rent',
    propertyType: 'commercial',
    isShared: false,
    defaultUnit: 'Sq. Ft',
    icon: Building2,
    color: '#1d4ed8',
    bg: '#eff6ff',
    titleEn: 'Rent Out Office / Hall',
    titleUr: 'آفس / کمرشل جگہ کرایہ پر دیں',
    subEn: 'Offices, clinics & warehouses',
    subUr: 'دفتر یا گودام کرایہ پر دیں',
  },
  {
    key: 'rent_shared',
    group: 'rent',
    purpose: 'rent',
    propertyType: 'house',
    isShared: true,
    defaultUnit: 'Sq. Ft',
    icon: GraduationCap,
    color: '#15803d',
    bg: '#f0fdf4',
    titleEn: 'Shared Room / Hostel',
    titleUr: 'مشترکہ کمرہ / ہاسٹل',
    subEn: 'Split rent with students/boys/girls',
    subUr: 'طلبہ یا روم میٹس کے لیے کمرہ',
  },

  // HOTEL CATEGORY
  {
    key: 'hotel_room',
    group: 'hotel',
    purpose: 'rent',
    propertyType: 'hotel',
    isShared: false,
    defaultUnit: 'Sq. Ft',
    icon: Hotel,
    color: '#7c3aed',
    bg: '#f5f3ff',
    titleEn: 'Hotel / Guest House Room',
    titleUr: 'ہوٹل یا گیسٹ ہاؤس کا کمرہ',
    subEn: 'Per-night rate + Live Booking Calendar',
    subUr: 'فی رات کرایہ اور لائیو بکنگ کیلنڈر',
  },
];

const AddHouse = () => {
  const { currentUser, lang } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialUrlPurpose = searchParams.get('purpose');
  const initialUrlCat = searchParams.get('category');
  const matchedInitCat = CATEGORIES.find((c) => c.key === initialUrlCat) || null;

  const [selectedCat, setSelectedCat] = useState(matchedInitCat);
  const [categoryTabFilter, setCategoryTabFilter] = useState(
    ['sale', 'rent', 'hotel'].includes(initialUrlPurpose) ? initialUrlPurpose : 'all'
  );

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
    purpose: matchedInitCat ? matchedInitCat.purpose : 'rent',
    propertyType: matchedInitCat ? matchedInitCat.propertyType : 'house',
    title: '',
    description: '',
    city: '',
    address: '',
    bedrooms: matchedInitCat?.propertyType === 'hotel' ? '1' : '',
    bathrooms: matchedInitCat?.propertyType === 'hotel' ? '1' : '',

    rentPrice: '',
    pricePerDay: '',
    pricePerYear: '',
    availableFor: matchedInitCat?.propertyType === 'hotel' ? ['daily'] : ['monthly'],
    suitableFor: matchedInitCat?.isShared ? 'bachelors' : 'both',
    isShared: Boolean(matchedInitCat?.isShared),
    totalBeds: 2,
    sharedGender: 'boys',
    availableFrom: '',
    availableTo: '',

    totalRooms: 1,
    blockedDates: [],

    salePrice: '',
    areaSize: '',
    areaUnit: matchedInitCat?.defaultUnit || 'Marla',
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

  const handleSelectCategory = (cat) => {
    setSelectedCat(cat);
    const isCatHotel = cat.propertyType === 'hotel';
    const isNoRoom = ['plot', 'shop', 'commercial'].includes(cat.propertyType);

    setHouseData((prev) => ({
      ...prev,
      purpose: cat.purpose,
      propertyType: cat.propertyType,
      isShared: Boolean(cat.isShared),
      suitableFor: cat.isShared ? 'bachelors' : 'both',
      availableFor: cat.purpose === 'sale' ? [] : isCatHotel ? ['daily'] : ['monthly'],
      areaUnit: cat.defaultUnit || 'Marla',
      bedrooms: isNoRoom ? '0' : isCatHotel ? '1' : prev.bedrooms === '0' ? '' : prev.bedrooms,
      bathrooms: isNoRoom ? '0' : isCatHotel ? '1' : prev.bathrooms === '0' ? '' : prev.bathrooms,
      totalRooms: isCatHotel ? prev.totalRooms || 1 : 1,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isSale = houseData.purpose === 'sale';
  const isHotel = !isSale && houseData.propertyType === 'hotel';
  const isShop = houseData.propertyType === 'shop';
  const isCommercial = houseData.propertyType === 'commercial';
  const isPlot = houseData.propertyType === 'plot';
  const isShopOrPlotOrComm = isShop || isCommercial || isPlot;
  const activeTab = isSale ? 'sale' : isHotel ? 'hotel' : 'rent';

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

  const prevCalMonth = () => {
    setCalMonth((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
    );
  };

  const nextCalMonth = () => {
    setCalMonth((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
    );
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
    !isShopOrPlotOrComm &&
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
      alert('Please upload at least one photo!');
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
      alert('Please select at least one Rental Rate option (Monthly / Daily / Yearly).');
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
        bedrooms: isShopOrPlotOrComm ? 0 : Number(houseData.bedrooms) || 1,
        bathrooms: isShopOrPlotOrComm ? 0 : Number(houseData.bathrooms) || 1,
        isShared: !isSale && !isHotel && !isShopOrPlotOrComm ? Boolean(houseData.isShared) : false,
        totalBeds: !isSale && !isHotel && !isShopOrPlotOrComm && houseData.isShared ? Number(houseData.totalBeds) || 2 : 1,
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
          : 'Listing published successfully! 🎉'
      );
      navigate(isSale ? '/buy' : isHotel ? '/hotels' : '/');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // STEP 1: CATEGORY SELECTION PAGE (جب یوزر پوسٹ/سیل پر کلک کرے)
  // =========================================================================
  if (!selectedCat) {
    const visibleCategories = CATEGORIES.filter(
      (c) => categoryTabFilter === 'all' || c.group === categoryTabFilter
    );

    const groupsToShow =
      categoryTabFilter === 'all'
        ? [
            { id: 'sale', title: lang === 'en' ? '🏷️ Sell a Property or Shop' : '🏷️ پراپرٹی یا دکان بیچیں' },
            { id: 'rent', title: lang === 'en' ? '🏢 Rent Out Home, Shop or Room' : '🏢 گھر، دکان یا کمرہ کرایہ پر دیں' },
            { id: 'hotel', title: lang === 'en' ? '🏨 Hotels & Guest Houses' : '🏨 ہوٹلز اور گیسٹ ہاؤسز' },
          ]
        : [
            {
              id: categoryTabFilter,
              title:
                categoryTabFilter === 'sale'
                  ? lang === 'en'
                    ? '🏷️ Choose What You Want to Sell'
                    : '🏷️ منتخب کریں آپ کیا بیچنا چاہتے ہیں'
                  : categoryTabFilter === 'hotel'
                  ? lang === 'en'
                    ? '🏨 List Your Hotel Room'
                    : '🏨 ہوٹل کا کمرہ شامل کریں'
                  : lang === 'en'
                  ? '🏢 Choose What You Want to Rent Out'
                  : '🏢 منتخب کریں آپ کیا کرایہ پر دینا چاہتے ہیں',
            },
          ];

    return (
      <div style={{ maxWidth: '880px', margin: '28px auto 90px', padding: '0 16px' }}>
        <div className="house-card" style={{ padding: '26px', borderRadius: '18px' }}>
          <div style={{ textAlign: 'center', marginBottom: '22px' }}>
            <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(21px, 4vw, 28px)', color: '#0f172a' }}>
              {lang === 'en' ? 'What would you like to list?' : 'آپ کیا پوسٹ کرنا چاہتے ہیں؟'}
            </h1>
            <p style={{ margin: '0 0 18px', fontSize: '14px', color: '#64748b' }}>
              {lang === 'en'
                ? 'Choose a category below — only the exact form for that category will open!'
                : 'نیچے سے اپنی کیٹیگری منتخب کریں — صرف اسی کیٹیگری کا آسان فارم کھلے گا!'}
            </p>

            {/* Quick Category Group Filter Tabs */}
            <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center', background: '#f1f5f9', padding: '5px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              {[
                { key: 'all', label: lang === 'en' ? 'All Categories' : 'تمام کیٹیگریز' },
                { key: 'sale', label: lang === 'en' ? '🏷️ Sell' : '🏷️ فروخت کریں' },
                { key: 'rent', label: lang === 'en' ? '🏢 Rent Out' : '🏢 کرایہ پر دیں' },
                { key: 'hotel', label: lang === 'en' ? '🏨 Hotel' : '🏨 ہوٹل' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setCategoryTabFilter(t.key)}
                  style={{
                    padding: '8px 15px',
                    borderRadius: '9px',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: '700',
                    fontSize: '13px',
                    background: categoryTabFilter === t.key ? '#0f172a' : 'transparent',
                    color: categoryTabFilter === t.key ? '#ffffff' : '#475569',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {groupsToShow.map((grp) => {
            const items = visibleCategories.filter((c) => c.group === grp.id);
            if (items.length === 0) return null;

            return (
              <div key={grp.id} style={{ marginBottom: '24px' }}>
                <h3 style={{ margin: '0 0 12px', fontSize: '16px', color: '#1e293b', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
                  {grp.title}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '12px' }}>
                  {items.map((cat) => {
                    const IconComp = cat.icon;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => handleSelectCategory(cat)}
                        style={{
                          textAlign: 'start',
                          padding: '16px',
                          borderRadius: '14px',
                          border: '1.5px solid #e2e8f0',
                          background: '#ffffff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '12px',
                          transition: 'all 0.15s ease',
                          boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = cat.color;
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#e2e8f0';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '11px',
                            background: cat.bg,
                            color: cat.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <IconComp size={22} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: '800', fontSize: '14.5px', color: '#0f172a', marginBottom: '3px' }}>
                            {lang === 'en' ? cat.titleEn : cat.titleUr}
                          </div>
                          <div style={{ fontSize: '12px', color: '#64748b', lineHeight: '1.35' }}>
                            {lang === 'en' ? cat.subEn : cat.subUr}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 2: SELECTED CATEGORY FORM ONLY (صرف منتخب کردہ کیٹیگری کا فارم)
  // =========================================================================
  const SelectedIcon = selectedCat.icon;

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
        }
        @keyframes ah-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .ah-wrapper .spin {
          animation: ah-spin 1s linear infinite;
        }

        @media (max-width: 560px) {
          .ah-wrapper { margin: 14px auto 76px; padding: 0 12px; }
          .ah-card { padding: 16px; }
          .ah-grid-2 { grid-template-columns: 1fr; gap: 10px; }
          .ah-grid-3 { grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); }
          .ah-pill-btn { font-size: 12px; padding: 8px 6px; }
          .ah-cal-day { height: 34px; font-size: 12px; }
        }
      `}</style>

      <div className="house-card ah-card">
        {/* Selected Category Header + Change Category Button */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            background: selectedCat.bg,
            border: `1.5px solid ${selectedCat.color}33`,
            padding: '12px 14px',
            borderRadius: '12px',
            marginBottom: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: selectedCat.color,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <SelectedIcon size={20} />
            </div>
            <div>
              <div style={{ fontSize: '11px', fontWeight: '700', color: selectedCat.color, textTransform: 'uppercase' }}>
                {isSale ? 'For Sale' : isHotel ? 'Hotel / Daily Stay' : 'For Rent'}
              </div>
              <div style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
                {lang === 'en' ? selectedCat.titleEn : selectedCat.titleUr}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSelectedCat(null)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              background: '#ffffff',
              color: '#0f172a',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '7px 12px',
              fontSize: '12.5px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} /> {lang === 'en' ? 'Change Category' : 'کیٹیگری بدلیں'}
          </button>
        </div>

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
                : isShop && isSale
                ? 'Shop Title (e.g. 250 Sq.Ft Running Commercial Shop in Saddar)'
                : isShop
                ? 'Shop Title (e.g. Main Road Corner Shop for Rent in Gulberg)'
                : isPlot
                ? 'Plot Title (e.g. 5 Marla Residential Plot in Bahria Town)'
                : isCommercial
                ? 'Commercial Title (e.g. Furnished Office Space on Main Boulevard)'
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
                placeholder={isShop ? 'Shop Size (e.g. 200, 10x15, 2)' : 'Area Size (e.g. 5, 10, 1)'}
                required={isSale || isShop || isPlot}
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

              <div className="ah-box" style={{ background: '#ffffff', border: '1.5px solid #cbd5e1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={16} color="#7c3aed" />
                      {lang === 'en' ? 'Live Availability & Blocked Dates Calendar' : 'لائیو دستیابی اور بُک شدہ تاریخوں کا کیلنڈر'}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                      {lang === 'en' ? 'Tap any date to mark it Occupied / Blocked (red).' : 'جس تاریخ کو کمرہ بُک ہو اس پر کلک کر کے لال کر دیں۔'}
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

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '8px 10px', borderRadius: '10px', marginBottom: '10px', border: '1px solid #e2e8f0' }}>
                  <button type="button" onClick={prevCalMonth} style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <ChevronLeft size={16} />
                  </button>
                  <strong style={{ fontSize: '14px', color: '#0f172a' }}>
                    {MONTH_NAMES[calMonth.month]} {calMonth.year}
                  </strong>
                  <button type="button" onClick={nextCalMonth} style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <ChevronRight size={16} />
                  </button>
                </div>

                <div className="ah-cal-grid" style={{ marginBottom: '6px' }}>
                  {WEEK_DAYS.map((wd) => (
                    <div key={wd} style={{ textAlign: 'center', fontSize: '11px', fontWeight: '700', color: '#64748b' }}>
                      {wd}
                    </div>
                  ))}
                </div>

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
                        className="ah-cal-day"
                        style={{
                          cursor: isPast ? 'not-allowed' : 'pointer',
                          border: isToday ? '2px solid #7c3aed' : isBlocked ? '1.5px solid #ef4444' : '1px solid #bbf7d0',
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
                    <input type="date" min={todayStr} value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} className="ah-input" style={{ flex: '1 1 130px', padding: '7px 9px', fontSize: '13px' }} />
                    <span style={{ fontSize: '12px', color: '#64748b' }}>to</span>
                    <input type="date" min={rangeStart || todayStr} value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} className="ah-input" style={{ flex: '1 1 130px', padding: '7px 9px', fontSize: '13px' }} />
                    <button type="button" onClick={handleBlockRange} style={{ background: '#0f172a', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer' }}>
                      Block Dates
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : isSale ? (
            /* 2. SALE MODE BOX */
            <div className="ah-box" style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#065f46', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                <Tag size={16} /> {isShop ? 'Shop Demand Price & Ownership:' : 'Sale Price & Ownership Details:'}
              </label>

              <input
                type="number"
                placeholder="Total Demand Price (PKR) e.g. 15000000"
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
                  { value: 'file', label: isShop ? '📄 Allotment' : '📄 Plot File' },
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
                  <input type="checkbox" checked={houseData.isNegotiable} onChange={(e) => setHouseData({ ...houseData, isNegotiable: e.target.checked })} />
                  Price is Negotiable
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600', color: '#065f46', cursor: 'pointer' }}>
                  <input type="checkbox" checked={houseData.installmentAvailable} onChange={(e) => setHouseData({ ...houseData, installmentAvailable: e.target.checked })} />
                  Installments Available
                </label>
              </div>
            </div>
          ) : (
            /* 3. RENT MODE BOXES */
            <>
              <div className="ah-box" style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#1e40af', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                  <Clock size={16} style={{ flexShrink: 0 }} /> When is this {isShop ? 'shop' : 'space'} available?
                </label>

                <div className="ah-grid-2" style={{ marginBottom: 0 }}>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>AVAILABLE FROM:</label>
                    <input type="date" min={todayStr} value={houseData.availableFrom} onChange={(e) => setHouseData({ ...houseData, availableFrom: e.target.value })} className="ah-input" style={{ padding: '9px 10px' }} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ fontSize: '11px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '4px' }}>AVAILABLE TO (Optional):</label>
                    <input type="date" min={houseData.availableFrom || todayStr} value={houseData.availableTo} onChange={(e) => setHouseData({ ...houseData, availableTo: e.target.value })} className="ah-input" style={{ padding: '9px 10px' }} />
                  </div>
                </div>
              </div>

              <div className="ah-box" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                  <Calendar size={15} /> {isShop ? 'Shop Rental Rates:' : 'Rental Rates:'}
                </label>

                <div className="ah-grid-3" style={{ marginBottom: '10px' }}>
                  {['monthly', 'yearly', 'daily'].map((type) => {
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

                {houseData.availableFor.includes('monthly') && (
                  <input
                    type="number"
                    placeholder={isShop ? 'Monthly Shop Rent (PKR/month)' : 'Monthly Rent (PKR/month)'}
                    required
                    value={houseData.rentPrice}
                    onChange={(e) => setHouseData({ ...houseData, rentPrice: e.target.value })}
                    className="ah-input"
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

              {/* Family/Bachelors & Shared Roommates ONLY for Residential Rent (Not for Shops/Commercial!) */}
              {!isShopOrPlotOrComm && (
                <>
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
              placeholder="City (e.g. Lahore, Karachi, Islamabad)"
              required
              value={houseData.city}
              onChange={(e) => setHouseData({ ...houseData, city: e.target.value })}
              className="ah-input"
            />
            <input
              type="text"
              placeholder={isShop ? 'Market / Bazaar / Main Road Name' : 'Address / Sector / Phase'}
              required
              value={houseData.address}
              onChange={(e) => setHouseData({ ...houseData, address: e.target.value })}
              className="ah-input"
            />
          </div>

          {/* Bedrooms & Bathrooms (Hidden for Shop, Commercial & Plot) */}
          {!isShopOrPlotOrComm && (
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
                { key: 'separateMeter', label: isHotel ? '❄️ AC / Heating' : isShop ? '⚡ Commercial Meter' : '⚡ Separate Bijli Meter' },
                { key: 'solarOrUps', label: '☀️ Solar / UPS / Generator' },
                { key: 'suiGas', label: isHotel ? '🔥 Hot Water / Gas' : '🔥 Sui Gas' },
                { key: 'water24x7', label: '💧 24/7 Water Supply' },
                { key: 'wifi', label: '📶 Fast WiFi / Fiber' },
                { key: 'parking', label: isShop ? '🚗 Customer Parking' : '🚗 Car Parking' },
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
              placeholder={isShop ? '📍 Famous Market / Chowk Nearby' : '📍 Nearby Landmark (e.g. 2 min walk from Main Road)'}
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
            placeholder="Write details about location, condition, frontage, etc..."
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
              : isShop && isSale
              ? 'Publish Shop For Sale 🏪'
              : isShop
              ? 'Publish Shop For Rent 🏪'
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