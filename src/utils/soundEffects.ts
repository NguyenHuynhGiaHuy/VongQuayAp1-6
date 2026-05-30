/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Global AudioContext wrapper to reuse the same context and bypass browser auto-play restrictions on user interaction
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      sharedAudioCtx = new AudioContextClass();
    }
  }
  // Try to resume if suspended (standard browser security feature)
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a mechanical tick sound as the wheel pointer bounces off pegs
 */
export function playSpinTick() {
  if (typeof window !== 'undefined' && localStorage.getItem('ap_sound_effects_enabled') === 'false') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = 'triangle';
    // Sharp high pitch decaying instantly into a lower thump
    osc.frequency.setValueAtTime(450, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.05);

    gainNode.gain.setValueAtTime(0.06, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch (e) {
    console.warn('Audio tick playback error:', e);
  }
}

/**
 * Plays a rising slide frequency sweep when the wheel is spun
 */
export function playSpinStartSound() {
  if (typeof window !== 'undefined' && localStorage.getItem('ap_sound_effects_enabled') === 'false') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(100, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.45);

    gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.15);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch (e) {
    console.warn('Audio spin start playback error:', e);
  }
}

/**
 * Plays a rich, sparkling, celebratory chime fanfare when winning a prize.
 * It synthesizes a gorgeous arpeggio chord progression in C-Major Pentatonic!
 */
export function playWinFanfare() {
  if (typeof window !== 'undefined' && localStorage.getItem('ap_sound_effects_enabled') === 'false') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [
      261.63, // C4
      329.63, // E4
      392.00, // G4
      523.25, // C5
      659.25, // E5
      783.99, // G5
      1046.50 // C6
    ];

    // Play an ascending arpeggio with sparkling sine + triangle waves
    notes.forEach((freq, idx) => {
      const noteDelay = idx * 0.09;
      
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      // Combine warm soft triangle with crystal sine harmonics
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + noteDelay);

      // Slightly bend the final high note for a magical vibrato
      if (idx === notes.length - 1) {
        osc.frequency.setValueAtTime(freq, now + noteDelay);
        osc.frequency.linearRampToValueAtTime(freq + 15, now + noteDelay + 0.8);
      }

      // Filter to keep sound soothing and premium
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, now + noteDelay);
      filter.frequency.exponentialRampToValueAtTime(800, now + noteDelay + 0.82);

      // Apply quick attack and smooth Exponential decay envelope
      gainNode.gain.setValueAtTime(0.001, now + noteDelay);
      gainNode.gain.linearRampToValueAtTime(0.08, now + noteDelay + 0.03);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + noteDelay + 0.8);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + noteDelay);
      osc.stop(now + noteDelay + 0.85);
    });

    // Add a satisfying low-mid backing resonance after a tiny delay
    setTimeout(() => {
      playSubharmonicWarmth(ctx);
    }, 180);

  } catch (e) {
    console.warn('Audio win fanfare playback error:', e);
  }
}

function playSubharmonicWarmth(ctx: AudioContext) {
  try {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(130.81, ctx.currentTime); // Low C3 root
    
    gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 1.25);
  } catch (e) {
    // Fail silently
  }
}
