/** A P routed between two pads on a chip package. */
export function Brand() {
  return (
    <span className="ph-brand">
      <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M10 5h20l5 5v20l-5 5H10l-5-5V10Z" fill="currentColor" />
        <path d="M12 2v5m8-5v5m8-5v5M12 33v5m8-5v5m8-5v5M2 12h5m-5 8h5m-5 8h5m26-16h5m-5 8h5m-5 8h5"
          stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M14 28V12h8a5.5 5.5 0 0 1 0 11h-1" stroke="var(--brand-trace)" strokeWidth="3.4" />
        <circle cx="21" cy="23" r="2.7" fill="var(--brand-trace)" />
        <circle cx="14" cy="28" r="2.7" fill="var(--brand-trace)" />
      </svg>
      <span className="ph-wordmark">PinHub</span>
    </span>
  );
}
