import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  getEnvironmentById,
  QUALITY_PROFILES,
} from '../core/environmentConfig';
import { dampValue } from '../core/gestureClassifier';
import type {
  AudioMetrics,
  EnvironmentId,
  FallbackControlState,
  GestureType,
  HandTrackingState,
  MotionNormalized,
  ParticleSettings,
  QualityMode,
  RpsChoice,
  ThemeMode,
} from '../core/types';
import { RPS_DEFINITIONS } from '../core/rpsGame';
import {
  buildEnvironmentScene,
  buildRpsScene,
  disposeObjectTree,
} from './environmentBuilders';
import {
  PARTICLE_FRAGMENT_SHADER,
  PARTICLE_VERTEX_SHADER,
} from './particleShaders';
import { afterDraw, detectSoftwareGl } from './webglSupport';

export interface SceneLiveInputs {
  hand: HandTrackingState;
  audio: AudioMetrics;
  motion: MotionNormalized;
  fallback: FallbackControlState;
  cameraActive: boolean;
  micActive: boolean;
  motionActive: boolean;
  particleSettings: ParticleSettings;
  quality: QualityMode;
  environment: EnvironmentId;
  theme: ThemeMode;
  paused: boolean;
  isGameView?: boolean;
  rpsChoice?: RpsChoice | null;
}

export interface UniverseControllerCallbacks {
  onFpsUpdate: (fps: number, particleCount: number) => void;
  onContextLost: (lost: boolean) => void;
  onReady: () => void;
}

