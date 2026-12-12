/* eslint-disable */
import { useState, useEffect, useRef, Fragment } from 'react';
import axios from 'axios';
import {
  Search, SlidersHorizontal, RotateCcw, Building2, Hotel, Home as HomeIcon,
  Map, List, Mic, MicOff, Volume2, GraduationCap, MapPin, Sparkles, Loader2,
  Tag, Store, Layers, Megaphone, ExternalLink
} from 'lucide-react';
import HouseCard from '../components/HouseCard.jsx';
import MapView from '../components/MapView.jsx';
import { useAuth } from '../context/AuthContext';
import { getLiveLocation } from '../utils/getLiveLocation';
import { useNavigate, useSearchParams } from 'react-router-dom';

const API_URL =
  window.location.hostname === 'localhost'
    ? 'http://localhost:5000'
    : 'https://house-rent-app-ten.vercel.app';

const commonUrduWords = {
  'لاہور': 'Lahore',
  'کراچی': 'Karachi',
  'اسلام آباد': 'Islamabad',
  'اسلام اباد': 'Islamabad',
  'راولپنڈی': 'Rawalpindi',
  'پنڈی': 'Rawalpindi',
  'مری': 'Murree',
  'پشاور': 'Peshawar',
  'ملتان': 'Multan',
  'فیصل آباد': 'Faisalabad',
  'کوئٹہ': 'Quetta',
  'سوات': 'Swat',
  'ہنزہ': 'Hunza',
  'گلبرگ': 'Gulberg',
  'بحریہ': 'Bahria',
  'ڈی ایچ اے': 'DHA',
};

