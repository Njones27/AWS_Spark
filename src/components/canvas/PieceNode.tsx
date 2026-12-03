import { Handle, Position, type NodeProps } from '@xyflow/react';
import { memo } from 'react';
import { findRule } from '../../data/rules';
import { iconUrl, SERVICES } from '../../data/services';
import type { Band } from '../../data/types';
import type { NodeResult } from '../../engine/simulate';
import { useDevice } from '../../device';
import { useBand } from '../../store';
import { useServiceTip } from '../ServiceTip';
import { displayName, useSim, useUi, type PieceNode as PieceNodeType } from './model';
import { Icon } from '../Icon';
import { formatNumber, useLang, useT, useTx } from '../../i18n';

/** Whole numbers from 10 up, one decimal below that, grouped the language's way. */
const fmt = (n: number) => formatNumber(n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);

function Meter({ r, band }: { r: NodeResult; band: Band }) {
  const t = useT();
  useLang(); // re-render the numbers when the language changes
  if (r.status === 'idle') return null;
  const finite = Number.isFinite(r.capacity);
  const unit = band === 'architect' ? ` ${t('unit.reqs')}` : '';
  if (r.blocked > 0.5) {
    return (
      <div className="meter-note note-blocked">
        <Icon name="shield" /> {t('piece.botsBlocked', { count: fmt(r.blocked) })}
      </div>
    );
  }
  if (!finite) {
    return (
      <div className="meter-note">
        {band === 'explorer' ? (
          <>
            <Icon name="chevron" /> {t('piece.passingThrough')}
          </>
        ) : (
          t('piece.passing', { amount: `${fmt(r.load)}${unit}` })
        )}
      </div>
    );
  }
  const fill = Math.min(1, (r.load - r.waiting) / r.capacity);
  const face = r.status === 'overload' ? '😵' : r.status === 'busy' || r.status === 'waiting' ? '😅' : '🙂';
  return (
    <div className={`meter meter-${r.status}`} aria-label={t('piece.capacity', { load: Math.round(r.load), capacity: r.capacity })}>
      <div className="meter-bar">
        <div className="meter-fill" style={{ width: `${fill * 100}%` }} />
      </div>
      <div className="meter-text">
        {band === 'explorer' ? face : `${fmt(r.load - r.waiting)} / ${fmt(r.capacity)}${unit}`}
      </div>
      {r.waiting > 0.5 && (
        <div className="meter-wait">
          <Icon name="ticket" /> {t('piece.waiting', { count: fmt(r.waiting) })}
        </div>
      )}
    </div>
  );
}

function PieceNodeView({ id, data, selected }: NodeProps<PieceNodeType>) {
  const band = useBand();
  const t = useT();
  const tx = useTx();
  const { result } = useSim();
  const { wiggleId, badges, linking } = useUi();
  const { device } = useDevice();
  const def = SERVICES[data.service];
  const names = displayName(data);
  const { props: tipProps, tip } = useServiceTip(data.service);
  const r = result?.nodes[id];
  const status = r?.status ?? 'idle';
  const canSend = data.service !== 'phone';

  return (
    <div
      className={[
        'piece',
        `cat-${def.category}`,
        `status-${status}`,
        data.source ? 'is-source' : '',
        data.locked ? 'is-locked' : '',
        selected ? 'is-selected' : '',
        wiggleId === id ? 'wiggle' : '',
        linking?.from === id ? 'is-link-from' : '',
        linking && linking.from !== id ? (linking.targets.has(id) ? 'can-link' : 'cannot-link') : '',
      ].join(' ')}
      {...tipProps}
    >
      <Handle type="target" position={Position.Left} className="target-cover" isConnectableStart={false} />
      <div className="piece-tile">
        <img src={iconUrl(data.service)} alt="" draggable={false} />
        {data.source?.far && (
          <span className="piece-badge badge-far" title={t('piece.farAway')}>
            <Icon name="globe" /> {t('piece.far')}
          </span>
        )}
        {badges[id] && (
          <span className="piece-badges">
            {badges[id].map((b) => {
              const giver = displayName({ service: b }).main;
              const verb = findRule(b, data.service)?.verb;
              const label = t('piece.badge', { giver, verb: verb ? tx(verb) : t('piece.helps') });
              return <img key={b} src={iconUrl(b)} alt={label} title={label} draggable={false} />;
            })}
          </span>
        )}
      </div>
      <div className="piece-name">{names.main}</div>
      {names.sub && <div className="piece-sub">{names.sub}</div>}
      {data.source && (
        <div className="piece-demand">
          <span>
            <Icon name="users" /> {formatNumber(data.source.demand)}
          </span>
          {!!data.source.bots && (
            <span className="bots">
              <Icon name="bot" /> {data.source.bots}
            </span>
          )}
        </div>
      )}
      {r && <Meter r={r} band={band} />}
      {linking && linking.from !== id && linking.targets.has(id) && (
        <span className="piece-tap-here" aria-hidden="true">
          {device === 'phone' ? t('piece.tapHere') : t('piece.clickHere')}
        </span>
      )}
      {data.locked && (
        <span className="piece-pin" title={t('piece.partOfLevel')}>
          <Icon name="pin" />
        </span>
      )}
      {tip}
      {/* Arrows are made with the Connect button above a selected piece. This hidden handle is only where they attach. */}
      {canSend && <Handle type="source" position={Position.Right} className="nub" isConnectable={false} />}
    </div>
  );
}

export const PieceNode = memo(PieceNodeView);
