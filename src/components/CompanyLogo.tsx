/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Upload, Trash2 } from 'lucide-react';

interface CompanyLogoProps {
  className?: string;
  watermark?: boolean; // If true, rendering is faint and semi-transparent
  adminMode?: boolean; // If true, enables upload/delete tools
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({ className = '', watermark = false, adminMode = false }) => {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // Sync state between all instances of CompanyLogo (Header & Watermark)
  useEffect(() => {
    const handleLogoUpdate = () => {
      setLogoUrl(localStorage.getItem('custom_logo_img_data'));
    };
    handleLogoUpdate(); // Load immediately
    
    window.addEventListener('company-logo-updated', handleLogoUpdate);
    return () => {
      window.removeEventListener('company-logo-updated', handleLogoUpdate);
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        // Create canvas to downscale correctly to optimize local storage size (max 500px width)
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 500;
        const MAX_HEIGHT = 200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL('image/png');
          localStorage.setItem('custom_logo_img_data', compressedBase64);
          // Dispatch custom event to notify other logo instances on screen
          window.dispatchEvent(new Event('company-logo-updated'));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    localStorage.removeItem('custom_logo_img_data');
    window.dispatchEvent(new Event('company-logo-updated'));
  };

  if (watermark) {
    return (
      <div className={`pointer-events-none select-none flex flex-col items-center justify-center ${className}`}>
        {logoUrl ? (
          // Display the user's custom uploaded watermark in subtle view
          <div className="relative w-[320px] h-[320px] opacity-[0.06] bg-blend-multiply pointer-events-none transform scale-105 flex items-center justify-center">
            <img 
              src={logoUrl} 
              className="max-w-full max-h-full object-contain filter grayscale opacity-40"
              alt="Background Custom Logo Watermark" 
            />
          </div>
        ) : (
          // Fallback vector drawing of original logo
          <div className="relative w-[320px] h-[320px] opacity-[0.05] transform scale-110">
            <svg
              viewBox="0 0 500 350"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full text-teal-600"
            >
              <path
                d="M250 40 L110 240 H160 L250 113 Z"
                fill="currentColor"
              />
              <rect x="220" y="113" width="34" height="127" fill="currentColor" />
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M250 40 L355 190 H254 V113 Z M254 113 H301 L316.5 135 H254 Z M254 150 H290 L308 175 H254 Z"
                fill="currentColor"
              />
              <circle cx="370" cy="55" r="9" stroke="currentColor" strokeWidth="2" fill="none" />
              <text x="370" y="58" fontSize="10px" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle" fill="currentColor">R</text>
            </svg>
          </div>
        )}
      </div>
    );
  }

  // Header display / Normal display
  if (!adminMode) {
    return (
      <div className={`flex items-center gap-1.5 p-1 ${className}`}>
        {logoUrl ? (
          // Clean public custom logo (No upload/delete triggers)
          <div className="relative h-14 md:h-16 w-auto max-w-[220px] flex items-center justify-center px-1">
            <img 
              src={logoUrl} 
              className="max-h-13 md:max-h-14 w-auto object-contain" 
              alt="Logo" 
            />
          </div>
        ) : (
          // Clean public default vectorized logo (No "Thêm logo" buttons)
          <div className="flex items-center gap-2">
            <div className="w-18 h-14 relative">
              <svg
                viewBox="0 0 500 350"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full drop-shadow-[0_2px_8px_rgba(0,168,169,0.15)]"
              >
                <path
                  d="M250 40 L110 240 H160 L250 113 Z"
                  fill="#00A8A9"
                />
                <rect x="220" y="113" width="34" height="127" fill="#00A8A9" />
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M250 40 L355 190 H254 V113 Z M254 113 H301 L316.5 135 H254 Z M254 150 H290 L308 175 H254 Z"
                  fill="#00A8A9"
                />
                <circle cx="370" cy="55" r="9" stroke="#00A8A9" strokeWidth="2.2" fill="none" />
                <text x="370" y="58" fontSize="10px" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle" fill="#00A8A9">R</text>
              </svg>
            </div>
            
            <div className="text-left leading-none">
              <h1 className="text-base font-black font-serif tracking-tight text-slate-800 flex items-center gap-0.5 leading-none">
                <span className="text-slate-800/95">A&P</span>
                <span className="text-slate-400 text-xs font-normal">Co., Ltd.</span>
              </h1>
              <p className="text-[7.5px] tracking-[0.16em] uppercase text-[#00A8A9] font-black mt-0.5 font-sans">
                Phương tiện đạt tri thức
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Admin Mode Manager View
  return (
    <div className={`flex flex-col items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl ${className}`}>
      <span className="text-[11px] font-black uppercase tracking-wider text-[#008080]">Trình quản lý Logo của bạn</span>
      {logoUrl ? (
        // Custom logo mode - manages custom image logo
        <div className="flex flex-col items-center gap-3 w-full">
          <div className="relative h-20 w-full max-w-[220px] bg-white border border-slate-200/80 rounded-xl p-3 flex items-center justify-center overflow-hidden">
            <img 
              src={logoUrl} 
              className="max-h-16 max-w-full object-contain" 
              alt="Custom logo" 
            />
          </div>
          
          <div className="flex gap-2 w-full justify-center">
            <label className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-lg cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              Thay thế ảnh
              <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handleFileChange} 
              />
            </label>
            <button 
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-red-500 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer transition-colors"
              title="Khôi phục logo mặc định"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa logo tự chọn
            </button>
          </div>
        </div>
      ) : (
        // Default vectorized logo with upload triggers
        <div className="flex flex-col items-center gap-3 w-full">
          <div className="w-24 h-18 relative">
            <svg
              viewBox="0 0 500 350"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full drop-shadow-[0_2px_8px_rgba(0,168,169,0.15)]"
            >
              <path
                d="M250 40 L110 240 H160 L250 113 Z"
                fill="#00A8A9"
              />
              <rect x="220" y="113" width="34" height="127" fill="#00A8A9" />
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M250 40 L355 190 H254 V113 Z M254 113 H301 L316.5 135 H254 Z M254 150 H290 L308 175 H254 Z"
                fill="#00A8A9"
              />
              <circle cx="370" cy="55" r="9" stroke="#00A8A9" strokeWidth="2.2" fill="none" />
              <text x="370" y="58" fontSize="10px" fontFamily="sans-serif" fontWeight="bold" textAnchor="middle" fill="#00A8A9">R</text>
            </svg>
          </div>
          
          <p className="text-[11px] text-slate-500 font-semibold text-center">Đang sử dụng Logo vector mặc định thương hiệu A&P</p>

          <label className="flex items-center gap-2 px-4 py-2.5 text-xs font-black text-white bg-gradient-to-r from-teal-500 to-[#00CED1] rounded-xl cursor-pointer transition-all shadow-md hover:shadow-teal-500/20">
            <Upload className="w-4 h-4 stroke-[2.5]" />
            Tải lên Logo của bạn (*.png, *.jpg...)
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleFileChange} 
            />
          </label>
        </div>
      )}
    </div>
  );
};
