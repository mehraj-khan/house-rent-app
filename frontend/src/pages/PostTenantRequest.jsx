/* eslint-disable */
import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Send, ArrowLeft, Sparkles, Building2, Tag } from 'lucide-react';

const API_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : 'https://house-rent-app-ten.vercel.app';

const formatPKR = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `${(num / 10000000).toFixed(2)} Crore`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)} Lac`;
  return num.toLocaleString();
};

const getLocalTodayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const PostTenantRequest = () => {
  const { currentUser, lang } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const todayStr = getLocalTodayStr();

  const [formData, setFormData] = useState({
    purpose: 'rent', // 'rent' | 'sale'
    propertyType: 'house', // 'house' | 'flat' | 'portion' | 'shop' | 'plot' | 'commercial'
    areaSize: '',
    areaUnit: 'Marla',
    city: '',
    area: '',
    budgetMin: '',
    budgetMax: '',
    bedrooms: 2,
    tenantType: 'family',
    familyMembers: 3,
    moveInDate: '',
    description: '',
  });

  const isBuy = formData.purpose === 'sale';
  const isShop = formData.propertyType === 'shop';
  const isCommercial = formData.propertyType === 'commercial';
  const isPlot = formData.propertyType === 'plot';
  const isNoRoomCategory = isPlot || isCommercial || isShop;

  const handlePurposeChange = (nextPurpose) => {
    setFormData((prev) => ({
      ...prev,
      purpose: nextPurpose,
      propertyType: nextPurpose === 'rent' && prev.propertyType === 'plot' ? 'house' : prev.propertyType,
      budgetMin: '',
      budgetMax: '',
    }));
  };

  const handlePropertyTypeChange = (ptKey) => {
    setFormData((prev) => ({
      ...prev,
      propertyType: ptKey,
      areaUnit: ptKey === 'shop' || ptKey === 'commercial' ? 'Sq. Ft' : 'Marla',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert(lang === 'en' ? 'Please log in first to post your requirement!' : 'ڈیمانڈ پوسٹ کرنے کے لیے پہلے لاگ ان کریں!');
      navigate('/login');
      return;
    }

    if (Number(formData.budgetMin) > Number(formData.budgetMax)) {
      alert(
        lang === 'en'
          ? 'Max budget should be greater than or equal to Min budget.'
          : 'زیادہ سے زیادہ بجٹ کم سے کم بجٹ سے بڑا یا برابر ہونا چاہیے۔'
      );
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API_URL}/api/tenant-requests/create`, {
        ...formData,
        bedrooms: isNoRoomCategory ? 0 : Number(formData.bedrooms) || 2,
        familyMembers: isBuy || isNoRoomCategory ? 1 : Number(formData.familyMembers) || 1,
        tenantType: isBuy || isNoRoomCategory ? 'family' : formData.tenantType,
        moveInDate: formData.moveInDate || todayStr,
        tenantId: currentUser.id || currentUser._id,
      });

      alert(
        isBuy
          ? 'Buyer requirement posted! Property owners will now send you matching offers 🏷️📢'
          : 'Requirement posted successfully! Owners will now send offers to your demand 📢🎉'
      );
      navigate('/wanted');
    } catch (err) {
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ptr-wrapper">
      <style>{`
        .ptr-wrapper {
          width: 100%;
          max-width: 660px;
          margin: 24px auto 80px;
          padding: 0 16px;
          box-sizing: border-box;
        }
        .ptr-wrapper *, .ptr-wrapper *::before, .ptr-wrapper *::after {
          box-sizing: border-box;
        }
        .ptr-card {
          padding: 26px;
          border-radius: 16px;
        }
        .ptr-input {
          width: 100%;
          padding: 10px 12px;
          margin-top: 4px;
          border-radius: 8px;
          border: 1px solid #cbd5e1;
          font-size: 15px;
          background: #ffffff;
          color: #0f172a;
          outline: none;
        }
        .ptr-input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
        }
        .ptr-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        @media (max-width: 540px) {
          .ptr-wrapper {
            margin: 14px auto 76px;
            padding: 0 12px;
          }
          .ptr-card {
            padding: 16px;
          }
          .ptr-grid-2 {
            grid-template-columns: 1fr;
            gap: 10px;
          }
        }
      `}</style>

      <button
        type="button"
        onClick={() => navigate(-1)}
        className="btn-outline"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}
      >
        <ArrowLeft size={16} /> {lang === 'en' ? 'Back' : 'واپس'}
      </button>

      <div className="house-card ptr-card">
        <div
          style={{
            background: isBuy
              ? 'linear-gradient(135deg, #064e3b, #065f46)'
              : 'linear-gradient(135deg, #0f172a, #1e3a8a)',
            color: '#fff',
            padding: '18px 20px',
            borderRadius: '12px',
            marginBottom: '18px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 'clamp(18px, 3.5vw, 22px)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles color="#eab308" style={{ flexShrink: 0 }} />
            <span>
              {isBuy
                ? lang === 'en'
                  ? 'Post What You Want to Buy (خریداری ڈیمانڈ)'
                  : 'خریداری کی ڈیمانڈ پوسٹ کریں'
                : lang === 'en'
                ? 'Post What You Need to Rent (کرایہ ڈیمانڈ)'
                : 'کرایہ کے لیے اپنی ڈیمانڈ پوسٹ کریں'}
            </span>
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: '13px', opacity: 0.9, lineHeight: '1.45' }}>
            {lang === 'en'
              ? 'Stop searching and calling dealers. Post your exact budget and location, and verified owners will send offers directly to you!'
              : 'ڈیلرز کو کال کرنے کی ضرورت نہیں۔ اپنا بجٹ اور علاقہ لکھیں، مالکان خود آپ کو پیشکش بھیجیں گے!'}
          </p>
        </div>

        {/* Purpose Switcher: Need to Rent vs Want to Buy */}
        <div className="ptr-grid-2" style={{ marginBottom: '16px' }}>
          <button
            type="button"
            onClick={() => handlePurposeChange('rent')}
            style={{
              padding: '11px',
              borderRadius: '10px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '13.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              border: !isBuy ? '2px solid #2563eb' : '1px solid #cbd5e1',
              background: !isBuy ? '#eff6ff' : '#fff',
              color: !isBuy ? '#1d4ed8' : '#475569',
            }}
          >
            <Building2 size={16} /> {lang === 'en' ? 'Need to Rent (کرایہ)' : 'کرایہ پر چاہیے'}
          </button>

          <button
            type="button"
            onClick={() => handlePurposeChange('sale')}
            style={{
              padding: '11px',
              borderRadius: '10px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '13.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              border: isBuy ? '2px solid #047857' : '1px solid #cbd5e1',
              background: isBuy ? '#ecfdf5' : '#fff',
              color: isBuy ? '#047857' : '#475569',
            }}
          >
            <Tag size={16} /> {lang === 'en' ? 'Want to Buy (خریداری)' : 'خریدنا ہے'}
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Property Type Selector (including Shop!) */}
          <div>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569', display: 'block', marginBottom: '6px' }}>
              {lang === 'en' ? 'Property Type (کس قسم کی پراپرٹی چاہیے؟):' : 'کس قسم کی پراپرٹی یا دکان چاہیے؟'}
            </label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { key: 'house', label: '🏡 House' },
                { key: 'flat', label: '🏢 Flat / Apt' },
                { key: 'portion', label: '🚪 Portion' },
                { key: 'shop', label: '🏪 Shop' },
                ...(isBuy ? [{ key: 'plot', label: '📐 Plot / Land' }] : []),
                { key: 'commercial', label: '🏬 Commercial' },
              ].map((pt) => {
                const active = formData.propertyType === pt.key;
                return (
                  <button
                    key={pt.key}
                    type="button"
                    onClick={() => handlePropertyTypeChange(pt.key)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '12.5px',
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

          <div className="ptr-grid-2">
            <div>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>City (شہر):</label>
              <input
                type="text"
                required
                placeholder="e.g. Lahore, Islamabad"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="ptr-input"
              />
            </div>

            <div>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>
                {isShop ? 'Market / Bazaar / Area:' : 'Area / Society (علاقہ):'}
              </label>
              <input
                type="text"
                required
                placeholder={isShop ? 'e.g. Hall Road, Saddar, Liberty' : 'e.g. Bahria Town, DHA, Gulberg'}
                value={formData.area}
                onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                className="ptr-input"
              />
            </div>
          </div>

          {/* Required Size (Buy موڈ + Shop + Commercial کے لیے) */}
          {(isBuy || isShop || isCommercial) && (
            <div className="ptr-grid-2">
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>
                  {isShop ? 'Required Shop Size:' : 'Required Size (رقبہ):'}
                </label>
                <input
                  type="text"
                  required={isBuy}
                  placeholder={isShop ? 'e.g. 200, 10x15, 2' : 'e.g. 5, 10, 1'}
                  value={formData.areaSize}
                  onChange={(e) => setFormData({ ...formData, areaSize: e.target.value })}
                  className="ptr-input"
                />
              </div>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Unit:</label>
                <select
                  value={formData.areaUnit}
                  onChange={(e) => setFormData({ ...formData, areaUnit: e.target.value })}
                  className="ptr-input"
                >
                  <option value="Marla">Marla</option>
                  <option value="Kanal">Kanal</option>
                  <option value="Sq. Ft">Sq. Ft</option>
                  <option value="Sq. Yds">Sq. Yds (Gaz)</option>
                </select>
              </div>
            </div>
          )}

          {/* Budget Range */}
          <div style={{ background: isBuy ? '#ecfdf5' : '#f8fafc', padding: '15px', borderRadius: '10px', border: isBuy ? '1px solid #a7f3d0' : '1px solid #e2e8f0' }}>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: isBuy ? '#065f46' : '#1e293b', display: 'block', marginBottom: '6px' }}>
              {isBuy
                ? 'Your Buying Budget Range in PKR (خریداری بجٹ کی رینج):'
                : 'Your Monthly Rent Budget Range (ماہانہ کرایہ بجٹ کی رینج):'}
            </label>
            <div className="ptr-grid-2">
              <div>
                <input
                  type="number"
                  required
                  min="1000"
                  placeholder={isBuy ? 'Min (e.g. 15000000)' : 'Min (e.g. 25000)'}
                  value={formData.budgetMin}
                  onChange={(e) => setFormData({ ...formData, budgetMin: e.target.value })}
                  className="ptr-input"
                  style={{ marginTop: 0 }}
                />
                {Number(formData.budgetMin) > 0 && (
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: isBuy ? '#047857' : '#2563eb' }}>
                    PKR {formatPKR(formData.budgetMin)}
                  </span>
                )}
              </div>
              <div>
                <input
                  type="number"
                  required
                  min="1000"
                  placeholder={isBuy ? 'Max (e.g. 25000000)' : 'Max (e.g. 40000)'}
                  value={formData.budgetMax}
                  onChange={(e) => setFormData({ ...formData, budgetMax: e.target.value })}
                  className="ptr-input"
                  style={{ marginTop: 0 }}
                />
                {Number(formData.budgetMax) > 0 && (
                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: isBuy ? '#047857' : '#2563eb' }}>
                    PKR {formatPKR(formData.budgetMax)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Bedrooms & Preference (Hidden for Shop, Commercial & Plot) */}
          {!isNoRoomCategory && (
            <div className="ptr-grid-2" style={isBuy ? { gridTemplateColumns: '1fr' } : undefined}>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Required Bedrooms (کمرے):</label>
                <select
                  value={formData.bedrooms}
                  onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })}
                  className="ptr-input"
                >
                  <option value="1">1 Bedroom / Room</option>
                  <option value="2">2 Bedrooms</option>
                  <option value="3">3 Bedrooms</option>
                  <option value="4">4+ Bedrooms</option>
                </select>
              </div>

              {!isBuy && (
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Family or Bachelors?</label>
                  <select
                    value={formData.tenantType}
                    onChange={(e) => setFormData({ ...formData, tenantType: e.target.value })}
                    className="ptr-input"
                  >
                    <option value="family">👨‍👩‍👧‍👦 Family</option>
                    <option value="bachelors">👤 Bachelors / Students</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {!isBuy ? (
            <div className="ptr-grid-2" style={isNoRoomCategory ? { gridTemplateColumns: '1fr' } : undefined}>
              {!isNoRoomCategory && (
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>Total Members (کتنے افراد ہیں):</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.familyMembers}
                    onChange={(e) => setFormData({ ...formData, familyMembers: e.target.value })}
                    className="ptr-input"
                  />
                </div>
              )}

              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>
                  {isShop ? 'When do you need the shop?' : 'Target Shift Date (کب شفٹ ہونا ہے):'}
                </label>
                <input
                  type="date"
                  min={todayStr}
                  required
                  value={formData.moveInDate}
                  onChange={(e) => setFormData({ ...formData, moveInDate: e.target.value })}
                  className="ptr-input"
                />
              </div>
            </div>
          ) : (
            <div>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>
                Target Purchase / Deal Timeline (کب تک خریدنا چاہتے ہیں):
              </label>
              <input
                type="date"
                min={todayStr}
                value={formData.moveInDate}
                onChange={(e) => setFormData({ ...formData, moveInDate: e.target.value })}
                className="ptr-input"
              />
            </div>
          )}

          <div>
            <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#475569' }}>
              Special Requirements (خاص ضروریات):
            </label>
            <textarea
              rows="3"
              placeholder={
                isShop && isBuy
                  ? 'e.g. Main road running shop with registry/intiqal and parking...'
                  : isShop
                  ? 'e.g. Corner shop on main road for medical store / garment business with separate meter...'
                  : isBuy
                  ? 'e.g. Cash ready, corner plot or brand new house with registry/intiqal in Bahria Town...'
                  : 'e.g. Need ground portion with car parking and solar/gas preference in Bahria Town...'
              }
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="ptr-input"
              style={{ resize: 'vertical' }}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px',
              minHeight: '48px',
              fontSize: '15px',
              fontWeight: 'bold',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: isBuy ? '#047857' : undefined,
              borderColor: isBuy ? '#047857' : undefined,
            }}
          >
            <Send size={18} />
            {loading
              ? 'Posting...'
              : isShop && isBuy
              ? 'Post Shop Buying Demand 🏪'
              : isShop
              ? 'Post Shop Rent Demand 🏪'
              : isBuy
              ? 'Post Buying Demand (مجھے پراپرٹی خریدنی ہے)'
              : 'Post Rent Requirement (مجھے گھر چاہیے)'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PostTenantRequest;