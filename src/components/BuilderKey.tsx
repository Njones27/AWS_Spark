import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { Route } from '../router';
import { useApp, type Profile } from '../store';
import {
  appSync,
  normalizeKey,
  type DesignChoice,
  type KeyActionResult,
  type RecoverResult,
  type SyncStatus,
} from '../sync';
import { useEscape } from './playground/ShareDialog';
import { Icon } from './Icon';
import { useT, type MessageKey } from '../i18n';

/** The small, calm save status. Sync problems only ever show up here. */
export const SYNC_TEXT: Record<SyncStatus, MessageKey> = {
  device: 'key.sync.device',
  synced: 'key.sync.synced',
  offline: 'key.sync.offline',
};

const RECOVER_TEXT: Record<RecoverResult, MessageKey> = {
  ok: 'key.recover.ok',
  bad_key: 'key.recover.badKey',
  not_found: 'key.recover.notFound',
  offline: 'key.recover.offline',
};

type KeyAction = 'newKey' | 'forget';

/** What the student sees after each key-safety action. */
export const KEY_ACTION_TEXT: Record<KeyAction, Record<KeyActionResult, MessageKey>> = {
  newKey: { ok: 'key.newKey.ok', offline: 'key.newKey.offline' },
  forget: { ok: 'key.forget.ok', offline: 'key.forget.offline' },
};

