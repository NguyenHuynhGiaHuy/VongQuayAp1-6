/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, Sparkles, Award } from 'lucide-react';

interface RegistrationFormProps {
  onRegister: (data: { fullName: string; phoneNumber: string; email: string }) => void;
  isRegistered: boolean;
  participantName: string | null;
  onResetParticipant: () => void;
}

export const RegistrationForm: React.FC<RegistrationFormProps> = ({
  onRegister,
  isRegistered,
  participantName,
  onResetParticipant,
}) => {
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Vui lòng nhập họ và tên bé hoặc người chơi nhé!');
      return;
    }
    setError('');
    onRegister({
      fullName: fullName.trim(),
      phoneNumber: '',
      email: '',
    });
  };

  if (isRegistered && participantName) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-teal-500/10 shadow-[0_8px_30px_rgba(0,100,100,0.06)] flex flex-col items-center justify-center text-center relative overflow-hidden text-slate-800 animate-fade-in">
        <div className="absolute top-0 right-0 w-16 h-16 bg-[#00A8A9]/5 rounded-full blur-md" />
        <div className="w-12 h-12 bg-teal-500/10 text-teal-600 rounded-full flex items-center justify-center mb-3 border border-teal-500/20">
          <Award className="w-6 h-6 animate-pulse text-[#00A8A9]" />
        </div>
        <span className="text-[10px] uppercase font-black tracking-widest text-[#F27D26] block mb-1">Đã Sẵn Sàng Quay</span>
        <h3 className="text-xl font-black text-[#008080] font-sans uppercase">{participantName}</h3>
        <p className="text-xs text-slate-500 mt-2 max-w-xs leading-relaxed font-semibold">
          Hãy nhấn nút <span className="font-extrabold text-[#F27D26] uppercase">QUAY</span> ở chính giữa vòng xoay để tìm phần quà may mắn cho bé ngay nhé!
        </p>
        
        <button
          onClick={onResetParticipant}
          className="mt-4 text-[11px] text-teal-600 hover:text-teal-700 font-extrabold underline transition-colors cursor-pointer"
        >
          Nhập lại tên bé khác
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-teal-500/10 shadow-[0_8px_30px_rgba(0,100,100,0.06)] relative text-slate-800">
      {/* Abstract background elements */}
      <div className="absolute -top-10 -left-10 w-24 h-24 bg-orange-500/5 rounded-full blur-xl pointer-events-none" />
      
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-orange-500 animate-pulse" />
        <h3 className="text-sm uppercase font-black text-[#F27D26] tracking-wider font-sans">Lượt Quay May Mắn 1/6</h3>
      </div>
      
      <p className="text-slate-500 text-xs mb-4 leading-relaxed font-semibold">
        Nhập họ tên của bé trước dưới đây để hệ thống tự động ghi nhận phần quà trúng giải trực tiếp vào Google Sheets của ban tổ chức nhé!
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Full Name input */}
        <div>
          <label className="block text-xs font-black text-[#00A8A9] mb-1.5 uppercase tracking-wider" htmlFor="full-name">
            Họ tên bé / Người chơi <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              <User className="w-4 h-4" />
            </span>
            <input
              id="full-name"
              type="text"
              placeholder="Ví dụ: Bé Minh Quân"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (e.target.value.trim()) setError('');
              }}
              className={`w-full text-sm pl-9 pr-4 py-3 rounded-xl border bg-slate-50 text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 text-lg font-black tracking-wide ${
                error
                  ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                  : 'border-slate-200 focus:border-[#00A8A9] focus:ring-1 focus:ring-[#00A8A9]/30'
              }`}
            />
          </div>
          {error && <p className="text-[11px] text-red-500 mt-1 font-bold">{error}</p>}
        </div>

        {/* Action Button */}
        <button
          id="btn-register-participant"
          type="submit"
          className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-105 duration-200 text-white font-black py-3 rounded-xl text-xs transition-all shadow-[0_4px_14px_rgba(242,125,38,0.25)] hover:shadow-[0_6px_20px_rgba(242,125,38,0.4)] cursor-pointer text-center font-sans uppercase tracking-widest active:scale-[0.98]"
        >
          Xác Nhận & Đăng Ký Quay
        </button>
      </form>
    </div>
  );
};
