import { getNodesBounds, getViewportForBounds, useReactFlow } from '@xyflow/react';
import { toPng } from 'html-to-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { findRule, ruleLine } from '../../data/rules';
import { t as say, useLang, useT } from '../../i18n';
import { iconUrl, SERVICES, serviceName, shortName } from '../../data/services';
import type { Band, ServiceId } from '../../data/types';
import type { PlanInfo } from '../../store';
import type { AppEdge, PieceNode } from '../canvas/model';
import { Icon } from '../Icon';
import { useEscape } from './ShareDialog';

/** The credit line, in the menu language. */
export const planSources = () => say('plan.sources');

interface Props {
  pieces: PieceNode[];
  edges: AppEdge[];
  plan: PlanInfo;
  onPlan: (plan: PlanInfo) => void;
  band: Band;
  onClose: () => void;
}

export interface PlanSummary {
  services: { service: ServiceId; notes: string[] }[];
  steps: string[];
}

/** The AWS services on the map (left to right) with the team's notes, and one sentence per arrow that carries work. */
export function summarizePlan(pieces: PieceNode[], edges: AppEdge[], band: Band): PlanSummary {
  const byX = [...pieces].sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
  const services: PlanSummary['services'] = [];
  for (const p of byX) {
    if (SERVICES[p.data.service].category === 'town') continue;
    let entry = services.find((s) => s.service === p.data.service);
    if (!entry) services.push((entry = { service: p.data.service, notes: [] }));
    if (p.data.note) entry.notes.push(p.data.note);
  }
  const rank = new Map(byX.map((p, i) => [p.id, i]));
  const serviceOf = new Map(pieces.map((p) => [p.id, p.data.service]));
  const steps: string[] = [];
  for (const e of [...edges].sort((a, b) => (rank.get(a.source) ?? 0) - (rank.get(b.source) ?? 0))) {
    const rule = findRule(serviceOf.get(e.source)!, serviceOf.get(e.target)!);
    if (!rule || rule.kind === 'monitor') continue;
    const line = ruleLine(rule, band === 'architect');
    if (!steps.includes(line)) steps.push(line);
  }
  return { services, steps };
}

/** Plain text of the plan, for pasting into slides or a document. */
export function planText(plan: PlanInfo, summary: PlanSummary): string {
  const lines = [plan.title ? say('plan.titled', { title: plan.title }) : say('play.plan'), '', say('plan.servicesWeUse')];
  for (const { service, notes } of summary.services) {
    const use = plan.uses[service];
    lines.push(`- ${serviceName(service)}${use ? `: ${use}` : ''}`);
    for (const n of notes) lines.push(`  ${say('plan.whyChose')} ${n}`);
  }
  lines.push('', say('plan.howItWorks'));
  summary.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  lines.push('', `${say('plan.sourcesLabel')} ${planSources()}`);
  return lines.join('\n');
}

/** A colour from the theme in use, so the saved pictures look like what the team sees (light or dark). */
const themeColor = (token: string) => getComputedStyle(document.documentElement).getPropertyValue(token).trim();

/** The SVG paint properties the map's arrows and icons take from the stylesheet. */
const SVG_PAINT = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity'];

/**
 * html-to-image copies an <svg> in one piece and only writes the stylesheet's styles onto the <svg> itself, so the
 * arrows inside lose theirs. A path with no `fill: none` falls back to a black fill, which drew curved arrows as thick
 * black swooshes in the saved map. Write each shape's paint onto it for the picture, and hand back a way to undo that.
 */
function inlineSvgPaint(root: HTMLElement): () => void {
  const shapes = Array.from(root.querySelectorAll<SVGElement>('svg *'));
  const before = shapes.map((el) => el.getAttribute('style'));
  shapes.forEach((el) => {
    const css = getComputedStyle(el);
    SVG_PAINT.forEach((prop) => el.style.setProperty(prop, css.getPropertyValue(prop)));
  });
  return () =>
    shapes.forEach((el, i) => {
      const old = before[i];
      if (old === null) el.removeAttribute('style');
      else el.setAttribute('style', old);
    });
}

const PIC_W = 1200;
const PIC_H = 640;