/** For someone whose key was seen by others, or who wants their saved progress gone from Spark. */
function KeySafety({ onDone }: { onDone: (action: KeyAction, result: KeyActionResult) => void }) {
  const t = useT();
  const [confirming, setConfirming] = useState<KeyAction | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (action: KeyAction) => {
    setBusy(true);
    const result = await (action === 'newKey' ? appSync.newKey() : appSync.forget());
    setBusy(false);
    setConfirming(null);
    onDone(action, result);
  };
  return (
    <section className="key-safety" aria-labelledby="key-safety-title">
      <h3 id="key-safety-title">{t('key.safety.title')}</h3>
      {confirming === null ? (
        <>
          <p className="muted small">{t('key.safety.body')}</p>
          <div className="key-choice-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming('newKey')}>
              {t('key.safety.newKey')}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming('forget')}>
              {t('key.safety.forget')}
            </button>
          </div>
        </>
      ) : (
        <div className="key-choice" role="group" aria-labelledby="key-confirm-title">
          <p id="key-confirm-title">
            <strong>{confirming === 'newKey' ? t('key.confirm.newKey') : t('key.confirm.forget')}</strong>
          </p>
          <p className="muted small">
            {confirming === 'newKey' ? t('key.confirm.newKey.body') : t('key.confirm.forget.body')}
          </p>
          <div className="key-choice-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirming(null)} disabled={busy} autoFocus>
              {confirming === 'newKey' ? t('key.confirm.keepKey') : t('key.confirm.keepIt')}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void run(confirming)} disabled={busy}>
              {busy ? t('key.working') : confirming === 'newKey' ? t('key.safety.newKey') : t('key.confirm.removeIt')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * The one-time "You earned a Builder Key!" notice is due once a key exists that the student hasn't seen. It waits
 * while a level is open, so it never covers a puzzle or the win card, and shows on the next screen instead.
 */
export function keyNoticeDue(profile: Pick<Profile, 'builderKey' | 'builderKeySeen'>, route: Route['name']): boolean {
  return !!profile.builderKey && !profile.builderKeySeen && route !== 'level';
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Moves focus into a dialog when it opens, keeps Tab inside it, and gives focus back to whatever opened it. */
function useFocusTrap(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const items = () => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)];
    items()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const list = items();
      if (!list.length) return;
      const inside = el.contains(document.activeElement);
      const edge = e.shiftKey ? list[0] : list[list.length - 1];
      if (!inside || document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? list[list.length - 1] : list[0]).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, [box]);
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(appSync.subscribeStatus, appSync.getStatus);
}

/** Opens the Builder Key dialog: a chip on the home screen, or a small button with the save status on the level map. */
export function BuilderKeyButton({ variant }: { variant: 'chip' | 'row' }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const status = useSyncStatus();
  const button = (
    <button
      className={variant === 'chip' ? 'btn btn-chip' : 'btn btn-ghost btn-sm'}
      aria-haspopup="dialog"
      aria-label={t('key.name')}
      title={t(SYNC_TEXT[status])}
      onClick={() => setOpen(true)}
    >
      <Icon name="key" />
      <span className="btn-label">{t('key.name')}</span>
    </button>
  );
  return (
    <>
      {variant === 'row' ? (
        <div className="key-row">
          {button}
          <span className="muted small">{t(SYNC_TEXT[status])}</span>
        </div>
      ) : (
        button
      )}
      {/* In <body>, so the dialog sits above everything wherever the button is (the home top bar is its own layer). */}
      {open && createPortal(<BuilderKeyDialog onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

/** A small card in the corner, once per device, the first time Spark makes a Builder Key. It never blocks play. */
export function KeyNotice({ route }: { route: Route['name'] }) {
  const t = useT();
  const profile = useApp((s) => s.profile);
  const setProfile = useApp((s) => s.setProfile);
  const [dialog, setDialog] = useState(false);
  const seen = () => setProfile({ builderKeySeen: true });
  return (
    <>
      {keyNoticeDue(profile, route) && (
        <aside className="key-notice" aria-labelledby="key-notice-title">
          <span className="key-notice-icon" aria-hidden="true">
            <Icon name="key" size={26} />
          </span>
          <div className="key-notice-body">
            <p id="key-notice-title" role="status">
              <strong>{t('key.notice.title')}</strong>
            </p>
            <p className="key-notice-code">{profile.builderKey}</p>
            <p className="muted small">{t('key.notice.body')}</p>
            <div className="key-notice-actions">
              <button className="btn btn-ghost btn-sm" onClick={seen}>
                {t('chrome.gotIt')}
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  seen();
                  setDialog(true);
                }}
              >
                {t('key.notice.open')}
              </button>
            </div>
          </div>
        </aside>
      )}
      {dialog && createPortal(<BuilderKeyDialog onClose={() => setDialog(false)} />, document.body)}
    </>
  );
}

/** Shows this device's Builder Key, and brings progress over from a key used on another computer. */
export function BuilderKeyDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const builderKey = useApp((s) => s.profile.builderKey);
  const keySeen = useApp((s) => s.profile.builderKeySeen);
  const setProfile = useApp((s) => s.setProfile);
  // Seeing the key here counts as seeing it, so the one-time notice doesn't show it again.
  useEffect(() => {
    if (builderKey && !keySeen) setProfile({ builderKeySeen: true });
  }, [builderKey, keySeen, setProfile]);
  const status = useSyncStatus();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RecoverResult | null>(null);
  const [copied, setCopied] = useState('');
  const [safety, setSafety] = useState('');
  const keyBox = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEscape(onClose);
  useFocusTrap(box);

  // When this computer and the Builder Key each have a different design, the student picks one.
  const pick = useRef<((c: DesignChoice) => void) | null>(null);
  const [asking, setAsking] = useState(false);
  const chooseDesign = () =>
    new Promise<DesignChoice>((resolve) => {
      pick.current = resolve;
      setAsking(true);
    });
  const answer = (c: DesignChoice) => {
    pick.current?.(c);
    pick.current = null;
    setAsking(false);
  };
  // Closed mid-question: keep this computer's design, since it isn't saved anywhere else yet.
  useEffect(() => () => pick.current?.('local'), []);

  const copy = () => {
    if (!builderKey) return;
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(builderKey))
      .then(() => setCopied(t('key.copied')))
      .catch(() => {
        keyBox.current?.select();
        setCopied(t('key.copyByHand'));
      });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !input.trim()) return;
    // Show the key the way Spark reads it: capitals, with dashes between the parts.
    setInput(normalizeKey(input));
    setBusy(true);
    setResult(null);
    setSafety('');
    const r = await appSync.recover(input, chooseDesign);
    setBusy(false);
    setResult(r);
    if (r === 'ok') {
      setInput('');
      setCopied('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} className="modal share-dialog builder-key" role="dialog" aria-modal="true" aria-labelledby="key-title">
        <div className="modal-scroll">
          <p className="eyebrow">{t('key.name')}</p>
          <h2 id="key-title">{t('key.yours')}</h2>
          {builderKey ? (
            <>
              <p className="muted">{t('key.writeDown')}</p>
              <div className="key-show">
                <input
                  ref={keyBox}
                  className="key-code"
                  readOnly
                  value={builderKey}
                  aria-label={t('key.yours')}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <button className="btn btn-ghost" onClick={copy}>
                  {t('key.copy')}
                </button>
              </div>
              <p className="muted small key-copied" aria-live="polite">
                {copied}
              </p>
              <KeySafety
                onDone={(action, result) => {
                  setCopied('');
                  setSafety(t(KEY_ACTION_TEXT[action][result]));
                }}
              />
            </>
          ) : (
            <p className="muted">{t('key.none')}</p>
          )}

          {/* Outside KeySafety, so the result still shows after "Remove" takes the key (and that section) away. */}
          <p className="key-result" aria-live="polite">
            {safety}
          </p>

          <form className="key-form" onSubmit={submit}>
            <h3>{t('key.continue.title')}</h3>
            <p className="muted small">{t('key.continue.body')}</p>
            {asking ? (
              <div className="key-choice" role="group" aria-labelledby="key-choice-title">
                <p id="key-choice-title">
                  <strong>{t('key.choice.title')}</strong>
                </p>
                <p className="muted small">{t('key.choice.body')}</p>
                <div className="key-choice-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => answer('local')} autoFocus>
                    {t('key.choice.local')}
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => answer('server')}>
                    {t('key.choice.server')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="key-entry">
                <label className="field">
                  <span>{t('key.name')}</span>
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="MAPLE-OTTER-4821"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={40}
                  />
                </label>
                <button className="btn btn-primary" type="submit" disabled={busy || !input.trim()}>
                  {busy ? t('key.checking') : t('key.continue')}
                </button>
              </div>
            )}
            <p className="key-result" aria-live="polite">
              {result ? t(RECOVER_TEXT[result]) : ''}
            </p>
          </form>
          <p className="share-warn">{t('key.privacy')}</p>
        </div>
        <div className="share-actions">
          <p className="muted small" role="status">
            {t(SYNC_TEXT[status])}
          </p>
          <button className="btn btn-ghost" onClick={onClose}>
            {t('dialog.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
