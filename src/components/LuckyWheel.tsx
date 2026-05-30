/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import { Sparkles, Trophy } from 'lucide-react';
import { playSpinTick, playSpinStartSound, playWinFanfare } from '../utils/soundEffects';
import { Winner } from '../types';

interface LuckyWheelProps {
  onSpinComplete: (prize: string) => void;
  isSpinning: boolean;
  setIsSpinning: (spinning: boolean) => void;
  onSpinRequest?: () => boolean;
  winners: Winner[];
}

export const PRIZES = [
  'Voucher Mua 2 tặng 1',
  'Bút dạ quang',
  'Viêt lông bảng ngòi',
  'Viết Quality-Đen',
  'Tập Subaru',
  'Giấy note dạ quang',
  'Bìa lá Subaru',
  'Bìa nút DA'
];

const COLORS = [
  '#00D4D4', // Primary turquoise / neon cyan
  '#FFFFFF', // Pure white
  '#073E3E', // Deep slate teal
  '#E94E77', // Vivid active coral pink
  '#00D4D4',
  '#FFFFFF',
  '#073E3E',
  '#E94E77',
];

const TEXT_COLORS = [
  '#000000', // on turquoise
  '#0A3738', // on white
  '#FFFFFF', // on deep teal
  '#FFFFFF', // on coral pink
  '#000000',
  '#0A3738',
  '#FFFFFF',
  '#FFFFFF',
];

