interface LoadingScreenProps {
  visible: boolean;
}

export function LoadingScreen({ visible }: LoadingScreenProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading GESTUREVERSE 3D environment"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050510] text-slate-100 transition-opacity duration-500"
    >
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-[#00F5FF]/20 border-t-[#00F5FF] animate-spin" />
        <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-[#1677FF] via-[#9B5CFF] to-[#00F5FF]" />
      </div>
      <p className="mt-6 font-display text-2xl font-bold tracking-[0.18em] text-white">
        GESTUREVERSE
      </p>
      <p className="mt-2 text-xs font-mono-tabular tracking-widest text-slate-400">
        INITIALIZING WEBGL PARTICLE LABORATORY
      </p>
    </div>
  );
}
