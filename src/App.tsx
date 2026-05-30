/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Trophy,
  History,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  UserPlus,
  RefreshCw,
  Gift,
  Plus,
  Settings,
  Music,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Disc,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { User } from 'firebase/auth';

// Services & Libs
import { initAuth, googleSignIn, logout, getAccessToken, saveSharedConfig, getSharedConfig, saveWinnerToFirestore, listenToWinners } from './lib/firebase';
import { appendWinnerToSheet, initializeSheetHeadersIfNeeded } from './services/sheets';
import { Winner } from './types';

// Components
import { CompanyLogo } from './components/CompanyLogo';
import { LuckyWheel } from './components/LuckyWheel';
import { WinnersList } from './components/WinnersList';
import { GoogleSheetsConfig } from './components/GoogleSheetsConfig';

const getNextSequenceNumber = (currentWinners: Winner[]): number => {
  let maxSeq = 0;
  (currentWinners || []).forEach((w) => {
    const match = w.fullName?.match(/Lượt thứ (\d+)/);
    if (match) {
      const seq = parseInt(match[1], 10);
      if (seq > maxSeq) maxSeq = seq;
    }
  });
  return maxSeq + 1;
};

export default function App() {
  // Google Auth Core States
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showAdminConfig, setShowAdminConfig] = useState(false);
  const [sharedToken, setSharedToken] = useState<string | null>(null);

  // Spreadsheet coordinates
  const [spreadsheetUrl, setSpreadsheetUrl] = useState(
    'https://docs.google.com/spreadsheets/d/1nS0t1v6eJSOLyKmY-32LfqNEYDnKlNeNUGoL000Sh3k/edit?usp=sharing'
  );
  const [sheetTabName, setSheetTabName] = useState('Trúng thưởng');

  // Visitor Flow States
  const [participant, setParticipant] = useState<{
    fullName: string;
    phoneNumber: string;
    email: string;
  } | null>(null);
  const participantRef = useRef<any>(null);

  useEffect(() => {
    participantRef.current = participant;
  }, [participant]);

  const [isSpinning, setIsSpinning] = useState(false);
  const [wonPrize, setWonPrize] = useState<string | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);

  // Audio Playback & Sound Control States (Only Ticker Tick Sounds and Celebration Fanfare are kept!)
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState<boolean>(() => {
    return typeof window !== 'undefined' && localStorage.getItem('ap_sound_effects_enabled') !== 'false';
  });

  // Accordion state inside system configuration settings
  const [openSection, setOpenSection] = useState<'logo' | 'sheets' | 'audio' | null>('logo');

  // Sync sound effects muting to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ap_sound_effects_enabled', soundEffectsEnabled ? 'true' : 'false');
    }
  }, [soundEffectsEnabled]);

  // Archive state tracking (backup/recent lists)
  const [winners, setWinners] = useState<Winner[]>([]);
  const [isSyncingIndex, setIsSyncingIndex] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    text: string;
    type: 'success' | 'warning' | 'error' | 'info';
  } | null>(null);

  // -------------------------------------------------------------
  // Data Persist Loading (Express Local JSON DB + Fallbacks)
  // -------------------------------------------------------------
  const loadLocalDatabase = useCallback(async () => {
    try {
      const response = await fetch('/api/db');
      if (response.ok) {
        const db = await response.json();
        if (db) {
          if (db.winners) {
            setWinners(db.winners);
            localStorage.setItem('ap_raw_winners', JSON.stringify(db.winners));

            if (db.winners.length === 0) {
              setParticipant(null);
            }
          }
          if (db.spreadsheetUrl) {
            setSpreadsheetUrl(db.spreadsheetUrl);
            localStorage.setItem('ap_sheet_url', db.spreadsheetUrl);
          }
          if (db.sheetTabName) {
            setSheetTabName(db.sheetTabName);
            localStorage.setItem('ap_sheet_tab', db.sheetTabName);
          }
        }
      }
    } catch (err) {
      console.warn('Could not read from local Express database, falling back to LocalStorage:', err);
      const localWinners = localStorage.getItem('ap_raw_winners');
      if (localWinners) {
        try {
          setWinners(JSON.parse(localWinners));
        } catch (e) {}
      }
      const localUrl = localStorage.getItem('ap_sheet_url');
      if (localUrl) setSpreadsheetUrl(localUrl);
      const localTab = localStorage.getItem('ap_sheet_tab');
      if (localTab) setSheetTabName(localTab);
    }
  }, []);

  useEffect(() => {
    loadLocalDatabase();

    // 1. Live Winners Subscription
    const unsubscribeWinners = listenToWinners((syncedWinners) => {
      if (syncedWinners) {
        if (syncedWinners.length === 0) {
          // Verify with local database state before wiping out lists
          fetch('/api/db')
            .then((res) => {
              if (res.ok) return res.json();
              return null;
            })
            .then((db) => {
              if (db && (!db.winners || db.winners.length === 0)) {
                setWinners([]);
                localStorage.setItem('ap_raw_winners', '[]');
                setParticipant(null);
                participantRef.current = null;
              } else if (db && db.winners && db.winners.length > 0) {
                // Keep server list of winners so real-time slow sync doesn't delete active spins
                setWinners(db.winners);
              }
            })
            .catch(() => {});
        } else {
          setWinners(syncedWinners);
          localStorage.setItem('ap_raw_winners', JSON.stringify(syncedWinners));
        }
      }
    });

    // 2. Fetch Shared Google Config
    getSharedConfig().then((cfg) => {
      if (cfg) {
        if (cfg.spreadsheetUrl) setSpreadsheetUrl(cfg.spreadsheetUrl);
        if (cfg.sheetTabName) setSheetTabName(cfg.sheetTabName);
        if (cfg.accessToken) setSharedToken(cfg.accessToken);
      }
    }).catch((e) => {
      console.warn('Silent skip loading shared configuration:', e);
    });

    return () => {
      unsubscribeWinners();
    };
  }, [loadLocalDatabase]);

  const saveWinnersToLocal = (newWinnersList: Winner[]) => {
    setWinners(newWinnersList);
    localStorage.setItem('ap_raw_winners', JSON.stringify(newWinnersList));
  };

  // -------------------------------------------------------------
  // Google Auth Listeners
  // -------------------------------------------------------------
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, cachedToken) => {
        setUser(currentUser);
        setToken(cachedToken);
        setNeedsAuth(false);
        showNotification('Đã khôi phục liên kết Google Sheets thành công!', 'success');
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setNeedsAuth(false);
        showNotification('Kết nối Google Sheets thành công!', 'success');

        // Save config state to shared Firestore config document for all guest/mobile sessions
        await saveSharedConfig(spreadsheetUrl, sheetTabName, result.accessToken).catch((e) =>
          console.error('Firestore saveSharedConfig error:', e)
        );
        setSharedToken(result.accessToken);

        // Optional auto-initialization of headers if desired
        const sprId = getSpreadsheetId(spreadsheetUrl);
        await initializeSheetHeadersIfNeeded(result.accessToken, sprId, sheetTabName).catch((e) =>
          console.warn('Silent skip headers generation:', e)
        );
      }
    } catch (err: any) {
      console.error(err);
      const isPopupClosed = err?.message?.includes('popup-closed-by-user') ||
                            err?.code?.includes('popup-closed-by-user') ||
                            err?.message?.includes('popup-blocked') ||
                            err?.code?.includes('popup-blocked');
      if (isPopupClosed) {
        showNotification('Lỗi chặn bảo mật iFrame của AI Studio! Vui lòng nhấn nút màu cam "Mở trang này ở Tab Mới" trong menu cài đặt để mở web độc lập và liên kết Sheets thành công nhé!', 'warning');
      } else {
        showNotification(`Liên kết tài khoản thất bại: ${err.message || err}`, 'error');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (window.confirm('Bạn có chắc chắn muốn ngắt liên kết tài khoản Google?')) {
      await logout();
      setUser(null);
      setToken(null);
      setNeedsAuth(true);
      showNotification('Đã ngắt liên kết Google Sheet.', 'info');
    }
  };

  // Helper selectors
  const getSpreadsheetId = (url: string) => {
    const match = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : '1nS0t1v6eJSOLyKmY-32LfqNEYDnKlNeNUGoL000Sh3k';
  };

  const showNotification = (text: string, type: 'success' | 'warning' | 'error' | 'info') => {
    setNotification({ text, type });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // -------------------------------------------------------------
  // Spin Completed Processing & Local/Cloud Save
  // -------------------------------------------------------------
  const handleSpinComplete = async (prize: string) => {
    const nextSeq = getNextSequenceNumber(winners);
    const currentParticipant = participantRef.current || {
      fullName: `Lượt thứ ${nextSeq}`,
      phoneNumber: '-',
      email: '-',
    };

    // Pop up the winner's modal immediately to eliminate network lag delays!
    setWonPrize(prize);
    setShowWinnerModal(true);

    const winnerId = `LW-${Date.now().toString().substring(7)}`;

    const now = new Date();
    // Format: DD/MM/YYYY HH:MM:SS
    const timestampStr = `${now.getDate().toString().padStart(2, '0')}/${(
      now.getMonth() + 1
    )
      .toString()
      .padStart(2, '0')}/${now.getFullYear()} ${now
      .getHours()
      .toString()
      .padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now
      .getSeconds()
      .toString()
      .padStart(2, '0')}`;

    const newWinner: Winner = {
      id: winnerId,
      fullName: currentParticipant.fullName,
      phoneNumber: currentParticipant.phoneNumber,
      email: currentParticipant.email,
      prize: prize,
      timestamp: timestampStr,
      sheetSynced: true,
    };

    // Save winner record to local JSON Database
    try {
      await fetch('/api/winners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWinner)
      });
      loadLocalDatabase();
    } catch (e) {
      console.warn('Failed saving winner to local Express database:', e);
    }

    // Save winner record to Firebase Firestore directly for immediate leaderboard sync
    await saveWinnerToFirestore(newWinner).catch((err) => {
      console.error('Failed saving winner to Firestore:', err);
    });

    showNotification(`Chúc mừng ${currentParticipant.fullName} đã trúng ${prize}!`, 'success');
  };

  // Re-start / Next turnover participant reset
  const handleSpinRequest = () => {
    const nextSeq = getNextSequenceNumber(winners);
    const newParticipant = {
      fullName: `Lượt thứ ${nextSeq}`,
      phoneNumber: '-',
      email: '-'
    };
    participantRef.current = newParticipant;
    setParticipant(newParticipant);
    return true;
  };

  const handleNewTurn = () => {
    setWonPrize(null);
    setIsSpinning(false);
  };

  const handleUpdateSpreadsheetUrl = async (newUrl: string) => {
    setSpreadsheetUrl(newUrl);
    localStorage.setItem('ap_sheet_url', newUrl);
    
    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spreadsheetUrl: newUrl })
      });
      loadLocalDatabase();
    } catch (e) {
      console.warn('Failed to upload sheet url to Express local database:', e);
    }

    showNotification('Đã cập nhật liên kết file Google Sheets!', 'success');
  };

  const handleUpdateSheetTabName = async (name: string) => {
    setSheetTabName(name);
    localStorage.setItem('ap_sheet_tab', name);

    try {
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sheetTabName: name })
      });
      loadLocalDatabase();
    } catch (e) {
      console.warn('Failed to upload sheet tab name to Express local database:', e);
    }

    showNotification(`Đã đổi tên tab đích sang: ${name}`, 'success');
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-tr from-[#BBEBE4] via-[#F4FBF9] to-[#DDF7F4] text-slate-800 font-sans antialiased overflow-x-hidden flex flex-col justify-between selection:bg-[#00D4D4]/20">
      
      {/* Background canvas representation from Artistic Flair */}
      <div className="absolute top-[-100px] right-[-100px] w-[500px] h-[500px] bg-[#14B8A6] rounded-full opacity-25 blur-[120px] pointer-events-none -z-10" />
      <div className="absolute bottom-[-100px] left-[-100px] w-[400px] h-[400px] bg-[#0D9488]/30 rounded-full opacity-20 blur-[100px] pointer-events-none -z-10" />
      
      {/* Floating Watermark logo in back for creative canvas feeling */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 opacity-30 pointer-events-none">
        <CompanyLogo watermark={true} />
      </div>

      {/* Navigation and Top Administration bar */}
      <header className="border-b border-teal-550/10 bg-white/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CompanyLogo className="scale-130 md:scale-135 py-2.5 origin-left transition-transform duration-350 hover:scale-140" />

            <div className="hidden md:block w-[1.5px] h-8 bg-slate-200 ml-1.5" />
            <div className="hidden md:block">
              <span className="text-[10px] uppercase font-black tracking-widest text-[#F27D26] block">Tết Thiếu Nhi 1/6</span>
              <span className="text-xs text-[#008080] font-black">A&P Co., Ltd. - Trao Quà Nhận Tri Thức</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Admin Config Toggle Button */}
            <button
              id="btn-admin-panel"
              onClick={() => setShowAdminConfig(true)}
              className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-full font-black border border-orange-500/30 text-orange-600 bg-orange-500/5 hover:bg-orange-500/10 cursor-pointer transition-all duration-200 shadow-[0_2px_10px_rgba(242,125,38,0.1)] hover:shadow-[0_4px_15px_rgba(242,125,38,0.2)]"
              title="Cài đặt Logo và Google Sheets dành cho Ban tổ chức"
            >
              <Settings className="w-4 h-4 text-orange-500 animate-spin" style={{ animationDuration: '4s' }} />
              <span>Cài đặt</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Grid Content Area */}
      <main className="max-w-7xl w-full mx-auto px-4 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT: Lucky Wheel segment (Visual Core) */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center space-y-6">
            <div className="text-center space-y-3 max-w-xl">
              <p className="text-[#F27D26] font-mono text-xs tracking-[0.3em] uppercase font-bold">Chương trình Quà Tặng Thiếu Nhi</p>
              <h1 className="text-5xl sm:text-6xl font-black tracking-tighter leading-none italic uppercase font-sans text-slate-800">
                Vòng Quay <br/> <span className="text-[#00A8A9] drop-shadow-[0_4px_12px_rgba(0,168,169,0.15)]">May Mắn 1/6</span>
              </h1>
              <p className="text-xs text-slate-500 font-sans max-w-md mx-auto leading-relaxed font-semibold">
                Chào mừng các bé và quý phụ huynh! Hãy nhấn nút <span className="font-bold text-[#F27D26]">QUAY</span> ở tâm hoặc click vào vòng để thử vận may và nhận những phần quà hấp dẫn từ <span className="font-bold text-[#00A8A9]">A&P Co., Ltd!</span>
              </p>
            </div>

            <div className="transition-all duration-300">
              <LuckyWheel
                onSpinComplete={handleSpinComplete}
                isSpinning={isSpinning}
                setIsSpinning={setIsSpinning}
                onSpinRequest={handleSpinRequest}
                winners={winners}
              />
            </div>
          </div>

          {/* RIGHT: Dynamic Information cards */}
          <div className="lg:col-span-5 space-y-6">
            {/* Instruction Panel */}
            <div className="bg-white rounded-2xl p-5 border border-teal-550/10 shadow-[0_8px_30px_rgba(0,100,100,0.06)] relative overflow-hidden text-slate-800">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-[#F27D26] animate-pulse" />
                <h3 className="text-sm uppercase font-black text-[#F27D26] tracking-wider font-sans">
                  Vòng Quay Tự Động 1/6
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                Chương trình vòng quay may mắn diễn ra liên tục! Bạn chỉ cần nhấn nút <span className="font-extrabold text-[#00A8A9] uppercase">QUAY NGAY</span> ở tâm. Hệ thống sẽ tự động gán số thứ tự từ <span className="font-bold text-[#F27D26] font-mono leading-none">1 tới 100</span> cho các lượt quay và ghi nhận lịch sử trúng thưởng ngay lập tức.
              </p>
            </div>

            {/* Archive list of winners */}
            <WinnersList
              winners={winners}
            />
          </div>

        </div>
      </main>

      {/* Floating Popup Celebration: Beautiful visual confetti when winning a prize */}
      <AnimatePresence>
        {showWinnerModal && wonPrize && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-hidden cursor-pointer"
            onClick={() => {
              setShowWinnerModal(false);
              handleNewTurn();
            }}
          >
            {/* CSS Animated Falling Confetti Shower over the whole backdrop! */}
            <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-20 flex justify-around">
              {[...Array(40)].map((_, i) => {
                const colors = ['#00A8A9', '#F27D26', '#FFD700', '#FF1493', '#00FF7F', '#00CED1'];
                const scale = 0.5 + Math.random() * 1.0;
                const delay = Math.random() * 2.5;
                const duration = 2.5 + Math.random() * 3.0;
                return (
                  <div
                    key={i}
                    className="absolute w-2.5 h-2.5 rounded-xs animate-confetti"
                    style={{
                      left: `${(i / 40) * 100}%`,
                      backgroundColor: colors[i % colors.length],
                      animationDuration: `${duration}s`,
                      animationDelay: `${delay}s`,
                      transform: `scale(${scale})`,
                      top: `-20px`,
                    }}
                  />
                );
              })}
            </div>

            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0, transition: { type: 'spring', damping: 20 } }}
              exit={{ scale: 0.9, y: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-8 max-w-sm w-full border border-teal-500/20 text-center relative overflow-hidden shadow-2xl z-30 cursor-default"
            >
              {/* Confetti element inside the card too */}
              <div className="absolute top-[-3rem] left-[-3rem] w-32 h-32 bg-teal-500/10 rounded-full blur-2xl" />
              <div className="absolute bottom-[-3rem] right-[-3rem] w-32 h-32 bg-orange-200/10 rounded-full blur-2xl" />

              {/* Prominent Company Brand Logo displayed in the congratulations popup header */}
              <CompanyLogo className="scale-110 mb-4 mx-auto" />

              <div className="w-16 h-16 bg-teal-500/10 text-teal-650 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce border border-teal-100">
                <Trophy className="w-8 h-8 text-[#00A8A9] stroke-[2.5]" />
              </div>

              <span className="text-[10px] uppercase tracking-[0.2em] font-black text-teal-650 block mb-1.5 font-sans">
                Chúc mừng đã trúng giải
              </span>

              <h2 className="text-3xl font-black text-[#00A8A9] tracking-tight leading-none px-2 font-sans mb-4 uppercase italic">
                {wonPrize}
              </h2>

              <p className="text-xs text-slate-500 mb-6 max-w-xs mx-auto leading-relaxed font-semibold">
                Phần quà hấp dẫn đã được ghi nhận tự động cho <span className="font-extrabold text-[#F27D26] uppercase text-sm block mt-1">{participant?.fullName || 'Lượt quay'}</span>. Hãy liên hệ với Ban tổ chức để nhận giải ngay nhé!
              </p>

              {/* Reset to fresh form button */}
              <button
                id="btn-confirm-and-reset"
                onClick={() => {
                  setShowWinnerModal(false);
                  handleNewTurn();
                }}
                className="w-full bg-gradient-to-r from-teal-500 to-[#00CED1] hover:shadow-[0_4px_15px_rgba(0,181,181,0.25)] hover:brightness-105 text-white font-bold py-3.5 px-6 rounded-xl duration-200 transition-all text-xs uppercase tracking-wider cursor-pointer"
              >
                Nhận giải & Lượt quay tiếp
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating System Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed bottom-5 right-5 z-[110] flex items-center gap-2 px-4 py-3 rounded-xl border shadow-2xl text-xs font-semibold select-none backdrop-blur-md ${
              notification.type === 'success'
                ? 'bg-teal-50 border-teal-200 text-teal-800'
                : notification.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : notification.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-slate-800 border-slate-700 text-white'
            }`}
          >
            <Sparkles className="w-4 h-4 text-teal-650 animate-pulse" />
            <span>{notification.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating System Admin Settings: Keeps all configurations and customization options hidden from players */}
      <AnimatePresence>
        {showAdminConfig && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAdminConfig(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0, transition: { type: 'spring', damping: 25 } }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full border border-teal-500/10 shadow-2xl space-y-6 my-8 max-h-[90vh] overflow-y-auto relative text-left text-slate-850 cursor-default"
            >
              {/* Header section */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-orange-500/10 rounded-xl flex items-center justify-center border border-orange-500/20">
                    <Settings className="w-5 h-5 text-orange-500 animate-spin" style={{ animationDuration: '6s' }} />
                  </div>
                  <div>
                    <h2 className="text-md font-black font-sans uppercase text-slate-800 tracking-wide">
                      Cài Đặt Hệ Thống
                    </h2>
                    <span className="text-[10px] text-orange-600 block font-bold uppercase tracking-wider">
                      Cấu hình Độc quyền Ban Tổ Chức A&P
                    </span>
                  </div>
                </div>
                <button
                  id="btn-close-admin-panel"
                  onClick={() => setShowAdminConfig(false)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] rounded-xl font-bold cursor-pointer transition-colors"
                >
                  Đóng lại
                </button>
              </div>

              {/* Subtitle instructions */}
              <p className="text-xs text-slate-500 font-semibold leading-relaxed font-sans">
                Tại đây, Ban tổ chức cấu hình ảnh biểu tượng tâm của vòng quay, liên kết tài khoản Google. Tất cả tùy chọn được tự động lưu ngay khi thao tác. Nhấn ra ngoài bất kỳ lúc nào để thoát.
              </p>

              {/* ACCORDION CONTAINERS FOR PROFESSIONAL SCROLL-FREE LAYOUT */}
              <div className="space-y-3.5 pt-2">
                
                {/* 1. THAY ĐỔI LOGO VÒNG XOAY */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                  <button
                    onClick={() => setOpenSection(openSection === 'logo' ? null : 'logo')}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100/85 transition-colors cursor-pointer text-left"
                  >
                    <span className="font-extrabold text-xs text-[#008080] uppercase tracking-wider">
                      1. Thay đổi Logo vòng xoay
                    </span>
                    {openSection === 'logo' ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {openSection === 'logo' && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-4 border-t border-slate-150 space-y-2 overflow-hidden"
                      >
                        <CompanyLogo adminMode={true} className="w-full" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 2. QUẢN LÝ DỮ LIỆU & LỊCH SỬ CŨ */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                  <button
                    onClick={() => setOpenSection(openSection === 'sheets' ? null : 'sheets')}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100/85 transition-colors cursor-pointer text-left"
                  >
                    <span className="font-extrabold text-xs text-[#008080] uppercase tracking-wider">
                      2. Quản lý Dữ liệu & Lịch Sử Cũ
                    </span>
                    {openSection === 'sheets' ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {openSection === 'sheets' && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-4 border-t border-slate-150 space-y-2 overflow-hidden"
                      >
                        <GoogleSheetsConfig
                          winners={winners}
                          onClearWinners={() => {
                            setWinners([]);
                            setParticipant(null);
                            participantRef.current = null;
                            localStorage.setItem('ap_last_seq', '0');
                            localStorage.removeItem('ap_raw_winners');
                          }}
                          loadLocalDatabase={loadLocalDatabase}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* 3. QUẢN LÝ ÂM THANH */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                  <button
                    onClick={() => setOpenSection(openSection === 'audio' ? null : 'audio')}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100/85 transition-colors cursor-pointer text-left"
                  >
                    <span className="font-extrabold text-xs text-[#008080] uppercase tracking-wider">
                      3. Quản lý Hiệu ứng Âm thanh
                    </span>
                    {openSection === 'audio' ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {openSection === 'audio' && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="p-4 border-t border-slate-150 space-y-4 overflow-hidden"
                      >
                        {/* Toggle Sound effects */}
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-extrabold text-slate-800 block">Âm thanh vui nhộn</span>
                            <span className="text-[10px] text-slate-500 block font-medium">Tiếng lách cách kịch tính khi vòng đang xoay và chuông reo reo rộn rã khi trúng giải</span>
                          </div>
                          <button
                            onClick={() => setSoundEffectsEnabled(!soundEffectsEnabled)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer flex-shrink-0 ${
                              soundEffectsEnabled ? 'bg-teal-500' : 'bg-slate-300'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                soundEffectsEnabled ? 'translate-x-[22px]' : 'translate-x-[4px]'
                              }`}
                            />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

              </div>

              {/* Informative Auto-save helper line */}
              <div className="pt-2 text-center">
                <span className="text-[11px] text-slate-400 font-semibold block">
                  ✓ Toàn bộ thay đổi luôn được lưu tự động.
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Click ra ngoài vùng màu trắng để quay về giao diện.
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Humble aesthetic footer */}
      <footer className="border-t border-slate-100 bg-white/40 py-5 text-center px-4 space-y-1.5">
        <p className="text-[11px] text-slate-400 font-semibold tracking-wide">
          © 2026 A&P Co., Ltd. Tất cả quyền được bảo lưu. Bản quyền thuộc về "Phương tiện đạt tri thức".
        </p>
        <p className="text-[11.5px] font-bold text-slate-500">
          Website chính thức: <a href="https://anhphuoc.com.vn/" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-850 underline transition-colors inline-flex items-center gap-1 font-extrabold">anhphuoc.com.vn</a>
        </p>
        <div className="flex flex-col items-center gap-1.5 pt-1 pb-1">
          <span className="text-[10px] uppercase font-black tracking-wider text-slate-400">Mã QR Website Công ty</span>
          <div className="p-2.5 bg-white rounded-2xl shadow-xs border border-slate-150 inline-block">
            <img 
              src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=https://anhphuoc.com.vn/" 
              alt="Mã QR Website Anh Phước" 
              className="w-[120px] h-[120px] select-none rounded-lg"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
