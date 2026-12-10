import {
  ArrowDown,
  ArrowRight,
  Cpu,
  Eye,
  Hand,
  Lock,
  Mic,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useState } from 'react';
import { ENVIRONMENTS } from '../core/environmentConfig';
import type { EnvironmentId, SensorStatus, ThemeMode } from '../core/types';

interface LandingViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onEnterUniverse: (env?: EnvironmentId) => void;
  onEnterGame: () => void;
  onSelectPreviewEnv: (env: EnvironmentId) => void;
  activePreviewEnv: EnvironmentId;
  cameraStatus: SensorStatus;
  micStatus: SensorStatus;
  motionStatus: SensorStatus;
}

export function LandingView({
  theme,
  onToggleTheme,
  onEnterUniverse,
  onEnterGame,
  onSelectPreviewEnv,
  activePreviewEnv,
  cameraStatus,
  micStatus,
  motionStatus,
}: LandingViewProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navItems = [
    { label: 'Home', href: '#home' },
    { label: 'Explore', href: '#explore' },
    { label: 'Experiences', href: '#experiences' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Privacy', href: '#privacy' },
    { label: 'About', href: '#about' },
  ];

  return (
    <div className="relative z-10 min-h-screen w-full text-slate-900 dark:text-slate-100">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 border-b border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#050510]/90">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#home"
            className="font-display text-lg sm:text-xl font-bold tracking-[0.14em] text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            GESTUREVERSE
          </a>

          {/* Zone 2: Clean Text Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#1677FF] dark:hover:text-[#00F5FF] transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation menu"
              className="lg:hidden px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => onEnterUniverse()}
              className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-gradient-to-r from-[#1677FF] to-[#00F5FF] text-[#050510] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              Enter the Universe
            </button>
          </div>
        </div>

        {/* Mobile Drawer Nav */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#080B24] px-4 py-3 flex flex-wrap gap-4 text-sm"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className="text-slate-700 dark:text-slate-200 hover:text-[#00F5FF] whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* HERO SECTION: Transparent over live interactive 3D Galaxy */}
      <section
        id="home"
        className="pointer-events-none relative flex min-h-[calc(100vh-4rem)] flex-col justify-between px-4 sm:px-8 py-10 mx-auto max-w-[1440px]"
      >
        {/* Top Hero Utility Strip (Sensor Status & Theme Toggle) */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4">
          <div className="font-mono-tabular text-xs tracking-wider text-slate-200 bg-[#080B24]/85 border border-[#00F5FF]/25 rounded-lg px-3.5 py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>CAMERA: {cameraStatus}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>MICROPHONE: {micStatus}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>MOTION: {motionStatus}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-[#00E6A0]">PROCESSING: LOCAL DEVICE</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light interface theme' : 'Switch to dark interface theme'}
            className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#080B24]/85 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-[#00F5FF]/60 transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-[#FFD166]" /> : <Moon className="h-4 w-4 text-[#00F5FF]" />}
            <span>{theme === 'dark' ? 'Light Interface' : 'Dark Interface'}</span>
          </button>
        </div>

        {/* Focal Hero Typography */}
        <div className="my-auto py-10 max-w-3xl">
          <p className="font-mono-tabular text-xs sm:text-sm tracking-[0.2em] text-[#00F5FF] mb-4">
            HOLOGRAPHIC INTERACTION LABORATORY
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-bold leading-[1.05] tracking-tight text-white [text-wrap:balance]">
            YOUR WORLD.
            <br />
            YOUR MOVEMENTS.
            <br />
            <span className="bg-gradient-to-r from-[#00F5FF] via-[#9B5CFF] to-[#FF35C5] bg-clip-text text-transparent">
              YOUR CONTROL.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-base sm:text-lg text-slate-200 leading-relaxed bg-[#050510]/55 rounded-xl p-3 sm:p-0 sm:bg-transparent">
            Step into an immersive universe where your hands, voice and movements become the ultimate control system.
          </p>

          <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onEnterUniverse()}
              className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#1677FF] via-[#00F5FF] to-[#00E6A0] px-6 py-3.5 text-sm font-bold text-[#050510] shadow-lg hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              <span>ENTER THE UNIVERSE</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onEnterGame}
              className="inline-flex items-center gap-2 rounded-xl border border-[#FF35C5]/60 bg-[#170B35]/85 px-6 py-3.5 text-sm font-semibold text-white hover:border-[#00F5FF] transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-[#FF35C5]" />
              <span>PLAY RPS LIGHT GAME</span>
            </button>
            <a
              href="#experiences"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-[#080B24]/80 px-6 py-3.5 text-sm font-semibold text-white hover:border-[#00F5FF] transition-colors whitespace-nowrap"
            >
              <span>EXPLORE EXPERIENCES</span>
            </a>
          </div>
        </div>

        {/* Bottom Hero Prompt: Interactive Galaxy Hint & Scroll Anchor */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-slate-300">
          <span>Move your pointer or drag across space to orbit the live 3D particle galaxy</span>
          <a
            href="#explore"
            className="inline-flex items-center gap-1.5 font-medium text-[#00F5FF] hover:underline"
          >
            <span>Scroll to explore</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </a>
        </div>
      </section>

      {/* Solid Background Container for Content Sections Below the Hero */}
      <div className="bg-[#F4F6FB] dark:bg-[#050510] border-t border-slate-200 dark:border-white/10">
        {/* EXPLORE SECTION */}
        <section id="explore" className="mx-auto max-w-[1440px] px-4 sm:px-8 py-20">
          <div className="max-w-2xl">
            <p className="font-mono-tabular text-xs tracking-[0.18em] text-[#1677FF] dark:text-[#00F5FF]">
              MULTIMODAL CONTROL
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold [text-wrap:balance]">
              Three physical senses driving one real-time GPU universe
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
              GESTUREVERSE fuses MediaPipe computer vision, Web Audio frequency analysis, and device orientation kinematics directly inside your browser. Every sensor stays inactive until you choose to enable it.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="lab-panel rounded-2xl p-6">
              <Hand className="h-7 w-7 text-[#00F5FF]" />
              <h3 className="mt-4 font-display text-xl font-semibold">
                21-Point Hand Tracking
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Detects Left and Right hands, Open Palm expansion, Closed Fist compression, Pointing streams, Peace Sign helices, and Pinch singularities over your live webcam feed.
              </p>
            </article>

            <article className="lab-panel rounded-2xl p-6">
              <Mic className="h-7 w-7 text-[#00E6A0]" />
              <h3 className="mt-4 font-display text-xl font-semibold">
                Voice & Frequency FFT
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Real-time Web Audio API spectrum analysis maps vocal amplitude, bass weight, and treble brightness to particle expansion, pulsing spheres, and luminous color shifts.
              </p>
            </article>

            <article className="lab-panel rounded-2xl p-6">
              <Smartphone className="h-7 w-7 text-[#9B5CFF]" />
              <h3 className="mt-4 font-display text-xl font-semibold">
                Physical Tilt & Motion
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                On supported smartphones and tablets, tilting left, right, forward, or backward steers the 3D universe camera—with responsive mouse and keyboard fallbacks on desktop.
              </p>
            </article>
          </div>
        </section>

        {/* EXPERIENCES SECTION: All 5 Interactive 3D Environments */}
        <section
          id="experiences"
          className="border-t border-slate-200 dark:border-white/10 bg-white/70 dark:bg-[#080B24]/60 py-20"
        >
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono-tabular text-xs tracking-[0.18em] text-[#9B5CFF]">
                  FIVE INTERACTIVE WORLDS
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold">
                  Choose Your 3D Environment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onEnterUniverse(activePreviewEnv)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#1677FF] dark:border-[#00F5FF]/50 px-4 py-2 text-sm font-semibold text-[#1677FF] dark:text-[#00F5FF] hover:bg-[#1677FF]/10 transition-colors"
              >
                <span>Open Full Laboratory</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ENVIRONMENTS.map((env, index) => {
                const isSelected = activePreviewEnv === env.id;
                return (
                  <div
                    key={env.id}
                    className={`lab-panel rounded-2xl p-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 ${
                      isSelected ? 'ring-2 ring-[#00F5FF]' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono-tabular">0{index + 1} · {env.shortName}</span>
                        <div className="flex items-center gap-1">
                          {env.palette.map((hex) => (
                            <span
                              key={hex}
                              className="h-2.5 w-2.5 rounded-full border border-white/20"
                              style={{ backgroundColor: hex }}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      </div>

                      <h3 className="mt-3 font-display text-xl font-bold" style={{ color: env.accentHex }}>
                        {env.name}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {env.tagline}
                      </p>
                      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {env.description}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => onEnterUniverse(env.id)}
                        className="flex-1 rounded-lg bg-slate-900 dark:bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1677FF] dark:hover:bg-[#00F5FF] dark:hover:text-[#050510] transition-colors whitespace-nowrap"
                      >
                        Launch {env.shortName}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectPreviewEnv(env.id)}
                        className="rounded-lg border border-slate-300 dark:border-white/15 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-[#00F5FF] transition-colors whitespace-nowrap"
                      >
                        Preview Hero
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="mx-auto max-w-[1440px] px-4 sm:px-8 py-20">
          <div className="max-w-2xl">
            <p className="font-mono-tabular text-xs tracking-[0.18em] text-[#00E6A0]">
              LOCAL PROCESSING PIPELINE
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold">
              How GESTUREVERSE Works
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01. Activate Sensors',
                icon: Eye,
                color: '#00F5FF',
                body: 'Explicitly grant permission for camera, microphone, or motion sensors only when you toggle them ON.',
              },
              {
                step: '02. Local Inference',
                icon: Cpu,
                color: '#9B5CFF',
                body: 'MediaPipe Hand Landmarker and Web Audio AnalyserNode extract hand poses and FFT spectrums inside browser memory.',
              },
              {
                step: '03. Smooth Damping',
                icon: Sparkles,
                color: '#FF35C5',
                body: 'Exponential damping filters raw sensor jitter so hand trajectories and voice swells feel fluid and responsive.',
              },
              {
                step: '04. GPU Particle Shaders',
                icon: Hand,
                color: '#00E6A0',
                body: 'Custom GLSL shaders animate thousands of particles per frame at 30–60 FPS with automatic quality scaling.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="lab-panel rounded-2xl p-6">
                  <Icon className="h-6 w-6" style={{ color: item.color }} />
                  <h3 className="mt-4 font-display text-lg font-semibold">{item.step}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* PRIVACY SECTION */}
        <section
          id="privacy"
          className="border-t border-slate-200 dark:border-white/10 bg-white/70 dark:bg-[#080B24]/60 py-20"
        >
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="font-mono-tabular text-xs tracking-[0.18em] text-[#00E6A0]">
                PRIVACY BY ARCHITECTURE
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold [text-wrap:balance]">
                Zero Cloud Uploads. Zero Recordings. 100% Local Device Execution.
              </h2>
              <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
                Your webcam frames, hand landmarks, microphone waveform, and motion telemetry never leave your browser tab. When you toggle any sensor OFF, every media stream track and audio context is immediately terminated and released.
              </p>
            </div>

            <div className="lg:col-span-5 lab-panel rounded-2xl p-6 space-y-3 font-mono-tabular text-xs">
              <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-white/10">
                <span className="text-slate-500 dark:text-slate-400">CAMERA PROCESSING</span>
                <span className="text-[#00E6A0] font-semibold">LOCAL DEVICE</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-white/10">
                <span className="text-slate-500 dark:text-slate-400">MICROPHONE ANALYSIS</span>
                <span className="text-[#00E6A0] font-semibold">LOCAL DEVICE</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-white/10">
                <span className="text-slate-500 dark:text-slate-400">MOTION TELEMETRY</span>
                <span className="text-[#00E6A0] font-semibold">LOCAL DEVICE</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-white/10">
                <span className="text-slate-500 dark:text-slate-400">VIDEO / AUDIO RECORDING</span>
                <span className="text-[#00F5FF] font-semibold">DISABLED</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500 dark:text-slate-400">CLOUD SENSOR UPLOAD</span>
                <span className="text-[#00F5FF] font-semibold">DISABLED</span>
              </div>
            </div>
          </div>
        </section>

        {/* ABOUT & FOOTER */}
        <section id="about" className="mx-auto max-w-[1440px] px-4 sm:px-8 py-20">
          <div className="lab-panel rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#00F5FF]">
                <ShieldCheck className="h-4 w-4" />
                <span>ABOUT GESTUREVERSE</span>
              </div>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold">
                Built for Spatial Web Exploration
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300 leading-relaxed">
                GESTUREVERSE combines React, TypeScript, Three.js WebGL GLSL shaders, MediaPipe Tasks Vision, the Web Audio API, and DeviceOrientation sensors into a responsive spatial laboratory designed for laptops, desktops, tablets, and mobile browsers.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                <span>React 19</span>
                <span aria-hidden="true">·</span>
                <span>TypeScript</span>
                <span aria-hidden="true">·</span>
                <span>Three.js WebGL2 + GLSL</span>
                <span aria-hidden="true">·</span>
                <span>MediaPipe Hand Landmarker</span>
                <span aria-hidden="true">·</span>
                <span>Web Audio API</span>
                <span aria-hidden="true">·</span>
                <span>DeviceOrientation API</span>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => onEnterUniverse()}
                className="w-full rounded-xl bg-gradient-to-r from-[#1677FF] to-[#00F5FF] px-6 py-4 text-sm font-bold text-[#050510] hover:opacity-95 transition-opacity"
              >
                Launch Interactive Dashboard
              </button>
              <div className="flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Lock className="h-3.5 w-3.5" />
                <span>Sensors remain off until activated</span>
              </div>
            </div>
          </div>

          <footer className="mt-14 border-t border-slate-200 dark:border-white/10 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-display font-semibold tracking-wider text-slate-700 dark:text-slate-200">
              GESTUREVERSE
            </span>
            <span>Privacy-First Local Interactive 3D Laboratory</span>
          </footer>
        </section>
      </div>
    </div>
  );
}
