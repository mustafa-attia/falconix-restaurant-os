export function FalconiXMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="12" fill="#0B1F3A" />
      <path d="M12 32 L24 10 L36 32 H30 L24 20 L18 32 Z" fill="#38BDF8" />
      <path d="M20 28 H28" stroke="#E2E8F0" strokeWidth="2" />
    </svg>
  );
}

export function Logo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <div className="flex items-center gap-3">
      <FalconiXMark className={className} />
      <div>
        <p className="font-bold leading-none text-navy-900">FalconiX</p>
        <p className="mt-1 text-[10px] uppercase tracking-widest text-slate-400">Restaurant OS</p>
      </div>
    </div>
  );
}
