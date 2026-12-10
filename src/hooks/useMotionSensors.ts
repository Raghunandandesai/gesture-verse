import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeMotionInput } from '../core/motionMath';
import type { MotionNormalized, MotionReading, SensorStatus } from '../core/types';

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const EMPTY_MOTION_NORM: MotionNormalized = {
  rotateX: 0,
  rotateY: 0,
  impulse: 0,
};

const EMPTY_READING: MotionReading = {
  alpha: 0,
  beta: 0,
  gamma: 0,
  accelMagnitude: 0,
};

export function useMotionSensors() {
  const [motionStatus, setMotionStatus] = useState<SensorStatus>('INACTIVE');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rawReading, setRawReading] = useState<MotionReading>({ ...EMPTY_READING });
  const [normalizedUi, setNormalizedUi] = useState<MotionNormalized>({ ...EMPTY_MOTION_NORM });

  const motionNormRef = useRef<MotionNormalized>({ ...EMPTY_MOTION_NORM });
  const baselineRef = useRef<{ alpha: number; beta: number; gamma: number } | null>(null);
  const latestRawRef = useRef<MotionReading>({ ...EMPTY_READING });
  const hasReceivedEventRef = useRef<boolean>(false);
  const lastUiSyncRef = useRef<number>(0);
  const detectTimeoutRef = useRef<number>(0);

  const onOrientation = useCallback((e: DeviceOrientationEvent) => {
    if (e.alpha === null && e.beta === null && e.gamma === null) return;
    hasReceivedEventRef.current = true;
    const alpha = e.alpha ?? 0;
    const beta = e.beta ?? 0;
    const gamma = e.gamma ?? 0;

    if (!baselineRef.current) {
      baselineRef.current = { alpha, beta, gamma };
    }

    latestRawRef.current = {
      ...latestRawRef.current,
      alpha,
      beta,
      gamma,
    };

    const norm = normalizeMotionInput(latestRawRef.current, baselineRef.current);
    motionNormRef.current = norm;

    const now = performance.now();
    if (now - lastUiSyncRef.current >= 90) {
      lastUiSyncRef.current = now;
      setRawReading({ ...latestRawRef.current });
      setNormalizedUi(norm);
    }
  }, []);

  const onDeviceMotion = useCallback((e: DeviceMotionEvent) => {
    const acc = e.acceleration;
    if (!acc) return;
    const mag = Math.sqrt(
      (acc.x ?? 0) ** 2 + (acc.y ?? 0) ** 2 + (acc.z ?? 0) ** 2
    );
    latestRawRef.current.accelMagnitude = mag;
    if (baselineRef.current) {
      motionNormRef.current = normalizeMotionInput(
        latestRawRef.current,
        baselineRef.current
      );
    }
  }, []);

  const detachListeners = useCallback(() => {
    window.clearTimeout(detectTimeoutRef.current);
    window.removeEventListener('deviceorientation', onOrientation);
    window.removeEventListener('devicemotion', onDeviceMotion);
    baselineRef.current = null;
    hasReceivedEventRef.current = false;
    motionNormRef.current = { ...EMPTY_MOTION_NORM };
    setNormalizedUi({ ...EMPTY_MOTION_NORM });
    setRawReading({ ...EMPTY_READING });
  }, [onDeviceMotion, onOrientation]);

  const activateMotion = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setMotionStatus('UNAVAILABLE');
      setErrorMsg(
        'DeviceOrientation / DeviceMotion sensors are not supported on this browser. Use the Fallback Tilt Pad below.'
      );
      return;
    }

    detachListeners();
    setErrorMsg(null);
    setMotionStatus('REQUESTING');

    try {
      const OrientationCtor =
        window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
      if (typeof OrientationCtor.requestPermission === 'function') {
        const perm = await OrientationCtor.requestPermission();
        if (perm !== 'granted') {
          setMotionStatus('DENIED');
          setErrorMsg('Motion sensor permission was denied. Fallback Tilt Controls are enabled.');
          return;
        }
      }

      window.addEventListener('deviceorientation', onOrientation);
      window.addEventListener('devicemotion', onDeviceMotion);
      setMotionStatus('ACTIVE');

      // Verify genuine hardware telemetry arrives (desktop browsers often define the class without hardware)
      detectTimeoutRef.current = window.setTimeout(() => {
        if (!hasReceivedEventRef.current) {
          detachListeners();
          setMotionStatus('UNAVAILABLE');
          setErrorMsg(
            'No gyroscope/accelerometer telemetry detected (typical on desktop computers). Use the Fallback Tilt Controls.'
          );
        }
      }, 1300);
    } catch (err) {
      detachListeners();
      setMotionStatus('ERROR');
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to activate motion sensors.'
      );
    }
  }, [detachListeners, onDeviceMotion, onOrientation]);

  const deactivateMotion = useCallback(() => {
    detachListeners();
    setMotionStatus('INACTIVE');
    setErrorMsg(null);
  }, [detachListeners]);

  const recalibrateMotion = useCallback(() => {
    baselineRef.current = {
      alpha: latestRawRef.current.alpha,
      beta: latestRawRef.current.beta,
      gamma: latestRawRef.current.gamma,
    };
    motionNormRef.current = { ...EMPTY_MOTION_NORM };
    setNormalizedUi({ ...EMPTY_MOTION_NORM });
  }, []);

  useEffect(() => {
    return () => {
      detachListeners();
    };
  }, [detachListeners]);

  return {
    motionStatus,
    errorMsg,
    rawReading,
    normalizedUi,
    motionNormRef,
    activateMotion,
    deactivateMotion,
    recalibrateMotion,
  };
}
