import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getFlagUrl } from '../data/countries';

interface FlagProps {
  countryCode: string;
  countryName: string;
  className?: string;
  showTooltip?: boolean;
}

interface TooltipCoords {
  left: number;
  top: number;
  placement: 'above' | 'below';
  portalTarget: Element;
}

export function Flag({
  countryCode,
  countryName,
  className = '',
  showTooltip = true,
}: FlagProps) {
  const [failed, setFailed] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipCoords | null>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);

  const openTooltip = () => {
    if (!showTooltip || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const placement: 'above' | 'below' = rect.top < 52 ? 'below' : 'above';
    const rawLeft = rect.left + rect.width / 2;
    const clampedLeft = Math.max(
      48,
      Math.min(window.innerWidth - 48, rawLeft)
    );
    const portalTarget = wrapRef.current.closest('dialog') ?? document.body;
    setTooltip({
      left: clampedLeft,
      top: placement === 'above' ? rect.top - 8 : rect.bottom + 8,
      placement,
      portalTarget,
    });
  };

  const closeTooltip = () => setTooltip(null);

  useEffect(() => {
    if (!tooltip) return;
    const handleDismiss = () => setTooltip(null);
    window.addEventListener('scroll', handleDismiss, true);
    window.addEventListener('resize', handleDismiss);
    return () => {
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
    };
  }, [tooltip]);

  const flagEl =
    failed || !countryCode || countryCode === 'un' ? (
      <span
        className={`inline-flex h-4 min-w-6 items-center justify-center rounded-xs border border-white/15 bg-white/10 px-1 font-mono text-[10px] font-semibold uppercase text-slate-300 ${className}`}
      >
        {countryCode.slice(0, 2).toUpperCase() || '??'}
      </span>
    ) : (
      <img
        src={getFlagUrl(countryCode)}
        alt={`${countryName} flag`}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-4 w-6 shrink-0 rounded-[3px] border border-white/15 object-cover shadow-xs ${className}`}
      />
    );

  if (!showTooltip) {
    return (
      <span className="inline-flex shrink-0 items-center" title={countryName}>
        {flagEl}
      </span>
    );
  }

  return (
    <>
      <span
        ref={wrapRef}
        tabIndex={0}
        onMouseEnter={openTooltip}
        onMouseLeave={closeTooltip}
        onFocus={openTooltip}
        onBlur={closeTooltip}
        aria-label={countryName}
        className="inline-flex shrink-0 cursor-default items-center rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        {flagEl}
      </span>

      {tooltip &&
        createPortal(
          <span
            role="tooltip"
            data-placement={tooltip.placement}
            style={{
              left: `${tooltip.left}px`,
              top: `${tooltip.top}px`,
            }}
            className="flag-portal-tooltip pointer-events-none fixed z-[9999] whitespace-nowrap rounded-lg border border-amber-300/35 bg-[#090e1c]/95 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-[0_12px_28px_-6px_rgba(0,0,0,0.92),0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-md"
          >
            {countryName}
          </span>,
          tooltip.portalTarget
        )}
    </>
  );
}
