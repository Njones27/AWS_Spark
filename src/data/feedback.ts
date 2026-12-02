import type { FailReason, SimResult } from '../engine/simulate';
import { t } from '../i18n';
import { SERVICES, shortName } from './services';
import type { Band, ServiceId } from './types';

type Namer = (nodeId: string) => { name: string; service: ServiceId } | undefined;

const isService = (id: string): id is ServiceId => id in SERVICES;

/** Turn a simulation failure into one friendly sentence. */
export function explainFailure(reason: FailReason, sourceName: string, res: SimResult, nameOf: Namer, band: Band): string {
  const simple = band !== 'architect';
  const source = sourceName;
  switch (reason.kind) {
    case 'notConnected':
      return simple ? t('fail.notConnected.simple', { source }) : t('fail.notConnected.tech', { source });
    case 'overload': {
      const name = nameOf(reason.node)?.name ?? '';
      const r = res.nodes[reason.node];
      const vars = { name, load: Math.round(r.load), capacity: r.capacity };
      if (band === 'explorer') return t('fail.overload.explorer', vars);
      if (band === 'builder') return t('fail.overload.builder', vars);
      return t('fail.overload.architect', vars);
    }
    case 'deadEnd': {
      const name = nameOf(reason.node)?.name ?? '';
      return simple ? t('fail.deadEnd.simple', { name }) : t('fail.deadEnd.tech', { name });
    }
    case 'missing': {
      if (isService(reason.need)) {
        const s = SERVICES[reason.need];
        if (reason.need === 'route53')
          return simple ? t('fail.route53.simple', { source }) : t('fail.route53.tech', { source });
        if (reason.need === 'cloudfront')
          return simple ? t('fail.cloudfront.simple', { source }) : t('fail.cloudfront.tech', { source });
        return t('fail.neverReaches', { source, name: simple ? shortName(reason.need) : s.name });
      }
      const n = nameOf(reason.need);
      return t('fail.neverReachesThe', { source, name: n?.name ?? reason.need });
    }
  }
}

/** The single most important problem, or null when every source is happy. */
export function topProblem(res: SimResult, nameOf: Namer, band: Band): { text: string; node?: string } | null {
  let worst: { reason: FailReason; amount: number; source: string } | null = null;
  for (const [sid, s] of Object.entries(res.sources)) {
    const f = s.failures[0];
    if (f && (!worst || f.amount > worst.amount)) worst = { ...f, source: sid };
  }
  if (!worst) return null;
  const node = 'node' in worst.reason ? worst.reason.node : undefined;
  return { text: explainFailure(worst.reason, nameOf(worst.source)?.name ?? t('fail.townsfolk'), res, nameOf, band), node };
}
