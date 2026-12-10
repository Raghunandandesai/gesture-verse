import { Hand, Keyboard, Mic, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { GESTURE_EFFECTS, GESTURE_LABELS } from '../core/gestureClassifier';
import type { GestureType } from '../core/types';

interface GestureTutorialModalProps {
  open: boolean;
  initialTab?: 'gestures' | 'onboarding' | 'shortcuts';
  onClose: () => void;
  onLaunchCamera?: () => void;
}

const GESTURE_CARDS: Array<{
  type: GestureType;
  accent: string;
  cue: string;
}> = [
  { type: 'OPEN_PALM', accent: '#00F5FF', cue: '5 fingers extended wide' },
  { type: 'CLOSED_FIST', accent: '#FF8A32', cue: 'All fingers curled inward' },
  { type: 'POINTING', accent: '#1677FF', cue: 'Index finger extended' },
  { type: 'PEACE_SIGN', accent: '#FF35C5', cue: 'Index + middle V-sign' },
  { type: 'PINCH', accent: '#A3FF12', cue: 'Thumb + index tips touching' },
];

const SHORTCUTS = [
  { keys: '1 – 5', desc: 'Switch between the 5 interactive 3D environments' },
  { keys: 'R', desc: 'Reset camera perspective and particle damping' },
  { keys: 'H', desc: 'Hide or show bottom control dock (Zen cinema mode)' },
  { keys: 'F', desc: 'Toggle fullscreen laboratory viewport' },
  { keys: 'Space', desc: 'Pause or resume particle time flow' },
  { keys: 'T', desc: 'Switch between Dark and Light interface theme' },
];

export function GestureTutorialModal({
  open,
  initialTab = 'gestures',
  onClose,
  onLaunchCamera,
}: GestureTutorialModalProps) {
  const [tab, setTab] = useState<'gestures' | 'onboarding' | 'shortcuts'>(initialTab);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gv-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="lab-panel-elevated w-full max-w-3xl rounded-2xl p-6 shadow-2xl max-h-[88vh] overflow-y-auto gv-scroll text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
          <div>
            <h2 id="gv-modal-title" className="font-display text-xl font-bold tracking-wide">
              GESTUREVERSE Interactive Guide
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Real-time hand tracking, voice frequency mapping, and device controls
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Tab Switcher */}
        <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setTab('gestures')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'gestures'
                ? 'bg-[#1677FF] text-white'
                : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
            }`}
          >
            Hand Gestures
          </button>
          <button
            type="button"
            onClick={() => setTab('onboarding')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'onboarding'
                ? 'bg-[#1677FF] text-white'
                : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
            }`}
          >
            Quick Onboarding
          </button>
          <button
            type="button"
            onClick={() => setTab('shortcuts')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'shortcuts'
                ? 'bg-[#1677FF] text-white'
                : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
            }`}
          >
            Keyboard Shortcuts
          </button>
        </div>

        {tab === 'gestures' && (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {GESTURE_CARDS.map((card) => (
              <div
                key={card.type}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-display text-base font-semibold"
                    style={{ color: card.accent }}
                  >
                    {GESTURE_LABELS[card.type]}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {card.cue}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {GESTURE_EFFECTS[card.type]}
                </p>
              </div>
            ))}
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-4">
              <span className="font-display text-base font-semibold text-[#00E6A0]">
                Spatial Hand Motion
              </span>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                Move your hand left, right, up, or down in front of the camera to smoothly translate and tilt the 3D particle formation.
              </p>
            </div>
          </div>
        )}

        {tab === 'onboarding' && (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-4 rounded-xl border border-slate-200 dark:border-white/10 p-4">
              <Hand className="h-6 w-6 shrink-0 text-[#00F5FF] mt-0.5" />
              <div>
                <h3 className="font-display text-base font-semibold">
                  1. Activate Webcam Hand Tracking
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Click Activate Camera in the dock or Camera Panel. MediaPipe runs 100% locally in your browser to detect 21 3D landmarks per hand.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 rounded-xl border border-slate-200 dark:border-white/10 p-4">
              <Mic className="h-6 w-6 shrink-0 text-[#00E6A0] mt-0.5" />
              <div>
                <h3 className="font-display text-base font-semibold">
                  2. Connect Voice & Sound Reactivity
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Activate Microphone to drive Web Audio FFT bass swells, vocal expansion, and high-frequency luminescence without recording any audio.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 rounded-xl border border-slate-200 dark:border-white/10 p-4">
              <Smartphone className="h-6 w-6 shrink-0 text-[#9B5CFF] mt-0.5" />
              <div>
                <h3 className="font-display text-base font-semibold">
                  3. Tilt, Orbit, or Use Fallback Controls
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  On mobile devices, enable Motion Sensors to tilt the universe. On desktops or when permissions are denied, mouse drag and labeled Fallback Controls remain ready.
                </p>
              </div>
            </div>
            {onLaunchCamera && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onLaunchCamera();
                    onClose();
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#00F5FF] text-[#050510] font-semibold text-sm hover:opacity-90 transition-opacity"
                >
                  Activate Camera Now
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'shortcuts' && (
          <div className="mt-5 divide-y divide-slate-200 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10">
            {SHORTCUTS.map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <Keyboard className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-700 dark:text-slate-200">{item.desc}</span>
                </div>
                <kbd className="font-mono-tabular rounded border border-slate-300 dark:border-white/20 bg-slate-100 dark:bg-white/10 px-2.5 py-1 text-xs font-semibold">
                  {item.keys}
                </kbd>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
