/* eslint-disable */
import { useState, useEffect } from 'react';
import axios from 'axios';
import { CheckCircle, ShieldCheck, Upload, Loader2, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { uploadToCloudinary } from '../utils/uploadCloudinary';

const API_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : 'https://house-rent-app-ten.vercel.app';

const OwnerVerificationCard = () => {
  const { currentUser, login, lang } = useAuth();

  const [cnicOrBusiness, setCnicOrBusiness] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [verifyNote, setVerifyNote] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const currentUserId = currentUser?.id || currentUser?._id;

  // تازہ Verification اسٹیٹس سرور سے لائیں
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
      setCnicOrBusiness(currentUser.verificationCnicNumber || '');
      setDocUrl(currentUser.verificationDocUrl || '');
      setVerifyNote(currentUser.verificationNote || '');
    }
  }, [currentUser]);

  if (!currentUser) return null;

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
    <div
      style={{
        background: '#ffffff',
        borderRadius: '14px',
        padding: '24px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        border: '1.5px solid #bfdbfe',
      }}
    >
      <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <ShieldCheck size={22} color="#2563eb" />
        {lang === 'en' ? 'Owner / Hotel Verification Badge (CNIC)' : 'تصدیق شدہ مالک / ہوٹل بیج (CNIC)'}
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
  );
};

export default OwnerVerificationCard;