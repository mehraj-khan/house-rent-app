/* eslint-disable */
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Shield,
  Save,
  ArrowLeft,
  Edit3,
  CheckCircle,
  ShieldCheck,
  Upload,
  Loader2,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../utils/uploadCloudinary';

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

  // Verification States
  const [cnicOrBusiness, setCnicOrBusiness] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [verifyNote, setVerifyNote] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const currentUserId = currentUser?.id || currentUser?._id;

  // تازہ اسٹیٹس سرور سے لائیں (تاکہ Admin کے Verify کرنے پر فوراً نظر آئے)
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!currentUserId || !token || token === 'null' || token === 'undefined') return;

    axios
      .get(`${API_URL}/api/auth/me`)
      .then((res) => {
        if (res.data?.user) {
          login(res.data.user, token);
        }
      })
      .catch(() => {});
  }, [currentUserId]);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setCnicOrBusiness(currentUser.verificationCnicNumber || '');
      setDocUrl(currentUser.verificationDocUrl || '');
      setVerifyNote(currentUser.verificationNote || '');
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

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const url = await uploadToCloudinary(file, 'image');
      setDocUrl(url);
    } catch (err) {
      alert('Upload Error: ' + err.message);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleApplyVerification = async (e) => {
    e.preventDefault();
    if (!docUrl) {
      alert(
        lang === 'en'
          ? 'Please upload your CNIC front or Hotel/Business card first!'
          : 'پہلے شناختی کارڈ یا ہوٹل/دکان کا کارڈ اپلوڈ کریں!'
      );
      return;
    }

    setSubmittingVerify(true);
    try {
      const res = await axios.post(`${API_URL}/api/auth/apply-verification`, {
        docUrl,
        cnicOrBusiness,
        note: verifyNote,
      });
      const token = localStorage.getItem('token');
      if (res.data?.user) login(res.data.user, token);
      alert(res.data?.message || 'Verification request sent! 🪪✅');
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting verification');
    } finally {
      setSubmittingVerify(false);
    }
  };

  const vStatus = currentUser.isVerified
    ? 'verified'
    : currentUser.verificationStatus || 'none';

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

      {/* Profile Details Card */}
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

      {/* 🪪 Verified Owner / Hotel Badge Section */}
      <div style={{ background: '#ffffff', borderRadius: '14px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', border: '1.5px solid #bfdbfe' }}>
        <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldCheck size={22} color="#2563eb" />
          {lang === 'en' ? 'Owner / Hotel Verification Badge' : 'تصدیق شدہ مالک / ہوٹل بیج'}
        </h3>
        <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#475569', lineHeight: '1.5' }}>
          {lang === 'en'
            ? 'Verified owners get 3x more calls and a blue "✅ Verified" badge on all their properties, shops & hotels.'
            : 'تصدیق شدہ مالکان کی تمام پراپرٹیز، دکانوں اور ہوٹلز پر "✅ Verified" بیج لگتا ہے جس سے گاہکوں کا اعتماد بڑھتا ہے۔'}
        </p>

        {vStatus === 'verified' ? (
          <div style={{ background: '#ecfdf5', border: '1px solid #86efac', color: '#065f46', padding: '14px', borderRadius: '10px', fontWeight: '700', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle size={20} color="#16a34a" />
            <span>
              {lang === 'en'
                ? 'Congratulations! Your account & listings are Verified.'
                : 'مبارک ہو! آپ کا اکاؤنٹ اور تمام لسٹنگز تصدیق شدہ (Verified) ہیں۔'}
            </span>
          </div>
        ) : vStatus === 'pending' ? (
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', padding: '16px', borderRadius: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '800', fontSize: '14px', marginBottom: '6px' }}>
              <Clock size={18} />
              {lang === 'en' ? 'Verification Under Review' : 'آپ کی درخواست کا جائزہ لیا جا رہا ہے'}
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '13px' }}>
              {lang === 'en'
                ? 'Our Admin team is checking your submitted document. You will receive a notification once approved!'
                : 'ایڈمن ٹیم آپ کی دستاویز چیک کر رہی ہے، منظوری پر آپ کو نوٹیفیکیشن مل جائے گا۔'}
            </p>
            {currentUser.verificationDocUrl && (
              <img
                src={currentUser.verificationDocUrl}
                alt="Submitted verification"
                style={{ width: '160px', height: '100px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #fcd34d' }}
              />
            )}
          </div>
        ) : (
          <>
            {vStatus === 'rejected' && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '12px', borderRadius: '8px', marginBottom: '14px', fontSize: '13px', fontWeight: '600' }}>
                ❌ Your previous document was rejected. Please upload a clear CNIC front or Hotel/Shop business card below.
              </div>
            )}

            <form onSubmit={handleApplyVerification} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '13px', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                  {lang === 'en' ? 'CNIC Number OR Hotel / Business Name:' : 'شناختی کارڈ نمبر یا ہوٹل / دکان کا نام:'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 35202-1234567-1 or Pearl Inn Hotel"
                  value={cnicOrBusiness}
                  onChange={(e) => setCnicOrBusiness(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '6px' }}>
                  {lang === 'en' ? 'Upload CNIC Front / Hotel Visiting Card / Registry Proof:' : 'شناختی کارڈ یا ہوٹل/کاروبار کا کارڈ اپلوڈ کریں:'}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleDocUpload}
                  disabled={uploadingDoc}
                  style={{ padding: '10px', border: '1.5px dashed #2563eb', background: '#eff6ff', width: '100%', borderRadius: '8px', cursor: 'pointer', boxSizing: 'border-box' }}
                />
                {uploadingDoc && (
                  <div style={{ marginTop: '6px', fontSize: '12.5px', color: '#1d4ed8', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Loader2 size={14} className="spin" /> Uploading document securely...
                  </div>
                )}
                {docUrl && (
                  <img
                    src={docUrl}
                    alt="Document preview"
                    style={{ marginTop: '10px', width: '180px', height: '110px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                )}
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                  {lang === 'en' ? 'Short Note (Optional):' : 'مختصر تفصیل (اختیاری):'}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Owner of 3 rental shops in Gulberg"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <button
                type="submit"
                disabled={submittingVerify || uploadingDoc}
                className="btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', fontWeight: 'bold', fontSize: '14.5px' }}
              >
                <Upload size={16} />
                {submittingVerify
                  ? 'Submitting...'
                  : lang === 'en'
                  ? 'Apply for Verified Badge 🪪'
                  : 'تصدیق کے لیے درخواست بھیجیں 🪪'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default Profile;