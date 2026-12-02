import type { ReactNode } from 'react';
import { targetsOf } from '../data/rules';
import { iconUrl, SERVICES, serviceName } from '../data/services';
import { ServiceChip } from './ServiceTip';
import type { ServiceId } from '../data/types';
import { useBand } from '../store';
import { Icon } from './Icon';
import { useT, useTx } from '../i18n';

interface Props {
  service: ServiceId;
  label?: string;
  /** The pieces that can be placed here (the tray plus the map). Targets outside it are only counted. */
  available?: ServiceId[];
  onClose?: () => void;
  /** Extra sections shown under the explanation, above the list of arrows (the Playground's project notes). */
  children?: ReactNode;
}

/** The pieces a service can send arrows to, limited to the ones on hand, plus how many others there are. */
export function arrowTargets(service: ServiceId, architect: boolean, available?: ServiceId[]) {
  const all = targetsOf(service, architect);
  const to = available ? all.filter((t) => available.includes(t)) : all;
  return { all, to, more: all.length - to.length };
}

/** How busy a piece can get, and the chips for what it can send arrows to. */
export function ServiceLinks({ service, available }: { service: ServiceId; available?: ServiceId[] }) {
  const band = useBand();
  const t = useT();
  const def = SERVICES[service];
  const { all, to, more } = arrowTargets(service, band === 'architect', available);
  return (
    <>
      {band !== 'explorer' && Number.isFinite(def.capacity) && def.category !== 'town' && (
        <p className="service-card-cap">
          {t(band === 'architect' ? 'card.capacity.reqs' : 'card.capacity.visitors', { count: def.capacity })}
        </p>
      )}
      {to.length > 0 ? (
        <div className="service-card-links">
          <span>{t('card.sendsTo')}</span>
          <div>
            {to.map((s) => (
              <ServiceChip key={s} service={s} />
            ))}
            {more > 0 && <span className="chip chip-more">{t('card.more', { count: more })}</span>}
          </div>
        </div>
      ) : all.length > 0 ? (
        <p className="service-card-end">{t('card.noneInTray')}</p>
      ) : (
        <p className="service-card-end">
          <Icon name="flag" /> {t('card.endStop')}
        </p>
      )}
    </>
  );
}

/** Info card for a selected piece: what it is, and what it can connect to. */
export function ServiceCard({ service, label, available, onClose, children }: Props) {
  const band = useBand();
  const t = useT();
  const tx = useTx();
  const def = SERVICES[service];
  return (
    <section className={`service-card cat-${def.category}`} aria-label={t('card.info', { name: serviceName(service) })}>
      <header>
        <img src={iconUrl(service)} alt="" />
        <div>
          <h3>{label ? tx(label) : serviceName(service)}</h3>
          {label && <p className="service-card-real">{serviceName(service)}</p>}
        </div>
        {onClose && (
          <button className="icon-btn" aria-label={t('dialog.close')} onClick={onClose}>
            <Icon name="close" />
          </button>
        )}
      </header>
      <p>{tx(def.blurb[band])}</p>
      {children}
      <ServiceLinks service={service} available={available} />
    </section>
  );
}