const formatPKR = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `${(num / 10000000).toFixed(2)} Crore`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)} Lac`;
  return num.toLocaleString();
};

const getDefaultMaxPrice = (p) => {
  if (p === 'sale') return 50000000;
  if (p === 'hotel') return 50000;
  return 150000;
};

const toLocalYMD = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const addDaysLocalYMD = (ymd, days) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return toLocalYMD(new Date(y, m - 1, d + days));
};

const POPULAR_CITIES_RENT_SALE = [
  'All Cities', 'Lahore', 'Islamabad', 'Karachi', 'Rawalpindi', 'Multan', 'Faisalabad', 'Peshawar',
];

const POPULAR_CITIES_HOTELS = [
  'All Cities', 'Murree', 'Swat', 'Hunza', 'Naran', 'Islamabad', 'Lahore', 'Karachi', 'Skardu',
];

const Home = ({ defaultPurpose = 'rent' }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const urlPurpose = searchParams.get('purpose');
  const resolvedInitial = ['sale', 'hotel', 'rent'].includes(urlPurpose)
    ? urlPurpose
    : defaultPurpose;

  const [purpose, setPurpose] = useState(resolvedInitial);
  const [houses, setHouses] = useState([]);
  const [totalHouses, setTotalHouses] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingHouses, setLoadingHouses] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [topAds, setTopAds] = useState([]);
  const [inFeedAds, setInFeedAds] = useState([]);
  const viewedAdsRef = useRef(new Set());

  const { lang } = useAuth();

  const [viewMode, setViewMode] = useState('grid');
  const [citySearch, setCitySearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [propertyType, setPropertyType] = useState('all');
  const [onlyShared, setOnlyShared] = useState(false);
  const [sharedGender, setSharedGender] = useState('all');
  const [maxPrice, setMaxPrice] = useState(getDefaultMaxPrice(resolvedInitial));
  const [bedrooms, setBedrooms] = useState('all');
  const [suitableFor, setSuitableFor] = useState('all');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');

  const todayStr = toLocalYMD(new Date());
  const [hotelCheckIn, setHotelCheckIn] = useState('');
  const [hotelCheckOut, setHotelCheckOut] = useState('');

  const [utilityFilters, setUtilityFilters] = useState({
    separateMeter: false,
    solarOrUps: false,
    suiGas: false,
    wifi: false,
  });

  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const [locating, setLocating] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiBanner, setAiBanner] = useState('');

  // Search Debounce (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(citySearch);
    }, 350);
    return () => clearTimeout(timer);
  }, [citySearch]);

  useEffect(() => {
    const nextPurpose = ['sale', 'hotel', 'rent'].includes(urlPurpose)
      ? urlPurpose
      : defaultPurpose;
    if (nextPurpose !== purpose) {
      setPurpose(nextPurpose);
      setSelectedCategory('all');
      setPropertyType('all');
      setOnlyShared(false);
      setSharedGender('all');
      setHotelCheckIn('');
      setHotelCheckOut('');
      setMaxPrice(getDefaultMaxPrice(nextPurpose));
    }
  }, [defaultPurpose, urlPurpose]);

  const handlePurposeSwitch = (newPurpose) => {
    setPurpose(newPurpose);
    setSelectedCategory('all');
    setPropertyType('all');
    setOnlyShared(false);
    setSharedGender('all');
    setHotelCheckIn('');
    setHotelCheckOut('');
    setMaxPrice(getDefaultMaxPrice(newPurpose));
    if (newPurpose === 'sale') navigate('/buy');
    else if (newPurpose === 'hotel') navigate('/hotels');
    else navigate('/');
  };

  // Rent Quick Pill Handlers
  const selectAllRentals = () => {
    setSelectedCategory('all');
    setPropertyType('all');
    setOnlyShared(false);
    setSharedGender('all');
  };

  const toggleRentShop = () => {
    const nextIsShop = propertyType !== 'shop';
    setPropertyType(nextIsShop ? 'shop' : 'all');
    if (nextIsShop) {
      setOnlyShared(false);
      setSharedGender('all');
      setSelectedCategory('all');
    }
  };

  const toggleRentShared = () => {
    const nextShared = !onlyShared;
    setOnlyShared(nextShared);
    if (nextShared) {
      setPropertyType('all');
      setSelectedCategory('all');
    } else {
      setSharedGender('all');
    }
  };

  const toggleRentDuration = (dur) => {
    const nextDur = selectedCategory === dur ? 'all' : dur;
    setSelectedCategory(nextDur);
    if (nextDur !== 'all') {
      setPropertyType('all');
      setOnlyShared(false);
      setSharedGender('all');
    }
  };

  // Active Sponsored Ads لانا
  useEffect(() => {
    const fetchActiveAds = async () => {
      try {
        const res = await axios.get(
          `${API_URL}/api/ads/active?city=${encodeURIComponent(debouncedSearch)}`
        );
        const list = res.data || [];
        setTopAds(list.filter((a) => a.placement === 'home_top'));
        setInFeedAds(list.filter((a) => a.placement === 'in_feed'));

        list.forEach((ad) => {
          if (!viewedAdsRef.current.has(ad._id)) {
            viewedAdsRef.current.add(ad._id);
            axios.post(`${API_URL}/api/ads/${ad._id}/view`).catch(() => {});
          }
        });
      } catch {
        // ignore ads error
      }
    };
    fetchActiveAds();
  }, [debouncedSearch]);

  const handleAdClick = (ad) => {
    axios.post(`${API_URL}/api/ads/${ad._id}/click`).catch(() => {});
    if (ad.targetUrl && ad.targetUrl.trim() !== '') {
      const url = ad.targetUrl.startsWith('http') ? ad.targetUrl : `https://${ad.targetUrl}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (ad.advertiserPhone) {
      let cleaned = ad.advertiserPhone.replace(/[^0-9]/g, '');
      if (cleaned.startsWith('0')) cleaned = '92' + cleaned.substring(1);
      window.open(
        `https://wa.me/${cleaned}?text=${encodeURIComponent(`Assalam-o-Alaikum! I saw your ad "${ad.title}" on HouseRent PK.`)}`,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  const fetchHouses = async (pageToLoad = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoadingHouses(true);

    try {
      let url = `${API_URL}/api/houses?search=${encodeURIComponent(debouncedSearch)}&purpose=${purpose}&maxPrice=${maxPrice}&sort=${sortBy}&page=${pageToLoad}&limit=12`;

      if (purpose === 'rent') {
        url += `&rentType=${selectedCategory}`;
        if (propertyType !== 'all') url += `&propertyType=${propertyType}`;
        if (onlyShared) url += `&isShared=true`;
        if (sharedGender !== 'all') url += `&sharedGender=${sharedGender}`;
        if (suitableFor !== 'all') url += `&suitableFor=${suitableFor}`;
      } else if (purpose === 'sale') {
        if (propertyType !== 'all') url += `&propertyType=${propertyType}`;
      } else if (purpose === 'hotel') {
        if (hotelCheckIn && hotelCheckOut && hotelCheckOut > hotelCheckIn) {
          url += `&checkIn=${hotelCheckIn}&checkOut=${hotelCheckOut}`;
        }
      }

      if (bedrooms !== 'all') url += `&bedrooms=${bedrooms}`;
      if (utilityFilters.separateMeter) url += `&separateMeter=true`;
      if (utilityFilters.solarOrUps) url += `&solarOrUps=true`;
      if (utilityFilters.suiGas) url += `&suiGas=true`;
      if (utilityFilters.wifi) url += `&wifi=true`;

      const res = await axios.get(url);
      const fetched = res.data.houses || [];

      if (append) {
        setHouses((prev) => [...prev, ...fetched]);
      } else {
        setHouses(fetched);
      }
      setPage(pageToLoad);
      setTotalHouses(res.data.total ?? fetched.length);
      setHasMore(Boolean(res.data.hasMore));
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHouses(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchHouses(1, false);
  }, [
    purpose,
    debouncedSearch,
    selectedCategory,
    propertyType,
    onlyShared,
    sharedGender,
    maxPrice,
    bedrooms,
    suitableFor,
    utilityFilters,
    sortBy,
    hotelCheckIn,
    hotelCheckOut,
  ]);

  const handleAiSearch = async () => {
    if (!citySearch.trim()) {
      alert(
        lang === 'en'
          ? 'Write something first, e.g. "Lahore 25k solar boys room"'
          : 'پہلے کچھ لکھیں، جیسے "Lahore mein 25k tak solar room"'
      );
      return;
    }

    setAiLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/ai/smart-search`, { query: citySearch });
      const { filters, summary } = res.data;

      const resolvedAiPurpose =
        filters.purpose === 'hotel' || filters.propertyType === 'hotel'
          ? 'hotel'
          : filters.purpose === 'sale' || filters.purpose === 'rent'
          ? filters.purpose
          : purpose;

      setPurpose(resolvedAiPurpose);
      setPropertyType(
        filters.propertyType && filters.propertyType !== 'hotel'
          ? filters.propertyType
          : 'all'
      );

      const nextSearch = filters.search || '';
      setCitySearch(nextSearch);
      setDebouncedSearch(nextSearch);
      setMaxPrice(Number(filters.maxPrice) || getDefaultMaxPrice(resolvedAiPurpose));
      setBedrooms(filters.bedrooms || 'all');
      setSelectedCategory(filters.rentType || 'all');
      setSuitableFor(filters.suitableFor || 'all');
      setOnlyShared(Boolean(filters.isShared));
      setSharedGender(filters.sharedGender || 'all');
      setUtilityFilters({
        separateMeter: Boolean(filters.utilities?.separateMeter),
        solarOrUps: Boolean(filters.utilities?.solarOrUps),
        suiGas: Boolean(filters.utilities?.suiGas),
        wifi: Boolean(filters.utilities?.wifi),
      });

      setAiBanner(summary);
    } catch (err) {
      alert('AI Search Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setAiLoading(false);
    }
  };

  const handleNearMe = async () => {
    setLocating(true);
    try {
      const { city } = await getLiveLocation();
      if (city) {
        setCitySearch(city);
        setDebouncedSearch(city);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setLocating(false);
    }
  };

  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice search is not supported in this browser. Please use Google Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'ur' ? 'ur-PK' : 'en-PK';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceNotice(
        lang === 'en'
          ? 'Listening... Speak any city or area name!'
          : 'سن رہے ہیں... کسی بھی شہر یا علاقے کا نام بولیں!'
      );
    };

    recognition.onresult = (event) => {
      let spokenText = event.results[0][0].transcript.trim();
      let cleaned = spokenText
        .replace(/(میں|کا|کے|کو|چاہیے|فلیٹ|مکان|گھر|کمرہ|ہوٹل|پلاٹ|خریدنا|in|for|rent|buy|sale|hotel|house|flat|room|plot)/gi, '')
        .trim();

      let finalKeyword =
        commonUrduWords[cleaned] || commonUrduWords[spokenText] || cleaned || spokenText;

      setCitySearch(finalKeyword);
      setDebouncedSearch(finalKeyword);
      setVoiceNotice(`Searching for: "${finalKeyword}"`);
      setTimeout(() => setVoiceNotice(''), 3000);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setVoiceNotice('');
    };

    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const resetFilters = () => {
    setCitySearch('');
    setDebouncedSearch('');
    setSelectedCategory('all');
    setPropertyType('all');
    setOnlyShared(false);
    setSharedGender('all');
    setMaxPrice(getDefaultMaxPrice(purpose));
    setBedrooms('all');
    setSuitableFor('all');
    setSortBy('recommended');
    setHotelCheckIn('');
    setHotelCheckOut('');
    setAiBanner('');
    setUtilityFilters({
      separateMeter: false,
      solarOrUps: false,
      suiGas: false,
      wifi: false,
    });
  };

  const renderInFeedAdCard = (ad) => (
    <div
      className="house-card"
      onClick={() => handleAdClick(ad)}
      style={{
        cursor: 'pointer',
        border: '2px solid #93c5fd',
        background: 'linear-gradient(180deg, #eff6ff 0%, #ffffff 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ position: 'relative' }}>
        <img src={ad.imageUrl} alt={ad.title} className="house-img" loading="lazy" />
        <span
          style={{
            position: 'absolute',
            top: '10px',
            left: '10px',
            background: '#0f172a',
            color: '#fde047',
            fontSize: '10px',
            fontWeight: '800',
            padding: '4px 9px',
            borderRadius: '8px',
          }}
        >
          📢 SPONSORED AD
        </span>
      </div>
      <div className="house-info">
        {ad.businessName && (
          <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#2563eb', textTransform: 'uppercase' }}>
            {ad.businessName}
          </div>
        )}
        <div className="house-title" style={{ fontSize: '16px', marginTop: '4px' }}>{ad.title}</div>
        {ad.subtitle && (
          <p style={{ fontSize: '12.5px', color: '#475569', margin: '6px 0 10px' }}>{ad.subtitle}</p>
        )}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12.5px', fontWeight: 'bold', color: '#1d4ed8' }}>
          <ExternalLink size={14} /> Learn More / Contact
        </div>
      </div>
    </div>
  );

  return (
    <div className="hr-home-root">
      <style>{`
        .hr-home-root {
          overflow-x: hidden;
          width: 100%;
        }
        .hr-home-root *, .hr-home-root *::before, .hr-home-root *::after {
          box-sizing: border-box;
        }
        @keyframes hr-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }
        .hr-skeleton {
          background: #e2e8f0;
          animation: hr-pulse 1.3s ease-in-out infinite;
          border-radius: 8px;
        }
        .hr-hero-tabs {
          display: inline-flex;
          background: rgba(15, 23, 42, 0.48);
          padding: 4px;
          border-radius: 14px;
          gap: 4px;
          margin-bottom: 14px;
          border: 1px solid rgba(255, 255, 255, 0.22);
          backdrop-filter: blur(6px);
          flex-wrap: wrap;
          justify-content: center;
          max-width: 100%;
        }
        .hr-search-box {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          width: 100%;
          max-width: 780px;
          margin: 0 auto;
          padding: 10px 12px;
          border-radius: 18px;
        }
        .hr-search-actions {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          flex-wrap: wrap;
          flex: 0 1 auto;
        }
        .hr-cat-wrap {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 10px 16px 6px;
        }
        .hr-cat-scroll {
          display: flex;
          align-items: center;
          gap: 8px;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          padding: 4px 2px 8px;
          justify-content: flex-start;
        }
        .hr-cat-scroll::-webkit-scrollbar {
          display: none;
        }
        .hr-pill {
          flex-shrink: 0;
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 9px 14px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .hr-filter-panel {
          max-width: 820px;
          width: 100%;
          margin: 10px auto 0;
          padding: 16px;
          background: #f8fafc;
          border-radius: 16px;
          border: 1px solid #cbd5e1;
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.06);
        }
        .hr-filter-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
          gap: 12px;
        }
        .hr-banner-wrap {
          max-width: 1200px;
          margin: 14px auto 0;
          padding: 0 16px;
        }
        .hr-top-ad {
          cursor: pointer;
          background: #ffffff;
          border-radius: 14px;
          border: 1.5px solid #cbd5e1;
          overflow: hidden;
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08);
        }
        .hr-top-ad-img {
          width: 240px;
          height: 130px;
          object-fit: cover;
          flex: 0 0 auto;
        }

        @media (min-width: 960px) {
          .hr-cat-scroll {
            flex-wrap: wrap;
            justify-content: center;
            overflow-x: visible;
          }
        }
        @media (max-width: 640px) {
          .hr-search-box {
            padding: 10px;
            border-radius: 14px;
          }
          .hr-search-actions {
            width: 100%;
            justify-content: space-between;
          }
          .hr-cat-wrap {
            padding: 8px 12px 4px;
          }
          .hr-pill {
            padding: 8px 12px;
            font-size: 12.5px;
          }
          .hr-banner-wrap {
            padding: 0 12px;
          }
          .hr-top-ad-img {
            width: 100%;
            height: 150px;
          }
        }
      `}</style>

      <div className="hero" style={{ padding: 'clamp(22px, 4.5vw, 46px) 14px' }}>
        <h1 className="hero-heading" style={{ fontSize: 'clamp(21px, 4.2vw, 38px)', lineHeight: '1.25', margin: '0 0 10px' }}>
          {purpose === 'hotel'
            ? lang === 'en'
              ? 'Book Hotels & Daily Rooms Across Pakistan'
              : 'پاکستان بھر میں ہوٹلز اور روزانہ کے کمرے بُک کریں'
            : purpose === 'sale'
            ? lang === 'en'
              ? 'Buy Homes, Flats, Shops & Plots Across Pakistan'
              : 'پاکستان بھر میں من پسند گھر، فلیٹ، دکانیں اور پلاٹ خریدیں'
            : lang === 'en'
            ? 'Find Monthly Homes, Shops & Rooms Across Pakistan'
            : 'پاکستان بھر میں ماہانہ کرایہ کے گھر اور دکانیں حاصل کریں'}
        </h1>

        <p className="hero-subtitle" style={{ fontSize: 'clamp(13px, 2.3vw, 16px)', maxWidth: '640px', margin: '0 auto 16px', padding: '0 8px' }}>
          {purpose === 'hotel'
            ? lang === 'en'
              ? 'Book directly with Hotel Managers — 0% online fee, pay when you arrive!'
              : 'ہوٹل سے براہِ راست کمرہ بُک کریں — ابھی 0 روپے، پیسے پہنچ کر دیں!'
            : purpose === 'sale'
            ? lang === 'en'
              ? 'Verified owners, direct deals & 0% dealer commission!'
              : 'مالکان سے براہِ راست تصدیق شدہ پراپرٹی، بغیر اضافی کمیشن کے خریدیں!'
            : lang === 'en'
            ? 'Try AI Search: e.g. "Lahore 25k solar boys room" or speak any area!'
            : 'AI سرچ آزمائیں: جیسے "Lahore mein 25k tak solar wala boys room"'}
        </p>

        {/* 3 Separate Switcher Tabs: Rent | Hotels | Buy */}
        <div className="hr-hero-tabs">
          <button
            type="button"
            onClick={() => handlePurposeSwitch('rent')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '10px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '13px',
              background: purpose === 'rent' ? '#ffffff' : 'transparent',
              color: purpose === 'rent' ? '#1d4ed8' : '#ffffff',
            }}
          >
            <Building2 size={15} />
            {lang === 'en' ? 'Monthly Rent' : 'ماہانہ کرایہ'}
          </button>

          <button
            type="button"
            onClick={() => handlePurposeSwitch('hotel')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '10px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '13px',
              background: purpose === 'hotel' ? '#ffffff' : 'transparent',
              color: purpose === 'hotel' ? '#7c3aed' : '#ffffff',
            }}
          >
            <Hotel size={15} />
            {lang === 'en' ? 'Hotels / Daily' : 'ہوٹلز / روزانہ'}
          </button>

          <button
            type="button"
            onClick={() => handlePurposeSwitch('sale')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '10px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '13px',
              background: purpose === 'sale' ? '#ffffff' : 'transparent',
              color: purpose === 'sale' ? '#047857' : '#ffffff',
            }}
          >
            <Tag size={15} />
            {lang === 'en' ? 'Buy Property' : 'پراپرٹی خریدیں'}
          </button>
        </div>

        {/* Search Container */}
        <div className="unified-search-container hr-search-box">
          <div className="unified-input-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 220px', minWidth: 0 }}>
            <Search color="#64748b" size={19} style={{ flexShrink: 0 }} />
            <input
              type="text"
              placeholder={
                purpose === 'hotel'
                  ? lang === 'en'
                    ? 'Search Murree, Swat, Hunza, Lahore, Islamabad...'
                    : 'مری، سوات، ہنزہ، لاہور یا اسلام آباد تلاش کریں...'
                  : purpose === 'sale'
                  ? lang === 'en'
                    ? 'Try: "DHA 5 marla plot" or "Bahria 2 crore"...'
                    : 'شہر یا علاقہ لکھیں، جیسے DHA, Bahria Town...'
                  : lang === 'en'
                  ? 'Try: "Lahore 25k solar room" or city...'
                  : 'لکھیں: "Lahore 25k solar room" یا شہر...'
              }
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              style={{ width: '100%', minWidth: 0, border: 'none', outline: 'none', fontSize: '14px', background: 'transparent' }}
            />
          </div>

          <div className="hr-search-actions">
            <button
              type="button"
              onClick={handleAiSearch}
              disabled={aiLoading}
              title="Smart AI Search (Roman Urdu / English)"
              style={{
                background: 'linear-gradient(135deg, #7c3aed, #2563eb)',
                color: '#ffffff',
                border: 'none',
                padding: '8px 12px',
                borderRadius: '999px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '12px',
                fontWeight: 'bold',
                whiteSpace: 'nowrap',
              }}
            >
              {aiLoading ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
              <span>AI Search</span>
            </button>

            <button
              type="button"
              className={`btn-mic ${isListening ? 'listening' : ''}`}
              onClick={handleVoiceSearch}
              title="Click to Speak any Area/City"
              style={{ flexShrink: 0 }}
            >
              {isListening ? <MicOff size={19} /> : <Mic size={19} />}
            </button>

            <button
              type="button"
              onClick={handleNearMe}
              disabled={locating}
              title="Find Stays Near My Live Location"
              style={{
                background: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
                padding: '8px 10px',
                borderRadius: '999px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '12px',
                fontWeight: 'bold',
                whiteSpace: 'nowrap',
              }}
            >
              <MapPin size={15} /> {locating ? '...' : 'Near Me'}
            </button>

            <button
              className={`unified-filter-btn ${showFilterPanel ? 'active' : ''}`}
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              <SlidersHorizontal size={16} />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* 📅 Hotels Date-Wise Availability Search */}
        {purpose === 'hotel' && (
          <div
            style={{
              maxWidth: '780px',
              width: '100%',
              margin: '10px auto 0',
              background: 'rgba(15, 23, 42, 0.52)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(8px)',
              padding: '10px 14px',
              borderRadius: '14px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              color: '#fff',
            }}
          >
            <span style={{ fontSize: '12.5px', fontWeight: '700', whiteSpace: 'nowrap' }}>
              📅 {lang === 'en' ? 'Check Availability:' : 'خالی کمرے چیک کریں:'}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <input
                type="date"
                min={todayStr}
                value={hotelCheckIn}
                onChange={(e) => {
                  const val = e.target.value;
                  setHotelCheckIn(val);
                  if (val && (!hotelCheckOut || val >= hotelCheckOut)) {
                    setHotelCheckOut(addDaysLocalYMD(val, 1));
                  }
                }}
                aria-label="Check-in date"
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              />
              <span style={{ fontSize: '12px', opacity: 0.85 }}>→</span>
              <input
                type="date"
                min={hotelCheckIn ? addDaysLocalYMD(hotelCheckIn, 1) : todayStr}
                value={hotelCheckOut}
                onChange={(e) => setHotelCheckOut(e.target.value)}
                aria-label="Check-out date"
                style={{
                  padding: '6px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              />

              {(hotelCheckIn || hotelCheckOut) && (
                <button
                  type="button"
                  onClick={() => {
                    setHotelCheckIn('');
                    setHotelCheckOut('');
                  }}
                  style={{
                    background: 'rgba(239, 68, 68, 0.88)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '6px 10px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                  }}
                >
                  ✕ Clear
                </button>
              )}
            </div>
          </div>
        )}

        {aiBanner && (
          <div style={{ maxWidth: '720px', width: '92%', margin: '12px auto 0', background: 'rgba(124, 58, 237, 0.16)', border: '1px solid rgba(167, 139, 250, 0.5)', color: '#ffffff', padding: '8px 12px', borderRadius: '10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <Sparkles size={15} color="#fde047" style={{ flexShrink: 0 }} />
            <span><b>AI Applied:</b> {aiBanner}</span>
            <button type="button" onClick={resetFilters} style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none', borderRadius: '6px', padding: '2px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
              Clear
            </button>
          </div>
        )}

        {voiceNotice && (
          <div className="listening-banner">
            <Volume2 size={16} />
            <span>{voiceNotice}</span>
          </div>
        )}
      </div>

      {/* 🏙️ 1-Click Popular Cities Quick Bar */}
      <div className="hr-cat-wrap" style={{ paddingBottom: 0 }}>
        <div className="hr-cat-scroll">
          {(purpose === 'hotel' ? POPULAR_CITIES_HOTELS : POPULAR_CITIES_RENT_SALE).map((cityName) => {
            const isAll = cityName === 'All Cities';
            const active = isAll
              ? citySearch.trim() === ''
              : citySearch.trim().toLowerCase() === cityName.toLowerCase();

            return (
              <button
                key={cityName}
                type="button"
                className="hr-pill"
                onClick={() => {
                  const val = isAll ? '' : cityName;
                  setCitySearch(val);
                  setDebouncedSearch(val);
                }}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  border: active ? '1.5px solid #0f172a' : '1px solid #cbd5e1',
                  background: active ? '#0f172a' : '#f8fafc',
                  color: active ? '#ffffff' : '#334155',
                }}
              >
                {isAll ? '🇵🇰 All Cities' : `📍 ${cityName}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Pills (Responsive on Mobile, iPad Mini & Desktop) */}
      <div className="hr-cat-wrap" style={{ paddingTop: '4px' }}>
        {purpose === 'hotel' ? (
          <div className="hr-cat-scroll">
            <button
              type="button"
              className="hr-pill"
              onClick={resetFilters}
              style={{
                border: !utilityFilters.separateMeter && !utilityFilters.wifi && !utilityFilters.solarOrUps && !utilityFilters.suiGas ? '2px solid #7c3aed' : '1px solid #e2e8f0',
                background: !utilityFilters.separateMeter && !utilityFilters.wifi && !utilityFilters.solarOrUps && !utilityFilters.suiGas ? '#f5f3ff' : '#ffffff',
                color: !utilityFilters.separateMeter && !utilityFilters.wifi && !utilityFilters.solarOrUps && !utilityFilters.suiGas ? '#6d28d9' : '#475569',
              }}
            >
              🏨 All Hotels &amp; Rooms
            </button>

            {[
              { key: 'separateMeter', label: '❄️ AC / Heating' },
              { key: 'wifi', label: '📶 Free WiFi' },
              { key: 'solarOrUps', label: '☀️ Backup Power' },
              { key: 'suiGas', label: '🔥 Hot Water / Gas' },
            ].map((u) => (
              <button
                key={u.key}
                type="button"
                className="hr-pill"
                onClick={() => setUtilityFilters((prev) => ({ ...prev, [u.key]: !prev[u.key] }))}
                style={{
                  border: utilityFilters[u.key] ? '2px solid #7c3aed' : '1px solid #e2e8f0',
                  background: utilityFilters[u.key] ? '#f5f3ff' : '#ffffff',
                  color: utilityFilters[u.key] ? '#6d28d9' : '#475569',
                }}
              >
                {utilityFilters[u.key] ? '✅ ' : ''}{u.label}
              </button>
            ))}
          </div>
        ) : purpose === 'rent' ? (
          <div className="hr-cat-scroll">
            <button
              type="button"
              className="hr-pill"
              onClick={selectAllRentals}
              style={{
                border: selectedCategory === 'all' && propertyType === 'all' && !onlyShared ? '2px solid #0f172a' : '1px solid #e2e8f0',
                background: selectedCategory === 'all' && propertyType === 'all' && !onlyShared ? '#0f172a' : '#ffffff',
                color: selectedCategory === 'all' && propertyType === 'all' && !onlyShared ? '#ffffff' : '#475569',
              }}
            >
              🌟 All Rentals
            </button>

            <button
              type="button"
              className="hr-pill"
              onClick={toggleRentShop}
              style={{
                border: propertyType === 'shop' ? '2px solid #b45309' : '1px solid #e2e8f0',
                background: propertyType === 'shop' ? '#fef3c7' : '#ffffff',
                color: propertyType === 'shop' ? '#b45309' : '#475569',
              }}
            >
              <Store size={15} /> 🏪 Shops for Rent
            </button>

            <button
              type="button"
              className="hr-pill"
              onClick={toggleRentShared}
              style={{
                border: onlyShared ? '2px solid #16a34a' : '1px solid #e2e8f0',
                background: onlyShared ? '#dcfce7' : '#ffffff',
                color: onlyShared ? '#15803d' : '#475569',
              }}
            >
              <GraduationCap size={15} /> 🎓 Shared / Roommates
            </button>

            <button
              type="button"
              className="hr-pill"
              onClick={() => toggleRentDuration('monthly')}
              style={{
                border: selectedCategory === 'monthly' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                background: selectedCategory === 'monthly' ? '#eff6ff' : '#ffffff',
                color: selectedCategory === 'monthly' ? '#2563eb' : '#475569',
              }}
            >
              <Building2 size={15} /> 🏢 Monthly Rentals
            </button>

            <button
              type="button"
              className="hr-pill"
              onClick={() => toggleRentDuration('yearly')}
              style={{
                border: selectedCategory === 'yearly' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                background: selectedCategory === 'yearly' ? '#eff6ff' : '#ffffff',
                color: selectedCategory === 'yearly' ? '#2563eb' : '#475569',
              }}
            >
              <HomeIcon size={15} /> 🏡 Yearly Leases
            </button>
          </div>
        ) : (
          <div className="hr-cat-scroll">
            {[
              { key: 'all', label: '🌟 All For Sale', icon: null },
              { key: 'house', label: '🏡 Houses / Villas', icon: <HomeIcon size={15} /> },
              { key: 'flat', label: '🏢 Flats / Apartments', icon: <Building2 size={15} /> },
              { key: 'portion', label: '🚪 Portions', icon: <Layers size={15} /> },
              { key: 'shop', label: '🏪 Shops', icon: <Store size={15} /> },
              { key: 'plot', label: '📐 Plots / Land', icon: <MapPin size={15} /> },
              { key: 'commercial', label: '🏬 Commercial', icon: <Building2 size={15} /> },
            ].map((cat) => (
              <button
                key={cat.key}
                type="button"
                className="hr-pill"
                onClick={() => setPropertyType(cat.key)}
                style={{
                  border: propertyType === cat.key ? '2px solid #047857' : '1px solid #e2e8f0',
                  background: propertyType === cat.key ? '#ecfdf5' : '#ffffff',
                  color: propertyType === cat.key ? '#047857' : '#475569',
                }}
              >
                {cat.icon} {cat.label}
              </button>
            ))}
          </div>
        )}

        {showFilterPanel && (
          <div className="hr-filter-panel">
            <div className="hr-filter-grid">
              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e293b', display: 'block', marginBottom: '6px' }}>
                  {purpose === 'hotel' ? 'Max Per Night:' : 'Max Budget:'}{' '}
                  <b style={{ color: purpose === 'sale' ? '#047857' : purpose === 'hotel' ? '#7c3aed' : '#2563eb' }}>
                    PKR {formatPKR(maxPrice)}
                  </b>
                </label>
                <input
                  type="range"
                  min={purpose === 'sale' ? 1000000 : purpose === 'hotel' ? 1000 : 5000}
                  max={purpose === 'sale' ? 150000000 : purpose === 'hotel' ? 50000 : 300000}
                  step={purpose === 'sale' ? 500000 : purpose === 'hotel' ? 500 : 2000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e293b', display: 'block', marginBottom: '6px' }}>
                  {purpose === 'hotel' ? 'Rooms / Beds:' : 'Bedrooms:'}
                </label>
                <select value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}>
                  <option value="all">Any</option>
                  <option value="1">1+</option>
                  <option value="2">2+</option>
                  <option value="3">3+</option>
                  <option value="4">4+</option>
                </select>
              </div>

              {purpose === 'rent' && (
                <>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#1e293b', display: 'block', marginBottom: '6px' }}>Preference:</label>
                    <select value={suitableFor} onChange={(e) => setSuitableFor(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}>
                      <option value="all">Show All</option>
                      <option value="family">👨‍👩‍👧‍👦 Families Only</option>
                      <option value="bachelors">👤 Bachelors Allowed</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#166534', display: 'block', marginBottom: '6px' }}>🎓 Roommate Gender:</label>
                    <select
                      value={sharedGender}
                      onChange={(e) => {
                        setSharedGender(e.target.value);
                        if (e.target.value !== 'all') {
                          setOnlyShared(true);
                          setPropertyType('all');
                          setSelectedCategory('all');
                        }
                      }}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #86efac', fontSize: '13px' }}
                    >
                      <option value="all">Any</option>
                      <option value="boys">👨 Boys / Male</option>
                      <option value="girls">👩 Girls / Female</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
              {[
                { key: 'separateMeter', label: purpose === 'hotel' ? '❄️ AC / Heating' : '⚡ Separate Meter' },
                { key: 'solarOrUps', label: '☀️ Solar / UPS' },
                { key: 'suiGas', label: '🔥 Gas / Hot Water' },
                { key: 'wifi', label: '📶 WiFi' },
              ].map((u) => (
                <button
                  key={u.key}
                  type="button"
                  onClick={() => setUtilityFilters((prev) => ({ ...prev, [u.key]: !prev[u.key] }))}
                  style={{
                    padding: '6px 12px', borderRadius: '999px', cursor: 'pointer', fontSize: '12px', fontWeight: '600',
                    border: utilityFilters[u.key] ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    background: utilityFilters[u.key] ? '#eff6ff' : '#ffffff',
                    color: utilityFilters[u.key] ? '#1d4ed8' : '#475569',
                  }}
                >
                  {utilityFilters[u.key] ? '✅ ' : ''}{u.label}
                </button>
              ))}
            </div>

            <div style={{ textAlign: 'end', marginTop: '15px' }}>
              <button type="button" onClick={resetFilters} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <RotateCcw size={14} /> Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Reverse Demand Banner (Rent اور Buy پر دکھے، Hotels پر نہیں) */}
      {purpose !== 'hotel' && (
        <div className="hr-banner-wrap">
          <div style={{
            background: purpose === 'sale'
              ? 'linear-gradient(135deg, #064e3b, #065f46)'
              : 'linear-gradient(135deg, #1e1b4b, #312e81)',
            color: 'white', padding: '16px 20px', borderRadius: '14px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            flexWrap: 'wrap', gap: '14px', boxShadow: '0 6px 20px rgba(30, 27, 75, 0.25)',
            border: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <div style={{ flex: '1 1 260px' }}>
              <span style={{ fontSize: '11px', background: '#eab308', color: '#000', padding: '2px 8px', borderRadius: '10px', fontWeight: 'bold' }}>
                {purpose === 'sale' ? '🌟 REVERSE BUYING' : '🌟 REVERSE RENTAL'}
              </span>
              <h3 style={{ margin: '6px 0 2px', fontSize: 'clamp(16px, 2.5vw, 18px)' }}>
                {purpose === 'sale'
                  ? (lang === 'en' ? "Looking to buy a home or plot? Post your demand!" : 'خریداری کے لیے من پسند پراپرٹی نہیں مل رہی؟ اپنی ڈیمانڈ پوسٹ کریں!')
                  : (lang === 'en' ? "Can't find your ideal home? Post what you need!" : 'من پسند گھر نہیں مل رہا؟ اپنی ڈیمانڈ پوسٹ کریں!')}
              </h3>
              <p style={{ margin: 0, fontSize: '13px', opacity: 0.85 }}>
                {lang === 'en'
                  ? 'Post your area and budget. Verified owners will send offers directly to you!'
                  : 'اپنا بجٹ اور علاقہ لکھیں، مالکان ڈیلرز کے بغیر خود آپ سے رابطہ کر کے گھر پیش کریں گے۔'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => navigate('/post-request')}
                style={{
                  background: '#eab308', color: '#0f172a', border: 'none',
                  padding: '10px 16px', borderRadius: '8px', fontWeight: 'bold',
                  fontSize: '13.5px', cursor: 'pointer', whiteSpace: 'nowrap',
                  boxShadow: '0 2px 8px rgba(234, 179, 8, 0.3)'
                }}
              >
                ✍️ {lang === 'en' ? 'Post Demand' : 'مجھے گھر چاہیے'}
              </button>

              <button
                type="button"
                onClick={() => navigate('/wanted')}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)',
                  padding: '10px 16px', borderRadius: '8px', fontWeight: 'bold',
                  fontSize: '13.5px', cursor: 'pointer', whiteSpace: 'nowrap'
                }}
              >
                👀 {lang === 'en' ? 'View All Demands' : 'تمام ڈیمانڈز دیکھیں'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOP SPONSORED BANNER AD */}
      {topAds.length > 0 && (
        <div className="hr-banner-wrap">
          {topAds.slice(0, 1).map((ad) => (
            <div key={ad._id} onClick={() => handleAdClick(ad)} className="hr-top-ad">
              <img src={ad.imageUrl} alt={ad.title} loading="lazy" className="hr-top-ad-img" />
              <div style={{ flex: '1 1 240px', padding: '14px 18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '10px', fontWeight: '800', background: '#fef3c7', color: '#b45309', padding: '2px 8px', borderRadius: '6px' }}>
                    SPONSORED
                  </span>
                  {ad.businessName && (
                    <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#2563eb' }}>{ad.businessName}</span>
                  )}
                </div>
                <h4 style={{ margin: '0 0 4px', fontSize: '16px', color: '#0f172a' }}>{ad.title}</h4>
                {ad.subtitle && <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>{ad.subtitle}</p>}
              </div>
              <div style={{ padding: '12px 18px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#0f172a', color: '#fff', padding: '9px 15px', borderRadius: '9px', fontSize: '13px', fontWeight: 'bold' }}>
                  Visit <ExternalLink size={14} />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="container" style={{ position: 'relative', minHeight: '500px', marginTop: '18px', paddingBottom: '100px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '15px' }}>
          <h2 style={{ fontSize: 'clamp(17px, 3.5vw, 21px)', margin: 0 }}>
            {viewMode === 'grid'
              ? `${
                  purpose === 'hotel'
                    ? 'Hotels & Daily Stays'
                    : purpose === 'sale'
                    ? 'Properties For Sale'
                    : propertyType === 'shop'
                    ? 'Shops For Rent'
                    : 'Monthly Rental Homes'
                } (${loadingHouses ? '...' : totalHouses})`
              : 'Interactive Map of Pakistan 🇵🇰'}
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {viewMode === 'grid' && (
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort properties"
                style={{
                  padding: '7px 12px',
                  borderRadius: '999px',
                  border: '1.5px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <option value="recommended">
                  {lang === 'en' ? '✨ Sort: Recommended' : '✨ تجویز کردہ'}
                </option>
                <option value="price_asc">
                  {lang === 'en' ? '💰 Price: Low to High' : '💰 کم قیمت پہلے'}
                </option>
                <option value="price_desc">
                  {lang === 'en' ? '💎 Price: High to Low' : '💎 زیادہ قیمت پہلے'}
                </option>
                <option value="rating">
                  {lang === 'en' ? '⭐ Top Rated' : '⭐ بہترین ریٹنگ'}
                </option>
                <option value="newest">
                  {lang === 'en' ? '🆕 Newest First' : '🆕 تازہ ترین'}
                </option>
              </select>
            )}

            <button
              type="button"
              onClick={() => navigate('/advertise')}
              style={{
                background: '#fefce8',
                color: '#854d0e',
                border: '1px solid #fde047',
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Megaphone size={14} />
              {lang === 'en' ? 'Advertise With Us' : 'اپنا اشتہار لگوائیں'}
            </button>
          </div>
        </div>

        {viewMode === 'grid' ? (
          loadingHouses ? (
            <div className="houses-grid">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="house-card" style={{ padding: '12px' }}>
                  <div className="hr-skeleton" style={{ width: '100%', height: '190px', marginBottom: '12px' }} />
                  <div className="hr-skeleton" style={{ width: '55%', height: '20px', marginBottom: '10px' }} />
                  <div className="hr-skeleton" style={{ width: '85%', height: '16px', marginBottom: '8px' }} />
                  <div className="hr-skeleton" style={{ width: '65%', height: '14px' }} />
                </div>
              ))}
            </div>
          ) : houses.length === 0 ? (
            <div className="house-card" style={{ padding: '35px 20px', textAlign: 'center' }}>
              <p style={{ color: '#64748b' }}>
                {purpose === 'hotel'
                  ? hotelCheckIn && hotelCheckOut
                    ? 'No hotels available for your selected dates. Try different dates or reset filters.'
                    : 'No hotels or daily rooms found. Try resetting filters.'
                  : 'No properties found. Try resetting filters.'}
              </p>
              <button type="button" className="btn-secondary" onClick={resetFilters} style={{ marginTop: '10px' }}>Reset All Filters</button>
            </div>
          ) : (
            <>
              <div className="houses-grid">
                {houses.map((house, idx) => (
                  <Fragment key={house._id}>
                    <HouseCard house={house} />
                    {idx === 2 && inFeedAds[0] && renderInFeedAdCard(inFeedAds[0])}
                  </Fragment>
                ))}
              </div>

              {hasMore && (
                <div style={{ textAlign: 'center', marginTop: '28px' }}>
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => fetchHouses(page + 1, true)}
                    className="btn-primary"
                    style={{ padding: '12px 28px', fontSize: '14px', fontWeight: 'bold', borderRadius: '999px' }}
                  >
                    {loadingMore
                      ? 'Loading more...'
                      : lang === 'en'
                      ? `Load More (${totalHouses - houses.length} left)`
                      : `مزید دیکھیں (${totalHouses - houses.length} باقی)`}
                  </button>
                </div>
              )}
            </>
          )
        ) : (
          <MapView houses={houses} />
        )}

        <button
          type="button"
          className="btn-floating-map"
          onClick={() => setViewMode(viewMode === 'grid' ? 'map' : 'grid')}
          style={{ bottom: '80px' }}
        >
          {viewMode === 'grid' ? (
            <>
              <Map size={18} />
              {lang === 'en' ? 'Show Map' : 'نقشہ دیکھیں'}
            </>
          ) : (
            <>
              <List size={18} />
              {lang === 'en' ? 'Show List' : 'لسٹ دیکھیں'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Home;