export const LuckyWheel: React.FC<LuckyWheelProps> = ({
  onSpinComplete,
  isSpinning,
  setIsSpinning,
  onSpinRequest,
  winners,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const rotationRef = useRef(0);
  const [bouncePointer, setBouncePointer] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // Audio click context helper (soft click-ticks during rotation)
  const lastTickSegmentRef = useRef(-1);

  useEffect(() => {
    const handleLogoUpdate = () => {
      setLogoUrl(localStorage.getItem('custom_logo_img_data'));
    };
    handleLogoUpdate();
    window.addEventListener('company-logo-updated', handleLogoUpdate);
    return () => {
      window.removeEventListener('company-logo-updated', handleLogoUpdate);
    };
  }, []);

  useEffect(() => {
    drawWheel();
  }, [rotation, logoUrl]);

  const drawWheel = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const center = size / 2;
    const radius = center - 12; // Leave edge padding

    ctx.clearRect(0, 0, size, size);

    // Write background drop shadow style or glowing rings
    ctx.shadowColor = 'rgba(0, 212, 212, 0.35)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;

    // Draw external golden/turquoise artistic rim
    ctx.beginPath();
    ctx.arc(center, center, radius + 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#00D4D4';
    ctx.fill();

    ctx.shadowBlur = 0; // Reset shadow for inner elements

    // Inner rim
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#0D1314';
    ctx.fill();

    const numSegments = PRIZES.length;
    const arcSize = (2 * Math.PI) / numSegments;

    // Save initial drawing state context representation
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(rotation);

    // Draw slices
    for (let i = 0; i < numSegments; i++) {
      const angle = i * arcSize;
      
      // Draw slice background
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius - 4, angle, angle + arcSize);
      ctx.closePath();
      ctx.fillStyle = COLORS[i];
      ctx.fill();

      // Border lines
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * (radius - 4), Math.sin(angle) * (radius - 4));
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Draw prize label texts
      ctx.save();
      const textAngle = angle + arcSize / 2;
      ctx.rotate(textAngle);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = TEXT_COLORS[i];
      
      // Use clean modern Vietnam font styles - scaled up for better legibility
      ctx.font = 'bold 15.5px "Inter", "Segoe UI", sans-serif';

      const label = PRIZES[i];
      // Splitting long text lines nicely
      if (label.length > 15) {
        const words = label.split(' ');
        const midpoint = Math.floor(words.length / 2);
        const firstLine = words.slice(0, midpoint).join(' ');
        const secondLine = words.slice(midpoint).join(' ');
        
        ctx.fillText(firstLine, radius - 32, -9);
        ctx.fillText(secondLine, radius - 32, 9);
      } else {
        ctx.fillText(label, radius - 30, 0);
      }
      ctx.restore();
    }

    ctx.restore();

    // Draw outer golden glowing dots along the frame
    for (let j = 0; j < 24; j++) {
      const dotAngle = (j * 2 * Math.PI) / 24;
      const dotX = center + Math.cos(dotAngle) * (radius + 4);
      const dotY = center + Math.sin(dotAngle) * (radius + 4);
      ctx.beginPath();
      ctx.arc(dotX, dotY, j % 2 === 0 ? 3.5 : 2, 0, 2 * Math.PI);
      ctx.fillStyle = j % 2 === 0 ? '#F27D26' : '#00D4D4';
      ctx.fill();
    }

    // Inner glowing rim - scaled up to support the 112px central button beautifully
    ctx.beginPath();
    ctx.arc(center, center, 53, 0, 2 * Math.PI);
    ctx.fillStyle = '#0D1314';
    ctx.strokeStyle = '#00D4D4';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fill();

    // Draw Central Turquoise A&P Core Monogram logo symbol inside the center rim
    if (!logoUrl) {
      ctx.save();
      ctx.translate(center, center);
      
      // Mini visual symbol of the logo inside the hubcap
      ctx.beginPath();
      // Exterior angled structure (scale down)
      ctx.moveTo(0, -25);
      ctx.lineTo(25, 10);
      ctx.lineTo(15, 10);
      ctx.lineTo(0, -12);
      ctx.lineTo(-15, 10);
      ctx.lineTo(-25, 10);
      ctx.closePath();
      ctx.fillStyle = '#00D4D4';
      ctx.fill();

      // Center divider stem
      ctx.fillStyle = '#00D4D4';
      ctx.fillRect(-4, -5, 8, 22);

      // P Loop (right leg helper)
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.lineTo(15, 5);
      ctx.arc(15, 11, 6, -Math.PI/2, Math.PI/2, false);
      ctx.lineTo(0, 17);
      ctx.closePath();
      ctx.fillStyle = '#00D4D4';
      ctx.fill();

      // Small clean white detail
      ctx.beginPath();
      ctx.arc(0, 11, 2, 0, 2*Math.PI);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      ctx.restore();
    }
  };

  const spin = () => {
    if (isSpinning) return;

    // Check if parent allows spinning (e.g. if name is entered)
    if (onSpinRequest && !onSpinRequest()) {
      return;
    }

    setIsSpinning(true);
    playSpinStartSound();

    // Pre-calculate winning prize sector
    // We determine winning segment index here
    const numSegments = PRIZES.length;
    const arcSize = (2 * Math.PI) / numSegments;
    
    // 1. Choose target prize according to remaining dynamic inventories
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

    (winners || []).forEach(w => {
      const p = w.prize;
      if (wonCounts[p] !== undefined) {
        wonCounts[p]++;
      } else {
        if (p.includes('Voucher') || p.includes('Mua 2')) wonCounts['Voucher Mua 2 tặng 1']++;
        else if (p.includes('Bút dạ quang') || p.includes('dạ quang')) {
          if (p.includes('Giấy note')) wonCounts['Giấy note dạ quang']++;
          else wonCounts['Bút dạ quang']++;
        }
        else if (p.includes('lông bảng')) wonCounts['Viêt lông bảng ngòi']++;
        else if (p.includes('Quality')) wonCounts['Viết Quality-Đen']++;
        else if (p.includes('Tập')) wonCounts['Tập Subaru']++;
        else if (p.includes('Bìa lá')) wonCounts['Bìa lá Subaru']++;
        else if (p.includes('Bìa nút')) wonCounts['Bìa nút DA']++;
      }
    });

    const remainingStock = {
      'Voucher Mua 2 tặng 1': Math.max(0, 30 - wonCounts['Voucher Mua 2 tặng 1']),
      'Bút dạ quang': Math.max(0, 10 - wonCounts['Bút dạ quang']),
      'Viêt lông bảng ngòi': Math.max(0, 10 - wonCounts['Viêt lông bảng ngòi']),
      'Viết Quality-Đen': Math.max(0, 10 - wonCounts['Viết Quality-Đen']),
      'Tập Subaru': Math.max(0, 10 - wonCounts['Tập Subaru']),
      'Giấy note dạ quang': Math.max(0, 10 - wonCounts['Giấy note dạ quang']),
      'Bìa lá Subaru': Math.max(0, 10 - wonCounts['Bìa lá Subaru']),
      'Bìa nút DA': Math.max(0, 10 - wonCounts['Bìa nút DA'])
    };

    const weights: Record<string, number> = {
      'Voucher Mua 2 tặng 1': remainingStock['Voucher Mua 2 tặng 1'],
      'Bút dạ quang': remainingStock['Bút dạ quang'],
      'Viêt lông bảng ngòi': remainingStock['Viêt lông bảng ngòi'],
      'Viết Quality-Đen': remainingStock['Viết Quality-Đen'],
      'Tập Subaru': remainingStock['Tập Subaru'],
      'Giấy note dạ quang': remainingStock['Giấy note dạ quang'],
      'Bìa lá Subaru': remainingStock['Bìa lá Subaru'],
      'Bìa nút DA': remainingStock['Bìa nút DA']
    };

    const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
    
    let chosenPrize = '';
    if (totalWeight <= 0) {
      alert('Tất cả quà tặng trong kho đã hết! (Tối đa 100 lượt quay trúng giải)');
      setIsSpinning(false);
      return;
    }

    const randNum = Math.random() * totalWeight;
    let cumulative = 0;
    
    for (const [prizeName, weight] of Object.entries(weights)) {
      cumulative += weight;
      if (randNum <= cumulative) {
        chosenPrize = prizeName;
        break;
      }
    }
    
    if (!chosenPrize) {
      chosenPrize = 'Voucher Mua 2 tặng 1';
    }

    // 2. Find all segment indices representing this chosen prize on the wheel
    const matchingIndices: number[] = [];
    PRIZES.forEach((p, idx) => {
      if (p === chosenPrize) {
        matchingIndices.push(idx);
      }
    });

    // 3. Pick one of the matching segment indices at random to land on
    const prizeIndex = matchingIndices.length > 0
      ? matchingIndices[Math.floor(Math.random() * matchingIndices.length)]
      : Math.floor(Math.random() * numSegments);
    
    // Let's decide target rotation
    // A spin should rotate several full circles, then land in the correct sector.
    // The top indicator of the wheel points at -PI / 2 (-90 deg / 12 o'clock).
    // Angle on canvas is calculated clockwise starting at 0 (3 o'clock).
    // Prize angle at top = 270 deg / -90 deg.
    // So target angle is (270 deg - segmentMiddleAngle).
    
    const segmentMiddle = prizeIndex * arcSize + arcSize / 2;
    // Target rotation to land with segmentMiddle pointing directly at 270 degrees (-Math.PI/2)
    const targetBaseRotation = (3 * Math.PI) / 2 - segmentMiddle;
    
    const extraSpins = 6 + Math.floor(Math.random() * 4); // 6 to 9 full spins
    const finalTargetRotation = rotationRef.current + extraSpins * 2 * Math.PI + (targetBaseRotation - (rotationRef.current % (2 * Math.PI)));

    const startTime = performance.now();
    const duration = 5200; // 5.2 seconds spin

    const animate = (time: number) => {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out cubic cubic equation
      // cubic bezier(0.25, 1, 0.5, 1) style deceleration
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentRotation = rotationRef.current + (finalTargetRotation - rotationRef.current) * easeOut;

      setRotation(currentRotation);

      // Tick visual calculation
      // Find out which segment is passing 270 degrees (-Math.PI / 2)
      const currentIndicatorOffset = (1.5 * Math.PI - currentRotation) % (2 * Math.PI);
      const normalizedIndicatorAngle = currentIndicatorOffset < 0 ? currentIndicatorOffset + 2 * Math.PI : currentIndicatorOffset;
      const currentSegment = Math.floor(normalizedIndicatorAngle / arcSize) % numSegments;

      if (currentSegment !== lastTickSegmentRef.current) {
        lastTickSegmentRef.current = currentSegment;
        setBouncePointer(true);
        playSpinTick();
        setTimeout(() => setBouncePointer(false), 90);
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        rotationRef.current = finalTargetRotation;
        setIsSpinning(false);
        playWinFanfare();
        onSpinComplete(PRIZES[prizeIndex]);
      }
    };

    requestAnimationFrame(animate);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative p-6 bg-white/5 rounded-full border border-white/10 shadow-2xl backdrop-blur-md shadow-[0_0_50px_rgba(0,212,212,0.15)]">
        
        {/* Artistic paint accents */}
        <div className="absolute top-[-20px] right-[-20px] w-36 h-36 bg-[#00D4D4] rounded-full opacity-10 blur-[50px] pointer-events-none" />
        <div className="absolute bottom-[-10px] left-[-10px] w-30 h-30 bg-[#E94E77] rounded-full opacity-10 blur-[40px] pointer-events-none" />

        {/* Dynamic Indicator Arrow (Marker Pointer at top) */}
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 z-20 transition-transform duration-75 ${
            bouncePointer ? 'scale-y-[0.80] translate-y-1' : 'scale-y-100'
          }`}
          style={{ transformOrigin: 'top center' }}
        >
          {/* Neon Pointer Arrow Pin */}
          <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M17 40L3 14C1 10.5 3.5 6 7.5 6H26.5C30.5 6 33 10.5 31 14L17 40Z"
              fill="#00D4D4"
              stroke="#FFF"
              strokeWidth="3.5"
            />
            {/* Pulsing visual core */}
            <circle cx="17" cy="14" r="5" fill="#FFF" />
          </svg>
        </div>

        {/* Core Canvas Element - Scaled up from 400x400 to 500x500 for enhanced visibility and clarity */}
        <canvas
          ref={canvasRef}
          width={500}
          height={500}
          onClick={spin}
          className="max-w-[348px] xs:max-w-[380px] sm:max-w-[450px] md:max-w-[500px] w-full aspect-square block cursor-pointer select-none relative z-10"
        />

        {/* Central visual indicator details - scaled from 92px to 110px */}
        <button
          id="btn-spin-wheel"
          disabled={isSpinning}
          onClick={spin}
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-[110px] h-[110px] rounded-full flex flex-col items-center justify-center font-bold tracking-widest uppercase transition-all duration-300 outline-none select-none border-4 overflow-hidden active:scale-95 text-center shadow-lg ${
            isSpinning
              ? 'bg-zinc-800/90 cursor-not-allowed text-white/30 border-white/20'
              : 'bg-[#F27D26] text-white hover:scale-105 active:scale-95 hover:shadow-[0_0_35px_rgba(242,125,38,0.7)] border-white cursor-pointer'
          }`}
        >
          {logoUrl ? (
            <>
              {/* Custom uploaded image back-cover */}
              <img 
                src={logoUrl} 
                className="absolute inset-0 w-full h-full object-cover bg-white" 
                alt="Logo tâm" 
              />
              {/* Semi-transparent protective layer for high text legibility */}
              <div className={`absolute inset-0 z-10 flex flex-col items-center justify-center transition-all ${
                isSpinning ? 'bg-black/75 text-white/40' : 'bg-black/55 text-white'
              }`}>
                <span className="text-[14px] font-sans font-black leading-none drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,1)]">QUAY</span>
                <span className="text-[10px] font-sans font-black mt-1.5 drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,1)]">NGAY</span>
              </div>
            </>
          ) : (
            <>
              <span className="text-[14.5px] font-sans font-black leading-tight">QUAY</span>
              <span className="text-[10.5px] font-sans opacity-95 mt-1">NGAY</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-5 text-center px-4 w-full max-w-xl">
        <p className="text-xs text-slate-900 font-extrabold flex items-center justify-center gap-1.5 leading-none">
          <Sparkles className="w-3.5 h-3.5 text-teal-600 animate-pulse flex-shrink-0" />
          <span>Ấn nút <span className="font-black text-[#008080] uppercase">QUAY</span> ở tâm hoặc click vào vòng để thử vận may!</span>
        </p>
      </div>
    </div>
  );
};
