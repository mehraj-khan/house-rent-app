/* eslint-disable */
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const cityCoordinates = {
  lahore: [31.5204, 74.3587],
  karachi: [24.8607, 67.0011],
  islamabad: [33.6844, 73.0479],
  rawalpindi: [33.5651, 73.0169],
  murree: [33.9070, 73.3943],
  peshawar: [34.0151, 71.5249],
  multan: [30.1575, 71.5249],
  faisalabad: [31.4504, 73.1350],
  quetta: [30.1798, 66.9750],
  swat: [35.2227, 72.4258],
  nathia: [34.0667, 73.3833],
  hunza: [36.3167, 74.6500],
  skardu: [35.2971, 75.6333],
  gilgit: [35.9208, 74.3080],
  naran: [34.9093, 73.6507],
  kaghan: [34.7779, 73.5269],
  abbottabad: [34.1688, 73.2215],
  sialkot: [32.4945, 74.5229],
  gujranwala: [32.1877, 74.1945],
  bahawalpur: [29.3544, 71.6911],
  hyderabad: [25.3960, 68.3578],
};

const formatPKR = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `${(num / 100000).toFixed(1)} Lac`;
  return num.toLocaleString();
};

const formatPinPrice = (house) => {
  if (house.purpose === 'sale') {
    const num = Number(house.salePrice) || 0;
    if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`;
    if (num >= 100000) return `${Math.round(num / 100000)}L`;
    return `${Math.round(num / 1000)}k`;
  }
  if (house.propertyType === 'hotel') {
    const rate = Number(house.pricePerDay) || 0;
    return `🏨 ${rate >= 1000 ? `${(rate / 1000).toFixed(1).replace('.0', '')}k` : rate}`;
  }
  const rent = Number(house.rentPrice) || Number(house.pricePerDay) || 0;
  return `PKR ${Math.round(rent / 1000)}k`;
};

const MapView = ({ houses }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
    }

    const map = L.map(mapContainerRef.current).setView([31.5204, 74.3587], 6);
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    houses.forEach((house, index) => {
      const cityKey = house.city ? house.city.toLowerCase().trim() : 'lahore';
      const matchedCity = Object.keys(cityCoordinates).find((k) => cityKey.includes(k));
      const baseCoords = cityCoordinates[matchedCity || cityKey] || [31.5204, 74.3587];

      const lat = baseCoords[0] + ((index % 5) - 2) * 0.018;
      const lng = baseCoords[1] + ((index % 4) - 2) * 0.018;

      const isSale = house.purpose === 'sale';
      const isHotel = !isSale && house.propertyType === 'hotel';
      const priceText = formatPinPrice(house);

      const customIcon = L.divIcon({
        className: 'custom-map-icon',
        html: `<div class="airbnb-price-pin" style="${
          isHotel
            ? 'background:#7c3aed;color:#fff;'
            : isSale
            ? 'background:#047857;color:#fff;'
            : ''
        }">${priceText}</div>`,
        iconSize: [86, 30],
        iconAnchor: [43, 15],
      });

      const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);

      const popupContent = document.createElement('div');
      popupContent.className = 'map-popup-card';

      const img = document.createElement('img');
      img.src =
        house.images?.[0] ||
        'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600';
      popupContent.appendChild(img);

      const body = document.createElement('div');
      body.style.padding = '8px 0 0';

      const titleEl = document.createElement('h4');
      titleEl.style.cssText = 'font-size:14px;margin:0 0 4px;color:#0f172a;';
      titleEl.textContent = house.title || 'Property';
      body.appendChild(titleEl);

      const locEl = document.createElement('p');
      locEl.style.cssText = 'font-size:12px;color:#64748b;margin:0 0 6px;';
      locEl.textContent = `${house.address || ''}, ${house.city || ''}`;
      body.appendChild(locEl);

      const priceEl = document.createElement('div');
      priceEl.style.cssText = `font-weight:bold;font-size:14px;color:${
        isHotel ? '#7c3aed' : isSale ? '#047857' : '#16a34a'
      };`;
      priceEl.textContent = isSale
        ? `PKR ${formatPKR(house.salePrice)}`
        : isHotel
        ? `PKR ${(house.pricePerDay || 0).toLocaleString()} / night`
        : `PKR ${(house.rentPrice || 0).toLocaleString()} / mo`;
      body.appendChild(priceEl);

      const btn = document.createElement('button');
      btn.textContent = 'View Details';
      btn.style.cssText =
        'width:100%;margin-top:6px;padding:6px;background:#2563eb;color:white;border:none;border-radius:4px;cursor:pointer;font-size:12px;font-weight:bold;';
      btn.addEventListener('click', () => navigate(`/house/${house._id}`));
      body.appendChild(btn);

      popupContent.appendChild(body);
      marker.bindPopup(popupContent);
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [houses, navigate]);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 'calc(100vh - 200px)',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid #cbd5e1',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
      }}
    >
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

export default MapView;