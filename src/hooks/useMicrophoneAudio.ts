import { useCallback, useEffect, useRef, useState } from 'react';
import { analyzeAudioBins } from '../core/audioMath';
import type { AudioMetrics, SensorStatus } from '../core/types';

const EMPTY_SPECTRUM = new Uint8Array(128);
const EMPTY_WAVEFORM = new Uint8Array(256).fill(128);

const EMPTY_AUDIO_METRICS: AudioMetrics = {
  amplitude: 0,
  bass: 0,
  mid: 0,
  treble: 0,
  dominantHz: 0,
  intensityLevel: 'silence',
  continuousPulse: 0,
  spectrum: EMPTY_SPECTRUM,
  waveform: EMPTY_WAVEFORM,
};

export function useMicrophoneAudio() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);
  const sustainedEnergyRef = useRef<number>(0);

  const freqBufferRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(128));
  const waveBufferRef = useRef<Uint8Array<ArrayBuffer>>(new Uint8Array(256));

  // Mutable ref read directly by Three.js loop
  const audioMetricsRef = useRef<AudioMetrics>({ ...EMPTY_AUDIO_METRICS });

  // Direct canvas refs for smooth 60fps waveform/spectrum drawing without React re-renders
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [micStatus, setMicStatus] = useState<SensorStatus>('INACTIVE');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [audioUiState, setAudioUiState] = useState<AudioMetrics>({ ...EMPTY_AUDIO_METRICS });

  const drawVisualizers = useCallback((freq: Uint8Array, wave: Uint8Array) => {
    const waveCanvas = waveformCanvasRef.current;
    if (waveCanvas) {
      const ctx = waveCanvas.getContext('2d');
      if (ctx) {
        const w = waveCanvas.width;
        const h = waveCanvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = '#00F5FF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const slice = w / wave.length;
        for (let i = 0; i < wave.length; i++) {
          const v = wave[i] / 128.0;
          const y = (v * h) / 2;
          if (i === 0) ctx.moveTo(0, y);
          else ctx.lineTo(i * slice, y);
        }
        ctx.stroke();
      }
    }

    const specCanvas = spectrumCanvasRef.current;
    if (specCanvas) {
      const ctx = specCanvas.getContext('2d');
      if (ctx) {
        const w = specCanvas.width;
        const h = specCanvas.height;
        ctx.clearRect(0, 0, w, h);
        const bars = 32;
        const barW = w / bars;
        for (let i = 0; i < bars; i++) {
          const val = freq[i * 2] / 255;
          const barH = Math.max(2, val * h);
          const hue = 185 + (i / bars) * 125;
          ctx.fillStyle = `hsl(${hue}, 95%, 60%)`;
          ctx.fillRect(i * barW + 1, h - barH, Math.max(2, barW - 2), barH);
        }
      }
    }
  }, []);

  const stopAudio = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;

    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect();
      analyserRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }

    sustainedEnergyRef.current = 0;
    audioMetricsRef.current = { ...EMPTY_AUDIO_METRICS };
    setAudioUiState({ ...EMPTY_AUDIO_METRICS });
    drawVisualizers(EMPTY_SPECTRUM, EMPTY_WAVEFORM);
  }, [drawVisualizers]);

  const runAnalysisLoop = useCallback(() => {
    const tick = () => {
      const analyser = analyserRef.current;
      const ctx = audioContextRef.current;
      if (!analyser || !ctx) return;

      analyser.getByteFrequencyData(freqBufferRef.current);
      analyser.getByteTimeDomainData(waveBufferRef.current);

      const pure = analyzeAudioBins(
        freqBufferRef.current,
        ctx.sampleRate,
        analyser.fftSize
      );

      // Continuous sound detector: rises during sustained voice/music, decays in silence
      if (pure.amplitude > 0.1) {
        sustainedEnergyRef.current = Math.min(
          1,
          sustainedEnergyRef.current + 0.035 * pure.amplitude
        );
      } else {
        sustainedEnergyRef.current = Math.max(0, sustainedEnergyRef.current - 0.025);
      }

      const nextMetrics: AudioMetrics = {
        ...pure,
        continuousPulse: sustainedEnergyRef.current,
        spectrum: freqBufferRef.current,
        waveform: waveBufferRef.current,
      };

      audioMetricsRef.current = nextMetrics;
      drawVisualizers(freqBufferRef.current, waveBufferRef.current);

      const now = performance.now();
      if (now - lastUiSyncRef.current >= 80) {
        lastUiSyncRef.current = now;
        setAudioUiState({ ...nextMetrics });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [drawVisualizers]);

  const activateMicrophone = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicStatus('UNAVAILABLE');
      setErrorMsg('Microphone API is unavailable in this browser or context.');
      return;
    }

    stopAudio();
    setErrorMsg(null);
    setMicStatus('REQUESTING');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      streamRef.current = stream;
      audioContextRef.current = audioCtx;
      sourceRef.current = source;
      analyserRef.current = analyser;
      freqBufferRef.current = new Uint8Array(analyser.frequencyBinCount);
      waveBufferRef.current = new Uint8Array(analyser.fftSize);

      setMicStatus('ACTIVE');
      runAnalysisLoop();
    } catch (err) {
      stopAudio();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicStatus('DENIED');
        setErrorMsg(
          'Microphone access denied. You can test audio-reactive visuals using the manual Fallback Sound Control.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setMicStatus('UNAVAILABLE');
        setErrorMsg(
          'No microphone hardware detected. Use the manual Fallback Sound Control below to test reactions.'
        );
      } else {
        setMicStatus('ERROR');
        setErrorMsg(err instanceof Error ? err.message : 'Unable to initialize microphone.');
      }
    }
  }, [runAnalysisLoop, stopAudio]);

  const deactivateMicrophone = useCallback(() => {
    stopAudio();
    setMicStatus('INACTIVE');
    setErrorMsg(null);
  }, [stopAudio]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  return {
    micStatus,
    errorMsg,
    audioMetricsRef,
    audioUiState,
    waveformCanvasRef,
    spectrumCanvasRef,
    activateMicrophone,
    deactivateMicrophone,
  };
}
