# GESTUREVERSE

**Your World. Your Movements. Your Control.**

GESTUREVERSE is an interactive, privacy-first 3D holographic laboratory built with React, TypeScript, Three.js WebGL2/GLSL shaders, MediaPipe Tasks Vision, the Web Audio API, and DeviceOrientation/DeviceMotion sensors.

---

## Key Features

- **5 Interactive 3D Particle Environments**:
  1. **Galaxy Mode** — Four-arm logarithmic spiral galaxy with Keplerian orbital spin.
  2. **Black Hole Mode** — Gravitational accretion disk, obsidian event horizon, photon ring, and polar relativistic jets.
  3. **Particle Explosion Mode** — Volumetric multi-shell burst sculpted by open palm, closed fist, pinch, and pointing gestures.
  4. **Cosmic Tunnel Mode** — High-velocity hyperspace warp tunnel with streaming starlight and luminous guide rings.
  5. **Neon Wave Mode** — Harmonic 3D acoustic ocean reacting dynamically to audio bass, mids, and treble.
- **Real-Time Webcam Hand Tracking (Local)**:
  - Uses `navigator.mediaDevices.getUserMedia()` and `@mediapipe/tasks-vision` (`HandLandmarker`).
  - Recognizes **Left / Right hand**, **Open Palm** (expand), **Closed Fist** (energy sphere compression), **Pointing** (directional stream), **Peace Sign** (dual-helix animation), **Pinch** (gravitational attraction), and spatial X/Y movement.
  - Renders 21-point skeletal landmarks directly on a canvas overlay over the live webcam feed.
- **Real-Time Microphone Audio Reactivity (Local)**:
  - Uses the **Web Audio API** (`AudioContext` + `AnalyserNode`) to measure amplitude, bass, mid, treble, and dominant frequency (`Hz`).
  - Displays live waveform, frequency spectrum bars, and sound intensity meter (`Silence`, `Normal`, `Loud`).
- **Mobile Motion Sensor Support**:
  - Uses `DeviceOrientationEvent` and `DeviceMotionEvent` (with iOS permission request handling and baseline zero calibration) to tilt and spin the 3D universe.
- **Explicit Fallback Controls & Accessibility**:
  - Mouse drag/pointer parallax, keyboard shortcuts (`1–5`, `R`, `F`, `T`, `Space`), and clearly labeled **Fallback Simulation** sliders/buttons when camera, microphone, or gyroscope hardware is unavailable or denied.
- **Performance & Quality Scaling**:
  - Custom GPU GLSL particle shaders, exponential gesture damping, visibility-change pause, automatic WebGL resource disposal on environment switches, software-WebGL pacing, and `Performance` / `Balanced` / `High Quality` presets.

---

## Privacy Guarantee

All sensor processing executes **100% locally inside your browser tab**:
- Webcam video frames and MediaPipe landmarks are **never uploaded, recorded, or stored**.
- Microphone audio is analyzed in memory in real time and is **never recorded or transmitted**.
- Sensors are **never requested automatically on page load**—each sensor stays inactive until explicitly toggled ON by the user.
- Toggling any sensor OFF or returning to the landing page immediately stops every active media track (`MediaStreamTrack.stop()`) and closes audio/vision loops.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **3D & Shaders**: Three.js, WebGL2, custom GLSL vertex/fragment shaders, `OrbitControls`, `RoomEnvironment` PMREM
- **Computer Vision**: `@mediapipe/tasks-vision` (`HandLandmarker` with local WASM runtime in `public/mediapipe/wasm`)
- **Audio & Motion**: Web Audio API (`AudioContext`, `AnalyserNode`), `DeviceOrientationEvent`, `DeviceMotionEvent`

---

## Local Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Run pure logic unit tests
npx --yes tsx --test src/core/gestureClassifier.test.ts src/core/audioMath.test.ts src/core/motionMath.test.ts

# 3. Start development server on port 3000
npm run dev

# 4. Build for production
npm run build

# 5. Preview production bundle
npm run preview
```

---

## Project Structure

```text
src/
├── core/
│   ├── audioMath.ts              # Pure FFT frequency band & intensity math
│   ├── environmentConfig.ts      # 5 environment definitions & quality profiles
│   ├── gestureClassifier.ts      # 21-landmark gesture classification & damping
│   ├── motionMath.ts             # Gyro/accelerometer calibration & clamping
│   ├── types.ts                  # Shared TypeScript types
│   └── *.test.ts                 # Node built-in unit tests
├── engine/
│   ├── environmentBuilders.ts    # Procedural BufferGeometry & 3D centerpieces
│   ├── particleShaders.ts        # Custom GLSL vertex & fragment shaders
│   ├── UniverseSceneController.ts# Three.js lifecycle, damping & disposal
│   └── webglSupport.ts           # Software WebGL detection & afterDraw pacing
├── hooks/
│   ├── useMicrophoneAudio.ts     # Web Audio API live microphone analyzer
│   ├── useMotionSensors.ts       # DeviceOrientation / DeviceMotion integration
│   └── useWebcamHands.ts         # Webcam stream + MediaPipe HandLandmarker
└── components/
    ├── CustomCursor.tsx
    ├── DashboardView.tsx         # Interactive sensor panels & bottom dock
    ├── GestureTutorialModal.tsx  # Gestures, onboarding, keyboard shortcuts
    ├── LandingView.tsx           # Hero, Experiences, How It Works, Privacy, About
    ├── LoadingScreen.tsx
    └── UniverseViewport.tsx      # Stable WebGL mount wrapper
```
