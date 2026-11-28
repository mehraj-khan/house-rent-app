/* eslint-disable */
import { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const API_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : 'https://house-rent-app-ten.vercel.app';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(
    JSON.parse(localStorage.getItem('houseRentUser')) || null
  );
  const [lang, setLang] = useState(localStorage.getItem('houseRentLang') || 'en');
  const [savedIds, setSavedIds] = useState(() => {
    const stored = JSON.parse(localStorage.getItem('houseRentUser'));
    return Array.isArray(stored?.savedHouses) ? stored.savedHouses.map(String) : [];
  });

  const currentUserId = currentUser?.id || currentUser?._id;

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!currentUserId || !token || token === 'null' || token === 'undefined') {
      setSavedIds([]);
      return;
    }

    axios
      .get(`${API_URL}/api/auth/wishlist`)
      .then((res) => {
        const ids = Array.isArray(res.data) ? res.data.map((h) => String(h._id)) : [];
        setSavedIds(ids);
      })
      .catch(() => {});
  }, [currentUserId]);

  const login = (userData, token) => {
    localStorage.setItem('houseRentUser', JSON.stringify(userData));
    localStorage.setItem('token', token);
    setCurrentUser(userData);
    setSavedIds(
      Array.isArray(userData?.savedHouses) ? userData.savedHouses.map(String) : []
    );
  };

  const logout = () => {
    localStorage.removeItem('houseRentUser');
    localStorage.removeItem('token');
    setCurrentUser(null);
    setSavedIds([]);
  };

  const toggleLanguage = () => {
    const nextLang = lang === 'en' ? 'ur' : 'en';
    setLang(nextLang);
    localStorage.setItem('houseRentLang', nextLang);
  };

  const toggleSaveHouse = async (houseId) => {
    if (!currentUserId) {
      alert(
        lang === 'en'
          ? 'Please log in first to save properties to your Wishlist! ❤️'
          : 'پراپرٹی سیو کرنے کے لیے پہلے لاگ ان کریں! ❤️'
      );
      return false;
    }

    const idStr = String(houseId);
    const wasSaved = savedIds.includes(idStr);

    // فوری UI اپڈیٹ
    setSavedIds((prev) =>
      wasSaved ? prev.filter((id) => id !== idStr) : [...prev, idStr]
    );

    try {
      const res = await axios.post(`${API_URL}/api/auth/wishlist/${idStr}`);
      if (Array.isArray(res.data?.savedHouses)) {
        setSavedIds(res.data.savedHouses.map(String));
      }
      return true;
    } catch {
      // اگر ایرر آئے تو واپس پچھلی حالت میں لے جائیں
      setSavedIds((prev) =>
        wasSaved ? [...prev, idStr] : prev.filter((id) => id !== idStr)
      );
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        login,
        logout,
        lang,
        toggleLanguage,
        savedIds,
        toggleSaveHouse,
      }}
    >
      <div dir={lang === 'ur' ? 'rtl' : 'ltr'}>{children}</div>
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);