export class UniverseSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmremGenerator: THREE.PMREMGenerator;
  private envTexture: THREE.Texture;

  private isSoftwareGl: boolean;
  private frameId = 0;
  private timerIds: number[] = [];
  private disposed = false;
  private pausedByVisibility = false;

  private particlePoints: THREE.Points | null = null;
  private particleMaterial: THREE.ShaderMaterial | null = null;
  private propGroup: THREE.Group | null = null;

  private currentEnv: EnvironmentId = 'galaxy';
  private currentParticleCount = 0;
  private currentQuality: QualityMode = 'balanced';
  private currentDensityMult = 1;
  private currentIsGameView = false;
  private currentRpsChoice: RpsChoice = 'rock';

  // Smoothed continuous control channels
  private smoothHandX = 0;
  private smoothHandY = 0;
  private smoothExpansion = 0;
  private smoothCompression = 0;
  private smoothPinch = 0;
  private smoothPeace = 0;
  private smoothPointing = 0;
  private smoothAudioAmp = 0;
  private smoothAudioBass = 0;
  private smoothAudioTreble = 0;
  private smoothAudioPulse = 0;
  private smoothMotionX = 0;
  private smoothMotionY = 0;
  private smoothMotionImpulse = 0;

  // Camera transition target
  private cameraTransitionActive = false;
  private desiredCamPos = new THREE.Vector3(0, 7.5, 16.5);
  private desiredTarget = new THREE.Vector3(0, 0, 0);

  private lastTickTime = performance.now();
  private elapsedTime = 0;
  private fpsFrames = 0;
  private fpsLastTime = performance.now();

  private inputsRef: { current: SceneLiveInputs };
  private callbacks: UniverseControllerCallbacks;

  private onResizeBound: () => void;
  private onVisibilityBound: () => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(
    container: HTMLElement,
    inputsRef: { current: SceneLiveInputs },
    callbacks: UniverseControllerCallbacks
  ) {
    this.container = container;
    this.inputsRef = inputsRef;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.updatePixelRatio(inputsRef.current.quality);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'universe-webgl-canvas');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.applyThemeBackground(inputsRef.current.theme, inputsRef.current.environment);

    // Studio environment reflection via RoomEnvironment (mandatory Three.js PBR practice)
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;

    // Warm/cool balanced 3-point lighting for procedural centerpiece meshes
    const hemi = new THREE.HemisphereLight(0x63d8ff, 0x170b35, 0.85);
    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.45);
    keyLight.position.set(8, 12, 10);
    const rimLight = new THREE.DirectionalLight(0x9b5cff, 1.1);
    rimLight.position.set(-10, -4, -10);
    this.scene.add(hemi, keyLight, rimLight);

    const initEnv = getEnvironmentById(inputsRef.current.environment);
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 140);
    this.camera.position.set(...initEnv.cameraPosition);
    this.desiredCamPos.set(...initEnv.cameraPosition);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 38;
    this.controls.addEventListener('start', () => {
      // Never fight manual user camera drag
      this.cameraTransitionActive = false;
    });

    this.particleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uEnvMode: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uPointSize: { value: 1.0 },
        uColorIntensity: { value: 1.1 },
        uExpansion: { value: 0 },
        uCompression: { value: 0 },
        uPinch: { value: 0 },
        uPeace: { value: 0 },
        uPointing: { value: 0 },
        uHandOffset: { value: new THREE.Vector3() },
        uAudioAmp: { value: 0 },
        uAudioBass: { value: 0 },
        uAudioTreble: { value: 0 },
        uAudioPulse: { value: 0 },
        uMotionImpulse: { value: 0 },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.rebuildEnvironment(
      inputsRef.current.environment,
      inputsRef.current.quality,
      inputsRef.current.particleSettings.densityMultiplier,
      false
    );

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.onResizeBound = this.handleResize.bind(this);
    this.onVisibilityBound = this.handleVisibility.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    this.onContextRestoredBound = () => {
      this.callbacks.onContextLost(false);
    };

    window.addEventListener('resize', this.onResizeBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.callbacks.onReady();
    this.scheduleNextTick();
  }

  private updatePixelRatio(quality: QualityMode): void {
    const cap = QUALITY_PROFILES[quality].pixelRatioCap;
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, cap);
    this.renderer.setPixelRatio(pr);
    if (this.particleMaterial) {
      this.particleMaterial.uniforms.uPixelRatio.value = pr;
    }
  }

  public applyThemeBackground(theme: ThemeMode, envId: EnvironmentId): void {
    const envDef = getEnvironmentById(envId);
    const bgHex = theme === 'dark' ? 0x050510 : 0x0d1326;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, envDef.fogDensity);
  }

  public syncEnvironmentOrQuality(
    envId: EnvironmentId,
    quality: QualityMode,
    densityMult: number,
    theme: ThemeMode,
    isGameView = false,
    rpsChoice: RpsChoice | null = null
  ): void {
    this.applyThemeBackground(theme, envId);
    const effectiveRps: RpsChoice = rpsChoice ?? 'rock';
    const targetCount = Math.round(
      QUALITY_PROFILES[quality].baseParticleCount * densityMult
    );
    const envChanged = isGameView
      ? !this.currentIsGameView || effectiveRps !== this.currentRpsChoice
      : this.currentIsGameView || envId !== this.currentEnv;
    const countChanged = Math.abs(targetCount - this.currentParticleCount) > 150;
    const qualityChanged = quality !== this.currentQuality;

    if (qualityChanged) {
      this.currentQuality = quality;
      this.updatePixelRatio(quality);
    }

    if (envChanged || countChanged) {
      this.rebuildEnvironment(
        envId,
        quality,
        densityMult,
        envChanged,
        isGameView,
        effectiveRps
      );
    }
  }

  public resetCameraAndState(): void {
    if (this.currentIsGameView) {
      const rpsDef = RPS_DEFINITIONS[this.currentRpsChoice];
      this.desiredCamPos.set(...rpsDef.cameraPosition);
    } else {
      const envDef = getEnvironmentById(this.currentEnv);
      this.desiredCamPos.set(...envDef.cameraPosition);
    }
    this.desiredTarget.set(0, 0, 0);
    this.cameraTransitionActive = true;
    this.smoothHandX = 0;
    this.smoothHandY = 0;
    this.smoothExpansion = 0;
    this.smoothCompression = 0;
    this.smoothPinch = 0;
    this.smoothPeace = 0;
    this.smoothPointing = 0;
  }

  private rebuildEnvironment(
    envId: EnvironmentId,
    quality: QualityMode,
    densityMult: number,
    animateCamera: boolean,
    isGameView = false,
    rpsChoice: RpsChoice = 'rock'
  ): void {
    if (this.particlePoints) {
      this.scene.remove(this.particlePoints);
      this.particlePoints.geometry.dispose();
      this.particlePoints = null;
    }
    if (this.propGroup) {
      this.scene.remove(this.propGroup);
      disposeObjectTree(this.propGroup);
      this.propGroup = null;
    }

    const profile = QUALITY_PROFILES[quality];
    const count = Math.max(1200, Math.round(profile.baseParticleCount * densityMult));
    const built = isGameView
      ? buildRpsScene(rpsChoice, count)
      : buildEnvironmentScene(envId, count);

    this.particlePoints = new THREE.Points(built.particleGeometry, this.particleMaterial!);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    this.propGroup = built.propGroup;
    this.scene.add(this.propGroup);

    if (this.particleMaterial) {
      this.particleMaterial.uniforms.uEnvMode.value = built.modeIndex;
    }

    this.currentEnv = envId;
    this.currentQuality = quality;
    this.currentDensityMult = densityMult;
    this.currentParticleCount = count;
    this.currentIsGameView = isGameView;
    this.currentRpsChoice = rpsChoice;

    if (animateCamera) {
      if (isGameView) {
        const rpsDef = RPS_DEFINITIONS[rpsChoice];
        this.desiredCamPos.set(...rpsDef.cameraPosition);
      } else {
        const envDef = getEnvironmentById(envId);
        this.desiredCamPos.set(...envDef.cameraPosition);
      }
      this.desiredTarget.set(0, 0, 0);
      this.cameraTransitionActive = true;
    }

    this.callbacks.onFpsUpdate(60, count);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.updatePixelRatio(this.inputsRef.current.quality);
  }

  private handleVisibility(): void {
    this.pausedByVisibility = document.hidden;
    if (!document.hidden && !this.disposed) {
      this.lastTickTime = performance.now();
      this.scheduleNextTick();
    }
  }

  private scheduleNextTick(): void {
    if (this.disposed || this.pausedByVisibility) return;
    if (this.isSoftwareGl) {
      afterDraw(
        this.renderer,
        () => this.tick(),
        (id) => this.timerIds.push(id)
      );
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed || this.pausedByVisibility) return;

    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastTickTime) / 1000;
    this.lastTickTime = nowMs;
    const dt = Math.min(rawDt > 0 ? rawDt : 0.016, 0.1);
    const inputs = this.inputsRef.current;

    if (!inputs.paused) {
      this.elapsedTime += dt * inputs.particleSettings.motionSpeed;
    }

    // Determine effective gesture & pointer input (real hand tracking takes absolute priority;
    // fallback pointer/simulated gesture only engages when camera is not actively detecting a hand)
    const usingRealHand = inputs.cameraActive && inputs.hand.detected;
    const activeGesture: GestureType = usingRealHand
      ? inputs.hand.primaryGesture
      : inputs.fallback.simulatedGesture;

    const targetHandX = usingRealHand
      ? inputs.hand.handX
      : inputs.fallback.pointerActive
      ? inputs.fallback.pointerX
      : 0;
    const targetHandY = usingRealHand
      ? inputs.hand.handY
      : inputs.fallback.pointerActive
      ? inputs.fallback.pointerY
      : 0;

    this.smoothHandX = dampValue(this.smoothHandX, targetHandX, 7.5, dt);
    this.smoothHandY = dampValue(this.smoothHandY, targetHandY, 7.5, dt);

    const targetExp = activeGesture === 'OPEN_PALM' ? 1.0 : 0.0;
    const targetComp = activeGesture === 'CLOSED_FIST' ? 1.0 : 0.0;
    const targetPinch =
      activeGesture === 'PINCH'
        ? usingRealHand
          ? Math.max(0.65, inputs.hand.pinchStrength)
          : 0.9
        : 0.0;
    const targetPeace = activeGesture === 'PEACE_SIGN' ? 1.0 : 0.0;
    const targetPoint = activeGesture === 'POINTING' ? 1.0 : 0.0;

    this.smoothExpansion = dampValue(this.smoothExpansion, targetExp, 6.0, dt);
    this.smoothCompression = dampValue(this.smoothCompression, targetComp, 6.5, dt);
    this.smoothPinch = dampValue(this.smoothPinch, targetPinch, 7.0, dt);
    this.smoothPeace = dampValue(this.smoothPeace, targetPeace, 6.0, dt);
    this.smoothPointing = dampValue(this.smoothPointing, targetPoint, 6.5, dt);

    // Effective audio (real microphone OR explicitly labeled fallback sliders when mic inactive)
    const targetAmp = inputs.micActive
      ? inputs.audio.amplitude
      : inputs.fallback.manualSoundIntensity;
    const targetBass = inputs.micActive
      ? inputs.audio.bass
      : inputs.fallback.manualSoundBass;
    const targetTreble = inputs.micActive
      ? inputs.audio.treble
      : inputs.fallback.manualSoundTreble;
    const targetPulse = inputs.micActive
      ? inputs.audio.continuousPulse
      : inputs.fallback.manualSoundIntensity > 0.35
      ? inputs.fallback.manualSoundIntensity
      : 0;

    this.smoothAudioAmp = dampValue(this.smoothAudioAmp, targetAmp, 9.0, dt);
    this.smoothAudioBass = dampValue(this.smoothAudioBass, targetBass, 8.0, dt);
    this.smoothAudioTreble = dampValue(this.smoothAudioTreble, targetTreble, 10.0, dt);
    this.smoothAudioPulse = dampValue(this.smoothAudioPulse, targetPulse, 4.5, dt);

    // Effective motion (real device sensors OR explicitly labeled fallback tilt pad)
    const targetMotX = inputs.motionActive
      ? inputs.motion.rotateX
      : inputs.fallback.manualTiltX;
    const targetMotY = inputs.motionActive
      ? inputs.motion.rotateY
      : inputs.fallback.manualTiltY;
    const targetImpulse = inputs.motionActive ? inputs.motion.impulse : 0;

    this.smoothMotionX = dampValue(this.smoothMotionX, targetMotX, 6.0, dt);
    this.smoothMotionY = dampValue(this.smoothMotionY, targetMotY, 6.0, dt);
    this.smoothMotionImpulse = dampValue(this.smoothMotionImpulse, targetImpulse, 7.0, dt);

    const isStaticPaper = this.currentIsGameView && this.currentRpsChoice === 'paper';

    // Apply smooth universe rotation/tilt from motion sensors (or keep completely static for Paper)
    if (this.particlePoints) {
      if (isStaticPaper) {
        this.particlePoints.rotation.set(0, 0, 0);
      } else {
        this.particlePoints.rotation.y = this.smoothMotionY * 0.75 + this.smoothHandX * 0.16;
        this.particlePoints.rotation.x = this.smoothMotionX * 0.45 - this.smoothHandY * 0.12;
      }
    }

    if (this.propGroup) {
      if (isStaticPaper) {
        this.propGroup.rotation.set(0, 0, 0);
        this.propGroup.scale.setScalar(1.0);
      } else if (this.currentIsGameView && this.currentRpsChoice === 'scissors') {
        this.propGroup.rotation.y = Math.sin(this.elapsedTime * 0.7) * 0.14;
        this.propGroup.rotation.x = 0;
        this.propGroup.scale.setScalar(1.0);
      } else {
        this.propGroup.rotation.y =
          this.elapsedTime * 0.25 + this.smoothMotionY * 0.75 + this.smoothHandX * 0.16;
        this.propGroup.rotation.x = this.smoothMotionX * 0.45;
        const coreScale =
          1.0 + this.smoothExpansion * 0.25 - this.smoothCompression * 0.22 + this.smoothAudioBass * 0.18;
        this.propGroup.scale.setScalar(Math.max(0.45, coreScale));

        // Animate cosmic tunnel rings moving forward
        if (!this.currentIsGameView && this.currentEnv === 'cosmic_tunnel') {
          const flowSpeed = 5.2 + this.smoothAudioAmp * 6.5 + this.smoothExpansion * 4.0;
          for (const child of this.propGroup.children) {
            if (child.userData.tunnelRing) {
              const baseZ = child.userData.baseZ as number;
              child.position.z = ((baseZ + this.elapsedTime * flowSpeed + 14) % 27) - 14;
              child.rotation.z = this.elapsedTime * 0.5;
            }
          }
        }
      }
    }

    // Smooth camera preset transition when switching environments or resetting
    if (this.cameraTransitionActive) {
      const alpha = 1 - Math.exp(-5.0 * dt);
      this.camera.position.lerp(this.desiredCamPos, alpha);
      this.controls.target.lerp(this.desiredTarget, alpha);
      if (this.camera.position.distanceTo(this.desiredCamPos) < 0.05) {
        this.cameraTransitionActive = false;
      }
    }

    // Update GPU shader uniforms
    if (this.particleMaterial) {
      const u = this.particleMaterial.uniforms;
      u.uTime.value = this.elapsedTime;
      u.uPointSize.value =
        inputs.particleSettings.particleSize *
        QUALITY_PROFILES[inputs.quality].pointSizeScale;
      u.uColorIntensity.value = inputs.particleSettings.colorIntensity;
      u.uExpansion.value = this.smoothExpansion;
      u.uCompression.value = this.smoothCompression;
      u.uPinch.value = this.smoothPinch;
      u.uPeace.value = this.smoothPeace;
      u.uPointing.value = this.smoothPointing;
      u.uHandOffset.value.set(this.smoothHandX, this.smoothHandY, 0);
      u.uAudioAmp.value = this.smoothAudioAmp;
      u.uAudioBass.value = this.smoothAudioBass;
      u.uAudioTreble.value = this.smoothAudioTreble;
      u.uAudioPulse.value = this.smoothAudioPulse;
      u.uMotionImpulse.value = this.smoothMotionImpulse;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // FPS measurement (throttled every 500ms)
    this.fpsFrames++;
    const now = performance.now();
    if (now - this.fpsLastTime >= 500) {
      const fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLastTime));
      this.fpsFrames = 0;
      this.fpsLastTime = now;
      this.callbacks.onFpsUpdate(fps, this.currentParticleCount);
    }

    this.scheduleNextTick();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    for (const id of this.timerIds) {
      clearTimeout(id);
    }
    this.timerIds = [];

    window.removeEventListener('resize', this.onResizeBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    if (this.particlePoints) {
      this.particlePoints.geometry.dispose();
    }
    if (this.particleMaterial) {
      this.particleMaterial.dispose();
    }
    if (this.propGroup) {
      disposeObjectTree(this.propGroup);
    }
    this.envTexture.dispose();
    this.pmremGenerator.dispose();
    this.controls.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
