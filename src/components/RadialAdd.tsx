import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { hapticLight, hapticMedium, hapticSelection } from '../lib/haptics';

export type RadialItem = {
  id: string;
  label: string;
  icon: ReactNode;
  onPick: () => void;
};

type Props = {
  items: RadialItem[];
  label?: string;
};

const RADIUS = 92;
const BUTTON = 44;
/** Degrees, screen coordinates: 180 is left, 90 is straight down. */
const ANGLES = [180, 135, 90, 45];
const HOLD_MS = 320;
const HIT = 36;
const BACK_TO_PLUS = 22;

function spot(index: number) {
  const angle = (ANGLES[index] * Math.PI) / 180;
  return { x: Math.round(Math.cos(angle) * RADIUS), y: Math.round(Math.sin(angle) * RADIUS) };
}

/**
 * The + that fans out into icon buttons. Tap to open and tap an icon, or press and hold,
 * slide onto an icon (it ripples and ticks) and let go to pick it. Sliding back onto the +
 * folds the menu away.
 */
export function RadialAdd({ items, label = 'add' }: Props) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [settled, setSettled] = useState(false);
  const holdTimer = useRef<number | null>(null);
  const settleTimer = useRef<number | null>(null);
  const held = useRef(false);
  const leftPlus = useRef(false);
  const rect = useRef<DOMRect | null>(null);
  const openRef = useRef(false);
  const hoverRef = useRef<number | null>(null);

  function setMenu(next: boolean) {
    openRef.current = next;
    hoverRef.current = null;
    setOpen(next);
    setHover(null);
    setSettled(false);
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
    if (next) {
      void hapticMedium();
      settleTimer.current = window.setTimeout(() => setSettled(true), 260);
    } else {
      void hapticLight();
    }
  }

  function pick(index: number) {
    const item = items[index];
    if (!item) return;
    void hapticMedium();
    openRef.current = false;
    hoverRef.current = null;
    setOpen(false);
    setHover(null);
    setSettled(false);
    item.onPick();
  }

  function clearHold() {
    if (holdTimer.current) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenu(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // setMenu only touches refs and setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(
    () => () => {
      clearHold();
      if (settleTimer.current) window.clearTimeout(settleTimer.current);
    },
    [],
  );

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    held.current = false;
    leftPlus.current = false;
    rect.current = event.currentTarget.getBoundingClientRect();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Older browsers keep working without capture; the slide just ends at the edge.
    }
    clearHold();
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      if (!openRef.current) setMenu(true);
    }, HOLD_MS);
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (!held.current || !openRef.current || !rect.current) return;
    const box = rect.current;
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    const fromPlus = Math.hypot(x, y);
    if (fromPlus > BUTTON) leftPlus.current = true;
    if (leftPlus.current && fromPlus < BACK_TO_PLUS) {
      leftPlus.current = false;
      setMenu(false);
      return;
    }
    let hit: number | null = null;
    items.forEach((_, index) => {
      const target = spot(index);
      if (hit === null && Math.hypot(x - target.x, y - target.y) < HIT) hit = index;
    });
    if (hit !== hoverRef.current) {
      hoverRef.current = hit;
      setHover(hit);
      if (hit !== null) void hapticSelection();
    }
  }

  function onPointerUp() {
    clearHold();
    if (held.current && openRef.current && hoverRef.current !== null) {
      pick(hoverRef.current);
      return;
    }
    if (held.current) {
      hoverRef.current = null;
      setHover(null);
    }
  }

  function onClick() {
    if (held.current) {
      held.current = false;
      return;
    }
    setMenu(!openRef.current);
  }

  return (
    <div className={open ? 'radial open' : 'radial'}>
      {open
        ? createPortal(<div className="radial-scrim" aria-hidden="true" onClick={() => setMenu(false)} />, document.body)
        : null}
      {items.map((item, index) => {
        const target = spot(index);
        const hovered = open && hover === index;
        const delay = open ? (settled ? 0 : index * 40) : (items.length - 1 - index) * 30;
        return (
          <button
            key={item.id}
            type="button"
            className={hovered ? 'radial-item hover' : 'radial-item'}
            aria-label={item.label}
            tabIndex={open ? 0 : -1}
            aria-hidden={open ? undefined : true}
            style={{
              transform: open
                ? `translate(${target.x}px, ${target.y}px) scale(${hovered ? 1.18 : 1})`
                : 'translate(0px, 0px) scale(0.4)',
              opacity: open ? 1 : 0,
              pointerEvents: open ? 'auto' : 'none',
              transitionDelay: `${delay}ms`,
            }}
            onClick={() => pick(index)}
          >
            {hovered ? (
              <>
                <span className="radial-splash" aria-hidden="true">
                  <span />
                </span>
                <span className="radial-ring" aria-hidden="true" />
                <span className="radial-ring late" aria-hidden="true" />
              </>
            ) : null}
            {item.icon}
          </button>
        );
      })}
      <button
        type="button"
        className="radial-plus"
        aria-label={label}
        aria-expanded={open}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          clearHold();
          hoverRef.current = null;
          setHover(null);
        }}
        onContextMenu={(event) => event.preventDefault()}
        onClick={onClick}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5.5v13M5.5 12h13" />
        </svg>
      </button>
    </div>
  );
}

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const radialIcons = {
  habit: (
    <Glyph>
      <rect x="4.5" y="4.5" width="15" height="15" rx="4" />
      <path d="m8.6 12.2 2.3 2.3 4.5-4.9" />
    </Glyph>
  ),
  vice: (
    <Glyph>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M8.5 12h7" />
    </Glyph>
  ),
  board: (
    <Glyph>
      <rect x="4.5" y="4.5" width="6.3" height="6.3" rx="1.8" />
      <rect x="13.2" y="4.5" width="6.3" height="6.3" rx="1.8" />
      <rect x="4.5" y="13.2" width="6.3" height="6.3" rx="1.8" />
      <rect x="13.2" y="13.2" width="6.3" height="6.3" rx="1.8" />
    </Glyph>
  ),
};
