/* eslint-disable */
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Shield, Save, ArrowLeft, Edit3, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OwnerVerificationCard from '../components/OwnerVerificationCard.jsx';

const API_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : 'https://house-rent-app-ten.vercel.app';

const Profile = () => {
  const { currentUser, login, lang } = useAuth();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const currentUserId = currentUser?.id || currentUser?._id;

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div style={{ maxWidth: '500px', margin: '60px auto', padding: '30px', textAlign: 'center', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.08)' }}>
        <h2>{lang === 'en' ? 'Please Log In' : 'براہ کرم لاگ ان کریں'}</h2>
        <p style={{ color: '#64748b', marginBottom: '20px' }}>
          {lang === 'en' ? 'You need to log in to view your account.' : 'اپنا اکاؤنٹ دیکھنے کے لیے لاگ ان کرنا ضروری ہے۔'}
        </p>
        <button className="btn-primary" onClick={() => navigate('/login')}>
          {lang === 'en' ? 'Go to Login' : 'لاگ ان پر جائیں'}
        </button>
      </div>
    );
  }

  const getRoleLabel = () => {
    if (currentUser.role === 'admin') return '👑 Super Admin';
    if (currentUser.role === 'landlord') return lang === 'en' ? 'Landlord / Host' : 'مالک مکان';
    return lang === 'en' ? 'User / Tenant' : 'صارف / کرایہ دار';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setMessage('');
    try {
      const res = await axios.put(`${API_URL}/api/auth/profile`, {
        userId: currentUserId,
        name,
        phone,
      });
      const token = localStorage.getItem('token');
      login(res.data.user, token);
      setMessage(
        lang === 'en'
          ? 'Profile updated successfully! ✅'
          : 'پروفائل کامیابی سے محفوظ ہو گئی! ✅'
      );
      setIsEditing(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating profile');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div style={{ maxWidth: '680px', margin: '28px auto 80px', padding: '0 16px' }}>
      <button
        className="btn-outline"
        onClick={() => navigate(-1)}
        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '16px' }}
      >
        <ArrowLeft size={16} />
        {lang === 'en' ? 'Back' : 'واپس جائیں'}
      </button>

      <div style={{ background: '#ffffff', borderRadius: '14px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '54px', height: '54px', borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
              <User size={28} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '21px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {currentUser.name}
                {currentUser.isVerified && (
                  <span style={{ fontSize: '11px', background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '999px', fontWeight: '800' }}>
                    ✅ Verified
                  </span>
                )}
              </h2>
              <span style={{ fontSize: '13px', color: '#3b82f6', fontWeight: '600' }}>{getRoleLabel()}</span>
            </div>
          </div>

          {!isEditing && (
            <button
              className="btn-primary"
              onClick={() => { setIsEditing(true); setMessage(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Edit3 size={16} />
              {lang === 'en' ? 'Edit Profile' : 'پروفائل ایڈٹ کریں'}
            </button>
          )}
        </div>

        {message && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#ecfdf5', color: '#065f46', padding: '12px 14px', borderRadius: '8px', marginBottom: '18px', fontSize: '14px' }}>
            <CheckCircle size={18} />
            <span>{message}</span>
          </div>
        )}

        {!isEditing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <User size={18} color="#64748b" />
              <div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>{lang === 'en' ? 'Full Name' : 'پورا نام'}</div>
                <div style={{ fontWeight: '600', color: '#0f172a' }}>{currentUser.name}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <Mail size={18} color="#64748b" />
              <div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>{lang === 'en' ? 'Email Address' : 'ای میل'}</div>
                <div style={{ fontWeight: '600', color: '#0f172a', overflowWrap: 'anywhere' }}>{currentUser.email || '—'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <Phone size={18} color="#64748b" />
              <div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>{lang === 'en' ? 'Phone Number' : 'فون نمبر'}</div>
                <div style={{ fontWeight: '600', color: '#0f172a' }}>{currentUser.phone || (lang === 'en' ? 'Not added yet' : 'ابھی شامل نہیں کیا')}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <Shield size={18} color="#64748b" />
              <div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>{lang === 'en' ? 'Account Role' : 'اکاؤنٹ کی قسم'}</div>
                <div style={{ fontWeight: '600', color: '#0f172a' }}>{getRoleLabel()}</div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                {lang === 'en' ? 'Full Name' : 'پورا نام'}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '15px', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                {lang === 'en' ? 'Email (Cannot be changed)' : 'ای میل (تبدیل نہیں ہو سکتی)'}
              </label>
              <input
                type="email"
                value={currentUser.email || ''}
                disabled
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f1f5f9', color: '#64748b', fontSize: '15px', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: '600', fontSize: '14px' }}>
                {lang === 'en' ? 'Phone Number' : 'فون نمبر'}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03XX-XXXXXXX"
                required
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '15px', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
              <button type="submit" disabled={savingProfile} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Save size={16} />
                {savingProfile ? 'Saving...' : lang === 'en' ? 'Save Changes' : 'تبدیلیاں محفوظ کریں'}
              </button>
              <button type="button" className="btn-outline" onClick={() => setIsEditing(false)}>
                {lang === 'en' ? 'Cancel' : 'منسوخ کریں'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 🪪 CNIC / Hotel Verification Card */}
      <OwnerVerificationCard />
    </div>
  );
};

export default Profile;