import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useT } from '../i18n';

const MIN = 220;
const MAX = 520;
const STEP = 24;

interface Saved {
  width: number;
  open: boolean;
}

function load(key: string, width: number): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null') as Partial<Saved> | null;
    return {
      width: typeof raw?.width === 'number' ? clamp(raw.width) : width,
      open: raw?.open !== false,
    };
  } catch {
    return { width, open: true };
  }
}

/** The panel's width on screen, which the CSS caps below the saved one on a narrow window. Resizing starts from it. */
function shownWidth(handle: HTMLElement) {
  return handle.parentElement?.getBoundingClientRect().width ?? MIN;
}

/** A window with a strip down its left side: the usual "show or hide the sidebar" picture. */
function SidebarIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="2.5" y="3.5" width="15" height="13" rx="3" />
      <path d="M7.5 3.5v13" />
    </svg>
  );
}

function clamp(w: number) {
  return Math.round(Math.min(MAX, Math.max(MIN, w)));
}

/**
 * A panel down the left of the map that the student can drag wider or narrower, or fold away to give the map the whole
 * screen. Its width and whether it's open are remembered (per panel) on this device.
 */
export function SidePanel({
  id,
  label,
  width,
  className,
  children,
}: {
  /** Names the saved width, so each screen's panel keeps its own. */
  id: string;
  /** What the panel holds, for the show/hide button ("Mission", "Pieces"). */
  label: string;
  /** Starting width in pixels. */
  width: number;
  className: string;
  children: ReactNode;
}) {
  const t = useT();
  const key = `spark-panel-${id}`;
  const [saved, setSaved] = useState(() => load(key, width));
  const [dragging, setDragging] = useState(false);
  const panelId = useId();
  const start = useRef<{ x: number; width: number } | null>(null);

  // Saved once a drag ends, not on every step of it.
  useEffect(() => {
    if (dragging) return;
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
      // Storage can be blocked; the panel still works, it just isn't remembered.
    }
  }, [key, saved, dragging]);

  const resize = (w: number) => setSaved((s) => ({ ...s, width: clamp(w) }));
  const toggle = () => setSaved((s) => ({ ...s, open: !s.open }));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, width: shownWidth(e.currentTarget) };
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current) resize(start.current.width + e.clientX - start.current.x);
  };
  const onPointerUp = () => {
    start.current = null;
    setDragging(false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const shown = shownWidth(e.currentTarget);
    const next =
      e.key === 'ArrowLeft' ? shown - STEP
      : e.key === 'ArrowRight' ? shown + STEP
      : e.key === 'Home' ? MIN
      : e.key === 'End' ? MAX
      : null;
    if (next === null) return;
    e.preventDefault();
    resize(next);
  };

  const style = { '--panel-w': `${saved.width}px` } as CSSProperties;
  return (
    <div className={`side-panel ${saved.open ? '' : 'is-closed'} ${dragging ? 'is-resizing' : ''}`} style={style}>
      {/* The show/hide button heads the panel, where it stays put whether the panel is open or folded to a rail. */}
      <div className="panel-head">
        <button
          type="button"
          className="panel-toggle"
          aria-controls={panelId}
          aria-expanded={saved.open}
          aria-label={t(saved.open ? 'panel.hide' : 'panel.show', { name: label })}
          title={t(saved.open ? 'panel.hide' : 'panel.show', { name: label })}
          onClick={toggle}
        >
          <SidebarIcon />
          {!saved.open && (
            <span className="panel-toggle-label" aria-hidden="true">
              {label}
            </span>
          )}
        </button>
        {saved.open && (
          <span className="panel-title" aria-hidden="true">
            {label}
          </span>
        )}
      </div>
      <aside id={panelId} className={className} aria-label={label}>
        {children}
      </aside>
      {saved.open && (
        <div
          className="panel-resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label={t('panel.resize', { name: label })}
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          aria-valuenow={Math.round(Math.max(MIN, Math.min(saved.width, window.innerWidth * 0.4)))}
          tabIndex={0}
          title={t('panel.resizeTip')}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => resize(width)}
          onKeyDown={onKeyDown}
        />
      )}
    </div>
  );
}