/** "Our AWS plan": a pitch-ready card the team can copy as text or save as a picture. */
export function PlanExport({ pieces, edges, plan, onPlan, band, onClose }: Props) {
  const t = useT();
  const lang = useLang();
  const { getNodes } = useReactFlow();
  const card = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  // Worded in the menu language, so a language change words the steps again.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const summary = useMemo(() => summarizePlan(pieces, edges, band), [pieces, edges, band, lang]);

  // Draw the map once when the card opens, the same way React Flow's "download image" example does. Wait a frame first,
  // so a selection cleared just before opening is gone from the map too.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const viewport = document.querySelector<HTMLElement>('.react-flow__viewport');
      if (!viewport) return;
      const v = getViewportForBounds(getNodesBounds(getNodes()), PIC_W, PIC_H, 0.2, 2, 0.06);
      const restore = inlineSvgPaint(viewport);
      toPng(viewport, {
        backgroundColor: themeColor('--paper'),
        width: PIC_W,
        height: PIC_H,
        style: { width: `${PIC_W}px`, height: `${PIC_H}px`, transform: `translate(${v.x}px, ${v.y}px) scale(${v.zoom})` },
      })
        .then(setMap)
        .catch(() => setMap(null))
        .finally(restore);
    });
    return () => cancelAnimationFrame(frame);
  }, [getNodes]);

  useEscape(onClose);

  const copy = () => {
    const text = planText(plan, summary);
    navigator.clipboard
      .writeText(text)
      .then(() => setStatus(t('plan.copied')))
      .catch(() => setStatus(t('plan.copyBlocked')));
  };

  const save = () => {
    if (!card.current) return;
    setStatus(t('plan.saving'));
    toPng(card.current, { backgroundColor: themeColor('--card'), pixelRatio: 2 })
      .then((url) => {
        const a = document.createElement('a');
        a.href = url;
        // A title in another script has no a–z letters left, so it falls back to the plain name.
        const slug = plan.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        a.download = `${slug || 'our-aws-plan'}.png`;
        a.click();
        setStatus(t('plan.saved'));
      })
      .catch(() => setStatus(t('plan.saveFailed')));
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal plan-export" role="dialog" aria-modal="true" aria-labelledby="plan-title">
        <button className="icon-btn plan-close" aria-label={t('dialog.close')} onClick={onClose}>
          <Icon name="close" />
        </button>
        <div className="modal-scroll">
          <div className="plan-card" ref={card}>
            <p className="eyebrow">{t('plan.eyebrow')}</p>
            <h2 id="plan-title" className="plan-heading">
              {t('plan.heading')}{' '}
              <input
                id="plan-title-input"
                aria-label={t('plan.projectName')}
                value={plan.title}
                placeholder={t('plan.namePlaceholder')}
                maxLength={60}
                onChange={(e) => onPlan({ ...plan, title: e.target.value })}
              />
            </h2>
            <div className="plan-map">
              {map ? <img src={map} alt={t('plan.mapAlt')} /> : <span className="muted small">{t('plan.drawing')}</span>}
            </div>
            {summary.services.length === 0 ? (
              <p className="muted">{t('plan.empty')}</p>
            ) : (
              <table className="plan-table">
                <thead>
                  <tr>
                    <th>{t('plan.service')}</th>
                    <th>{t('plan.whatItDoes')}</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.services.map(({ service, notes }) => (
                    <tr key={service}>
                      <td className="plan-service">
                        <img src={iconUrl(service)} alt="" />
                        {serviceName(service)}
                      </td>
                      <td>
                        <input
                          id={`plan-use-${service}`}
                          aria-label={t('plan.useLabel', { name: serviceName(service) })}
                          value={plan.uses[service] ?? ''}
                          placeholder={t('plan.usePlaceholder', { name: shortName(service) })}
                          maxLength={120}
                          onChange={(e) => onPlan({ ...plan, uses: { ...plan.uses, [service]: e.target.value || undefined } })}
                        />
                        {notes.map((n, i) => (
                          <p key={i} className="plan-why">
                            <strong>{t('plan.whyChose')}</strong> {n}
                          </p>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {summary.steps.length > 0 && (
              <>
                <h3 className="plan-sub">{t('plan.howItWorks')}</h3>
                <ol className="plan-steps">
                  {summary.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </>
            )}
            <p className="plan-sources">
              {t('plan.sourcesLabel')} {t('plan.sources')}
            </p>
          </div>
        </div>
        <div className="plan-actions">
          <p className="muted small" aria-live="polite">
            {status}
          </p>
          <button className="btn btn-ghost" onClick={copy}>
            {t('plan.copyText')}
          </button>
          <button className="btn btn-primary" onClick={save}>
            {t('plan.savePicture')}
          </button>
        </div>
      </div>
    </div>
  );
}
