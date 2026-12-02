import { useEffect, useRef, useState } from 'react';
import { createShare } from '../../api/shares';
import { encodeDesign } from '../../engine/share';
import { href } from '../../router';
import type { SavedDiagram } from '../../store';
import { useT, type MessageKey } from '../../i18n';

/** This page's address without the route, on whatever site Spark is hosted. */
const siteUrl = () => `${window.location.origin}${window.location.pathname}`;

// Short ids already made this visit, by share code, so opening Share again for the same design reuses its link.
const shortIds = new Map<string, Promise<string>>();
function shortIdFor(code: string): Promise<string> {
  let id = shortIds.get(code);
  if (!id) {
    id = createShare(code);
    shortIds.set(code, id);
    // A failed try is forgotten, so the next Share tries again.
    id.catch(() => shortIds.delete(code));
  }
  return id;
}

export function useEscape(onClose: () => void) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
}

/**
 * "Send this to your team". Shows a short link from Spark's API when it answers, and the long link (which carries the
 * whole design) while waiting or when the API can't be reached.
 */
export function ShareDialog({ design, onClose }: { design: SavedDiagram; onClose: () => void }) {
  const t = useT();
  const [code] = useState(() => encodeDesign(design));
  const [shortId, setShortId] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  useEscape(onClose);
  useEffect(() => {
    let live = true;
    shortIdFor(code).then(
      (id) => {
        if (!live) return;
        setShortId(id);
        setStatus('');
      },
      () => undefined, // The long link keeps working.
    );
    return () => {
      live = false;
    };
  }, [code]);
  // The long link carries the whole design, so it works with no server at all.
  const link = `${siteUrl()}${shortId ? href.share(shortId) : `${href.playground}?d=${code}`}`;

  const copy = () =>
    navigator.clipboard
      .writeText(link)
      .then(() => setStatus(t('share.copied')))
      .catch(() => {
        box.current?.select();
        setStatus(t('share.copyByHand'));
      });

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal share-dialog" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <div className="modal-scroll">
          <p className="eyebrow">{t('share.eyebrow')}</p>
          <h2 id="share-title">{t('share.title')}</h2>
          <p className="muted">{t('share.body')}</p>
          <textarea
            id="share-link"
            ref={box}
            className="share-link"
            readOnly
            rows={3}
            value={link}
            aria-label={t('share.link')}
            onFocus={(e) => e.currentTarget.select()}
          />
          <p className="share-warn">{t('share.warn')}</p>
        </div>
        <div className="share-actions">
          <p className="muted small" aria-live="polite">
            {status}
          </p>
          <button className="btn btn-ghost" onClick={onClose}>
            {t('dialog.close')}
          </button>
          <button className="btn btn-primary" onClick={copy}>
            {t('share.copy')}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Where a teammate's link stands: `loading` while a short link is looked up, `ready` to open, `broken` when the
 * design in it can't be read, `missing` when Spark has no design for a short link, `offline` when Spark's API can't
 * be reached.
 */
export type SharedState = 'loading' | 'ready' | 'broken' | 'missing' | 'offline';

const SHARED_PROBLEM: Record<'broken' | 'missing' | 'offline', { title: MessageKey; text: MessageKey }> = {
  broken: { title: 'shared.broken', text: 'shared.broken.body' },
  missing: { title: 'shared.broken', text: 'shared.missing.body' },
  offline: { title: 'shared.offline', text: 'shared.offline.body' },
};

/** Asks before a teammate's link replaces the map that's already here. */
export function OpenShared({ state, onOpen, onClose }: { state: SharedState; onOpen: () => void; onClose: () => void }) {
  useEscape(onClose);
  const t = useT();
  const problem = state === 'broken' || state === 'missing' || state === 'offline' ? SHARED_PROBLEM[state] : null;
  return (
    <div className="modal-backdrop">
      <div className="modal share-dialog" role="dialog" aria-modal="true" aria-labelledby="open-title">
        <div className="modal-scroll">
          <p className="eyebrow">{t('shared.eyebrow')}</p>
          {state === 'loading' ? (
            <>
              <h2 id="open-title">{t('shared.loading')}</h2>
              <p className="muted" aria-live="polite">
                {t('shared.moment')}
              </p>
              <div className="modal-actions">
                <button className="btn btn-ghost" onClick={onClose}>
                  {t('shared.keep')}
                </button>
              </div>
            </>
          ) : !problem ? (
            <>
              <h2 id="open-title">{t('shared.open')}</h2>
              <p className="muted">{t('shared.open.body')}</p>
              <div className="modal-actions">
                <button className="btn btn-ghost" onClick={onClose}>
                  {t('shared.keep')}
                </button>
                <button className="btn btn-primary" onClick={onOpen} autoFocus>
                  {t('shared.openTheirs')}
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 id="open-title">{t(problem.title)}</h2>
              <p className="muted">{t(problem.text)}</p>
              <div className="modal-actions">
                <button className="btn btn-primary" onClick={onClose} autoFocus>
                  {t('shared.ok')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
