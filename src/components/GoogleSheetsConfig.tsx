/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileSpreadsheet, ExternalLink, Settings, BookOpen, Trash2, ShieldAlert } from 'lucide-react';
import { Winner } from '../types';
import { clearWinnersFromFirestore } from '../lib/firebase';

interface GoogleSheetsConfigProps {
  winners: Winner[];
  onClearWinners: () => void;
  loadLocalDatabase: () => void;
}

export const INITIAL_STOCK: Record<string, number> = {
  'Voucher Mua 2 tặng 1': 30,
  'Bút dạ quang': 10,
  'Viêt lông bảng ngòi': 10,
  'Viết Quality-Đen': 10,
  'Tập Subaru': 10,
  'Giấy note dạ quang': 10,
  'Bìa lá Subaru': 10,
  'Bìa nút DA': 10
};

export const GoogleSheetsConfig: React.FC<GoogleSheetsConfigProps> = ({
  winners,
  onClearWinners,
  loadLocalDatabase,
}) => {
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  // Calculate won counts of each prize
  const wonCounts: Record<string, number> = {
    'Voucher Mua 2 tặng 1': 0,
    'Bút dạ quang': 0,
    'Viêt lông bảng ngòi': 0,
    'Viết Quality-Đen': 0,
    'Tập Subaru': 0,
    'Giấy note dạ quang': 0,
    'Bìa lá Subaru': 0,
    'Bìa nút DA': 0
  };

  winners.forEach(w => {
    const p = w.prize;
    if (wonCounts[p] !== undefined) {
      wonCounts[p]++;
    } else {
      // Direct exact match fallback or contains fallback just in case of spaces/accents
      if (p.includes('Voucher') || p.includes('Mua 2')) wonCounts['Voucher Mua 2 tặng 1']++;
      else if (p.includes('Bút dạ quang') || p.includes('dạ quang')) {
        if (p.includes('Giấy note')) wonCounts['Giấy note dạ quang']++;
        else wonCounts['Bút dạ quang']++;
      }
      else if (p.includes('lông bảng') || p.includes('lông')) wonCounts['Viêt lông bảng ngòi']++;
      else if (p.includes('Quality') || p.includes('Quality-Đen')) wonCounts['Viết Quality-Đen']++;
      else if (p.includes('Tập Subaru') || p.includes('Tập')) wonCounts['Tập Subaru']++;
      else if (p.includes('Bìa lá')) wonCounts['Bìa lá Subaru']++;
      else if (p.includes('Bìa nút')) wonCounts['Bìa nút DA']++;
    }
  });

  const handleExportCSV = () => {
    if (winners.length === 0) {
      alert('Chưa có danh sách trúng giải nào để xuất Excel!');
      return;
    }

    // Create Excel Columns Headers
    const headers = ['Mã Trúng Thưởng', 'Họ Và Tên', 'Số Điện Thoại', 'Phần Quà', 'Thời Gian Quay'];
    
    // Convert rows
    const rows = winners.map(w => [
      w.id,
      w.fullName || '',
      w.phoneNumber || '',
      w.prize || '',
      w.timestamp || ''
    ]);

    // Escape double quotes and join with commas
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    // Add UTF-8 BOM byte marker so Excel opens natively with correct accents
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Danh_Sach_Trung_Thuong_LuckyWheel_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClear = async () => {
    try {
      // 1. First, clear all records from Firestore to prevent real-time sync restoration
      await clearWinnersFromFirestore();

      // 2. Clear from server local db.json
      const response = await fetch('/api/winners/clear', {
        method: 'POST'
      });
      if (response.ok) {
        onClearWinners();
        loadLocalDatabase();
        setShowConfirmClear(false);
        alert('Đã xóa sạch lịch sử trúng thưởng thành công!');
      }
    } catch (e) {
      console.error('Không thể xóa dữ liệu từ API:', e);
      alert('Cọc cạch! Có lỗi xảy ra khi yêu cầu xóa lịch sử từ máy chủ.');
    }
  };

  const totalPrepared = Object.values(INITIAL_STOCK).reduce((a, b) => a + b, 0);
  const totalWon = Object.values(wonCounts).reduce((a, b) => a + b, 0);
  const totalRemaining = totalPrepared - totalWon;

  return (
    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/85 relative text-slate-800">
      {/* Header section with toggle option */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4.5 h-4.5 text-[#008080]" />
          <h3 className="text-md uppercase font-black text-[#008080] tracking-wider font-sans">
            Quản lý dữ liệu & Xem lại dữ liệu cũ
          </h3>
        </div>
      </div>

      {/* 📂 KHU VỰC QUẢN LÝ FILE DỮ LIỆU CỤC BỘ (db.json) */}
      <div className="bg-white border border-teal-500/10 rounded-xl p-4 mb-4 shadow-xs space-y-2.5 text-left">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-[#F27D26]" />
          <span className="text-[11px] uppercase font-black tracking-wider text-slate-550">
            Cơ sở dữ liệu nội bộ (db.json)
          </span>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">
          Dữ liệu vòng quay (Cấu hình logo và các bé trúng giải) được lưu trữ nguyên bản ngay tại file <code className="bg-slate-100 font-mono text-orange-650 px-1.5 py-0.5 rounded text-[10px] font-black">db.json</code> đi kèm source code của chương trình để cực kỳ gọn nhẹ và an toàn.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          <a
            href="/api/db"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-100 hover:bg-slate-200/85 text-slate-700 font-extrabold text-[11px] rounded-xl cursor-pointer transition-colors border border-slate-200 text-center"
            title="Xem danh sách trúng giải cũ và cấu hình nguyên bản dạng JSON"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500 font-extrabold" />
            Xem File Dữ Liệu Gốc (API)
          </a>
          <button
            onClick={() => {
              fetch('/api/db')
                .then(res => res.json())
                .then(data => {
                  const dataStr = JSON.stringify(data, null, 2);
                  const blob = new Blob([dataStr], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `ap-luckywheel-db-backup-${new Date().toISOString().split('T')[0]}.json`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                })
                .catch(err => {
                  console.error('Không thể tải file sao lưu:', err);
                });
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-sky-50 hover:bg-sky-100/70 text-sky-750 font-extrabold text-[11px] rounded-xl cursor-pointer transition-colors border border-sky-100"
            title="Tải xuống tập tin db.json làm file sao lưu trữ máy"
          >
            <Settings className="w-3.5 h-3.5 text-sky-600 animate-spin" style={{ animationDuration: '6s' }} />
            Tải File Sao Lưu (.json)
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 font-extrabold text-[11px] rounded-xl cursor-pointer transition-colors border border-emerald-150 shadow-xs"
            title="Xuất trực tiếp danh sách người trúng thưởng định dạng Excel (.csv) mở bằng Excel/Google Sheets"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Xuất Excel (.csv)
          </button>
        </div>
      </div>

      {/* 📦 THEO DÕI SỐ LƯỢNG QUÀ TRONG KHO */}
      <div className="bg-white border border-teal-500/10 rounded-xl p-4 mb-4 shadow-xs space-y-2 text-left">
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase font-black tracking-wider text-slate-550 flex items-center gap-1">
            🎁 Tình trạng kho quà (Tối đa 100 phần)
          </span>
          <span className="text-xs font-black text-[#008080]">
            Còn {totalRemaining} / {totalPrepared} quà
          </span>
        </div>
        
        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
          {Object.entries(INITIAL_STOCK).map(([prizeName, maxStock]) => {
            const won = wonCounts[prizeName] || 0;
            const remaining = Math.max(0, maxStock - won);
            const percent = (remaining / maxStock) * 100;
            
            return (
              <div key={prizeName} className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-extrabold text-slate-700 truncate block max-w-[130px]">{prizeName}</span>
                  <span className="font-bold text-slate-500 text-[10px]">{remaining}/{maxStock}</span>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${
                      remaining === 0 ? 'bg-rose-500' : remaining < 5 ? 'bg-amber-500' : 'bg-teal-500'
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[10px] text-slate-450 leading-relaxed font-bold italic pt-1 text-center">
          * Vòng quay sẽ tự động giảm tỉ lệ và khoá không cho trúng món quà nào đã hết hàng!
        </p>
      </div>

      {/* 🛑 KHU VỰC NGUY HIỂM - RESET DATABASE */}
      <div className="bg-rose-500/[0.02] border border-rose-500/15 rounded-xl p-4 text-left">
        <div className="flex items-center gap-1.5 text-rose-700 mb-2">
          <ShieldAlert className="w-4.5 h-4.5" />
          <span className="text-[11px] uppercase font-black tracking-wider">Khu vực nguy hiểm</span>
        </div>
        
        {showConfirmClear ? (
          <div className="space-y-3">
            <p className="text-xs text-rose-650 font-bold leading-normal">
              ⚠️ XÁC NHẬN XÓA? Việc này sẽ xóa toàn bộ danh sách khách hàng trúng thưởng hiện có trong file db.json trên server và reset lại kho quà về 100 cái. Thao tác này KHÔNG THỂ HOÀN TÁC!
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleClear}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-wide rounded-lg cursor-pointer"
              >
                Xác nhận xóa hoàn toàn
              </button>
              <button
                onClick={() => setShowConfirmClear(false)}
                className="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-xs rounded-lg cursor-pointer"
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500 leading-normal font-semibold">
              Xóa sạch toàn bộ lịch sử trúng giải và thiết lập lại kho quà để chạy thử lại từ đầu.
            </p>
            <button
              onClick={() => setShowConfirmClear(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-black text-[11px] uppercase tracking-wider rounded-xl cursor-pointer transition-colors flex-shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-650" />
              Reset Lịch Sử
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
