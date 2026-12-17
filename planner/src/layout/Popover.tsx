import { useEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  /** The button that opens it; gets `open` to show its pressed state. */
  trigger: (open: boolean, toggle: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
  /** Where the panel opens relative to the trigger. */
  placement?: 'below' | 'below-end' | 'right-up';
  className?: string;
}

/** A panel anchored to a button; closes on Escape or a click outside. */
export function Popover({ trigger, children, placement = 'below', className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className="popover-anchor" ref={ref}>
      {trigger(open, () => setOpen((o) => !o))}
      {open && <div className={`popover popover-${placement} ${className}`} role="dialog">{children(close)}</div>}
    </div>
  );
}
