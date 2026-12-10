import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { classifyHandLandmarks } from '../core/gestureClassifier';
import type {
  DetectedHandInfo,
  HandTrackingState,
  NormalizedLandmark,
  SensorStatus,
} from '../core/types';

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const EMPTY_HAND_STATE: HandTrackingState = {
  detected: false,
  hands: [],
  primaryGesture: 'NEUTRAL',
  handedness: 'None',
  handX: 0,
  handY: 0,
  pinchStrength: 0,
  spread: 0.5,
  extendedFingerCount: 0,
  inferenceMs: 0,
};

export interface CameraDeviceOption {
  deviceId: string;
  label: string;
}

const HAND_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export function useWebcamHands() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number>(0);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastUiSyncRef = useRef<number>(0);

  // Mutable ref read directly by Three.js loop (zero 60Hz React re-renders)
  const handStateRef = useRef<HandTrackingState>({ ...EMPTY_HAND_STATE });

  const [cameraStatus, setCameraStatus] = useState<SensorStatus>('INACTIVE');
  const [modelStatus, setModelStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [devices, setDevices] = useState<CameraDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [mirrorFeed, setMirrorFeed] = useState<boolean>(true);
  const [handUiState, setHandUiState] = useState<HandTrackingState>({ ...EMPTY_HAND_STATE });

  const mirrorRef = useRef(mirrorFeed);
  mirrorRef.current = mirrorFeed;

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = list
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${idx + 1}`,
        }));
      setDevices(videoInputs);
      if (videoInputs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }
    } catch {
      // Ignore enumeration errors when permission hasn't been granted yet
    }
  }, [selectedDeviceId]);

  const ensureLandmarker = useCallback(async () => {
    if (landmarkerRef.current) {
      setModelStatus('ready');
      return landmarkerRef.current;
    }
    setModelStatus('loading');
    try {
      const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: HAND_LANDMARKER_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.5,
      });
      landmarkerRef.current = landmarker;
      setModelStatus('ready');
      return landmarker;
    } catch (err) {
      // Fallback to CPU delegate if WebGL delegate fails
      try {
        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: HAND_LANDMARKER_MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.5,
        });
        landmarkerRef.current = landmarker;
        setModelStatus('ready');
        return landmarker;
      } catch (innerErr) {
        setModelStatus('error');
        const reason =
          innerErr instanceof Error
            ? innerErr.message
            : err instanceof Error
            ? err.message
            : 'Unable to load MediaPipe Hand Landmarker model.';
        setErrorMsg(`Hand tracking model unavailable (${reason}). Live camera remains active.`);
        return null;
      }
    }
  }, []);

  const clearOverlay = useCallback(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const drawLandmarksOverlay = useCallback((hands: DetectedHandInfo[]) => {
    const canvas = overlayCanvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    if (hands.length === 0) return;

    const mirrored = mirrorRef.current;

    for (const hand of hands) {
      const pts = hand.landmarks;
      if (pts.length < 21) continue;

      const mapX = (nx: number) => (mirrored ? (1 - nx) * w : nx * w);
      const mapY = (ny: number) => ny * h;

      // Skeleton lines
      ctx.strokeStyle = hand.handedness === 'Left' ? '#9B5CFF' : '#00F5FF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (const [a, b] of HAND_CONNECTIONS) {
        const pa = pts[a];
        const pb = pts[b];
        ctx.moveTo(mapX(pa.x), mapY(pa.y));
        ctx.lineTo(mapX(pb.x), mapY(pb.y));
      }
      ctx.stroke();

      // Landmark joints
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
        ctx.beginPath();
        ctx.arc(mapX(p.x), mapY(p.y), isTip ? 4.5 : 2.8, 0, Math.PI * 2);
        ctx.fillStyle = isTip ? '#FF35C5' : '#00E6A0';
        ctx.fill();
      }
    }
  }, []);

  const stopTracks = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    lastVideoTimeRef.current = -1;
    handStateRef.current = { ...EMPTY_HAND_STATE };
    setHandUiState({ ...EMPTY_HAND_STATE });
    clearOverlay();
  }, [clearOverlay]);

  const runDetectionLoop = useCallback(() => {
    const step = () => {
      if (!streamRef.current) return;
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (
        video &&
        landmarker &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.currentTime !== lastVideoTimeRef.current
      ) {
        lastVideoTimeRef.current = video.currentTime;
        const t0 = performance.now();
        try {
          const result = landmarker.detectForVideo(video, t0);
          const inferenceMs = Math.round(performance.now() - t0);

          const detectedHands: DetectedHandInfo[] = [];
          const lmList = result.landmarks || [];
          const handednessList = result.handednesses || [];

          for (let i = 0; i < lmList.length; i++) {
            const rawLm = lmList[i] as NormalizedLandmark[];
            const cls = classifyHandLandmarks(rawLm, { mirrorX: mirrorRef.current });
            const rawCategory = handednessList[i]?.[0]?.categoryName;
            const rawLabel: 'Left' | 'Right' =
              rawCategory === 'Left' ? 'Left' : 'Right';
            // When camera feed is mirrored visually, swap handedness label so user's right hand reads Right
            const handedness: 'Left' | 'Right' = mirrorRef.current
              ? rawLabel === 'Left'
                ? 'Right'
                : 'Left'
              : rawLabel;

            detectedHands.push({
              handedness,
              gesture: cls.gesture,
              confidence: cls.confidence,
              centerX: cls.centerX,
              centerY: cls.centerY,
              depthZ: cls.depthZ,
              pinchStrength: cls.pinchStrength,
              spread: cls.spread,
              extendedFingerCount: cls.extendedFingerCount,
              landmarks: rawLm,
            });
          }

          drawLandmarksOverlay(detectedHands);

          const primary = detectedHands[0];
          const nextState: HandTrackingState = primary
            ? {
                detected: true,
                hands: detectedHands,
                primaryGesture: primary.gesture,
                handedness: primary.handedness,
                handX: primary.centerX,
                handY: primary.centerY,
                pinchStrength: primary.pinchStrength,
                spread: primary.spread,
                extendedFingerCount: primary.extendedFingerCount,
                inferenceMs,
              }
            : {
                ...EMPTY_HAND_STATE,
                inferenceMs,
              };

          handStateRef.current = nextState;

          const now = performance.now();
          if (now - lastUiSyncRef.current >= 90) {
            lastUiSyncRef.current = now;
            setHandUiState(nextState);
          }
        } catch {
          // Skip transient frame inference error cleanly
        }
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [drawLandmarksOverlay]);

  const activateCamera = useCallback(
    async (overrideDeviceId?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraStatus('UNAVAILABLE');
        setErrorMsg('Camera API (getUserMedia) is not supported in this browser or insecure context.');
        return;
      }

      stopTracks();
      setErrorMsg(null);
      setCameraStatus('REQUESTING');

      const targetDevice = overrideDeviceId ?? selectedDeviceId;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: targetDevice
            ? {
                deviceId: { exact: targetDevice },
                width: { ideal: 640 },
                height: { ideal: 480 },
              }
            : {
                facingMode: 'user',
                width: { ideal: 640 },
                height: { ideal: 480 },
              },
          audio: false,
        });

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setCameraStatus('ACTIVE');
        await refreshDevices();
        await ensureLandmarker();
        runDetectionLoop();
      } catch (err) {
        stopTracks();
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraStatus('DENIED');
          setErrorMsg(
            'Camera permission was denied. You can still control the 3D universe using mouse/touch fallback controls.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraStatus('UNAVAILABLE');
          setErrorMsg(
            'No physical webcam was detected on this device. Mouse and gesture fallback controls remain available.'
          );
        } else {
          setCameraStatus('ERROR');
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Unable to start webcam stream.'
          );
        }
      }
    },
    [ensureLandmarker, refreshDevices, runDetectionLoop, selectedDeviceId, stopTracks]
  );

  const deactivateCamera = useCallback(() => {
    stopTracks();
    setCameraStatus('INACTIVE');
    setErrorMsg(null);
  }, [stopTracks]);

  const switchDevice = useCallback(
    async (deviceId: string) => {
      setSelectedDeviceId(deviceId);
      if (cameraStatus === 'ACTIVE') {
        await activateCamera(deviceId);
      }
    },
    [activateCamera, cameraStatus]
  );

  useEffect(() => {
    return () => {
      stopTracks();
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, [stopTracks]);

  return {
    videoRef,
    overlayCanvasRef,
    handStateRef,
    handUiState,
    cameraStatus,
    modelStatus,
    errorMsg,
    devices,
    selectedDeviceId,
    mirrorFeed,
    setMirrorFeed,
    activateCamera,
    deactivateCamera,
    switchDevice,
  };
}
