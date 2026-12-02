import { useEffect, useRef, useState } from 'react';
import { iconUrl, serviceName } from '../../data/services';
import { STARTERS, type Starter } from '../../data/starters';
import { Sparky } from '../art/Sparky';
import { useEscape } from './ShareDialog';
import { Icon } from '../Icon';
import { useT, useTx } from '../../i18n';

interface Props {
  onPick: (starter: Starter) => void;
  onClose: () => void;
}

/** "What are you building?" Picks a working first plan for the team's kind of problem. */
export function StarterPicker({ onPick, onClose }: Props) {
  const t = useT();
  const tx = useTx();
  const [picked, setPicked] = useState<string>(STARTERS[1].id);
  const starter = STARTERS.find((s) => s.id === picked)!;

  useEscape(onClose);
  // Focus the dialog, not a card: Safari rings a card focused on open as if it were tabbed to.
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => dialog.current?.focus(), []);

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="modal starter-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="starter-title"
        tabIndex={-1}
        ref={dialog}
      >
        <div className="modal-scroll">
          <div className="starter-head">
            <Sparky mood="happy" size={64} bob={false} />
            <div>
              <p className="eyebrow">{t('starter.eyebrow')}</p>
              <h2 id="starter-title">{t('starter.title')}</h2>
            </div>
          </div>
          <p className="muted">{t('starter.body')}</p>
          <div className="starter-grid" role="radiogroup" aria-label={t('starter.kinds')}>
            {STARTERS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={s.id === picked}
                className={`starter-card ${s.id === picked ? 'is-picked' : ''}`}
                onClick={() => setPicked(s.id)}
                onDoubleClick={() => onPick(s)}
              >
                <strong>{tx(s.title)}</strong>
                <small>{tx(s.examples)}</small>
                <Chain starter={s} />
              </button>
            ))}
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>
            {t('starter.blank')}
          </button>
          <button className="btn btn-primary" onClick={() => onPick(starter)}>
            {t('starter.pick')} <Icon name="play" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** The plan's pieces in order: an arrow when a piece is fed by the one before it, a plus when it's a second branch. */
function Chain({ starter }: { starter: Starter }) {
  const { nodes, edges } = starter.diagram;
  return (
    <span className="starter-chain" aria-label={nodes.map((n) => serviceName(n.service)).join(', ')}>
      {nodes.map((n, i) => {
        const fed = i > 0 && edges.some((e) => e.source === nodes[i - 1].id && e.target === n.id);
        return (
          <span key={n.id} className="starter-step">
            {i > 0 && <i aria-hidden="true">{fed ? <Icon name="chevron" /> : '+'}</i>}
            <img src={iconUrl(n.service)} alt="" />
          </span>
        );
      })}
    </span>
  );
}
