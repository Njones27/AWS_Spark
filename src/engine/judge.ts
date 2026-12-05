import { alternativesOf, PICK_WHEN } from '../data/alternatives';
import { topProblem } from '../data/feedback';
import { findRule } from '../data/rules';
import { formatNumber, getLang, langDef, t, tx } from '../i18n/core';
import { SERVICES, shortName } from '../data/services';
import type { Band, ServiceId, SourceSpec } from '../data/types';
import { badgesFor } from './badges';
import { simulate } from './simulate';

export interface JudgeNode {
  id: string;
  service: ServiceId;
  label?: string;
  source?: SourceSpec;
}
export interface JudgeEdge {
  source: string;
  target: string;
}

/** good: the map already answers it. fix: the map needs a change. think: the student answers in their own words. */
export type Verdict = 'good' | 'fix' | 'think';

export interface JudgeQuestion {
  id: string;
  ask: string;
  verdict: Verdict;
  answer: string;
}

export const CROWD = 10;
/** Where data is kept, and can be locked with a KMS key. */
const STORES: ServiceId[] = ['dynamodb', 'rds', 'aurora', 's3', 'redshift', 'opensearch'];
/** Asked about first in "why X instead of Y", since judges ask about the main building blocks. */
const WHY_ORDER: ServiceId[] = ['lambda', 'ec2', 'ecs', 'eks', 'dynamodb', 'rds', 'aurora', 'apigw', 'appsync', 'elb', 'sqs', 'sns'];

const tag = () => langDef(getLang()).tag;
/** "S3, DynamoDB and RDS", worded for the menu language. */
const list = (names: string[]) => new Intl.ListFormat(tag(), { type: 'conjunction' }).format(names);
const count = (n: number) => formatNumber(Math.round(n));
const unique = <T>(xs: T[]) => [...new Set(xs)];

/**
 * Questions a judge might ask about this map, each checked against the map itself where the map can answer it.
 * Only questions that fit the map are asked: no data question without somewhere data is kept, and so on.
 */
export function judgeQuestions(nodes: JudgeNode[], edges: JudgeEdge[], band: Band): JudgeQuestion[] {
  const tech = band === 'architect';
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const aws = nodes.filter((n) => SERVICES[n.service].category !== 'town');
  const out: JudgeQuestion[] = [];

  // 1. A crowd: run the map with ten times the people.
  const sources = nodes.filter((n) => n.source);
  if (sources.length && aws.length) {
    const simNodes = nodes.map((n) => ({ id: n.id, service: n.service, source: n.source }));
    const simEdges = edges.map((e, i) => ({ id: `j${i}`, source: e.source, target: e.target }));
    const nameOf = (id: string) => {
      const n = byId.get(id);
      return n ? { name: n.label ? tx(n.label) : shortName(n.service), service: n.service } : undefined;
    };
    const people = sources.reduce((a, n) => a + (n.source?.demand ?? 0), 0) * CROWD;
    const ask = t('judge.crowd.ask', { times: CROWD });
    const normal = simulate(simNodes, simEdges, 1);
    if (!normal.success) {
      out.push({
        id: 'crowd',
        ask,
        verdict: 'fix',
        answer: t('judge.crowd.broken'),
      });
    } else {
      const crowd = simulate(simNodes, simEdges, CROWD);
      out.push(
        crowd.success
          ? {
              id: 'crowd',
              ask,
              verdict: 'good',
              answer: t('judge.crowd.good', { people: count(people) }),
            }
          : {
              id: 'crowd',
              ask,
              verdict: 'fix',
              answer: t('judge.crowd.fix', {
                people: count(people),
                problem: topProblem(crowd, nameOf, band)?.text ?? t('judge.crowd.someLost'),
                tip: tech ? t('judge.crowd.tip.tech') : t('judge.crowd.tip.simple'),
              }),
            },
      );
    }
  }

  // 2. Data: is it locked, and does everything that writes to it have only the permissions it needs?
  const stores = aws.filter((n) => STORES.includes(n.service));
  if (stores.length) {
    const badges = badgesFor(nodes, edges);
    const unlocked = stores.filter((s) => !badges[s.id]?.includes('kms'));
    const writers = unique(
      edges
        .filter((e) => stores.some((s) => s.id === e.target))
        .map((e) => byId.get(e.source))
        .filter((n): n is JudgeNode => !!n && findRule('iam', n.service)?.kind === 'control'),
    );
    const noRole = writers.filter((w) => !badges[w.id]?.includes('iam'));
    const storeNames = list(unique(stores.map((s) => shortName(s.service))));
    const fixes = [
      ...(unlocked.length
        ? [
            t(tech ? 'judge.data.kms.tech' : 'judge.data.kms.simple', {
              names: list(unique(unlocked.map((s) => shortName(s.service)))),
            }),
          ]
        : []),
      ...(noRole.length
        ? [
            t(tech ? 'judge.data.iam.tech' : 'judge.data.iam.simple', {
              names: list(unique(noRole.map((w) => shortName(w.service)))),
            }),
          ]
        : []),
    ];
    out.push({
      id: 'data',
      ask: t('judge.data.ask', { names: storeNames }),
      verdict: fixes.length ? 'fix' : 'good',
      answer: fixes.length
        ? t('judge.data.fix', { fixes: fixes.join(' ') })
        : writers.length
          ? t('judge.data.good', { names: list(unique(writers.map((w) => shortName(w.service)))) })
          : t('judge.data.locked'),
    });
  }

  // 3. Watching: would anyone notice if something broke?
  if (aws.length) {
    const watched = unique(
      edges
        .filter((e) => byId.get(e.target)?.service === 'cloudwatch')
        .map((e) => byId.get(e.source))
        .filter((n): n is JudgeNode => !!n)
        .map((n) => shortName(n.service)),
    );
    const first = aws.find((n) => findRule(n.service, 'cloudwatch'));
    out.push({
      id: 'watch',
      ask: t('judge.watch.ask'),
      verdict: watched.length ? 'good' : 'fix',
      answer: watched.length
        ? t('judge.watch.good', { names: list(watched) })
        : t('judge.watch.fix', { name: first ? shortName(first.service) : t('judge.watch.aPiece') }),
    });
  }

  // 4. Choices: why this service and not another one that could do the job?
  const used = unique(aws.map((n) => n.service));
  const why = [...WHY_ORDER.filter((s) => used.includes(s)), ...used.filter((s) => !WHY_ORDER.includes(s))]
    .filter((s) => PICK_WHEN[s] && alternativesOf(s).some((a) => PICK_WHEN[a]))
    .slice(0, 2);
  for (const s of why) {
    const other = alternativesOf(s).find((a) => PICK_WHEN[a] && !used.includes(a)) ?? alternativesOf(s)[0];
    out.push({
      id: `why-${s}`,
      ask: t('judge.why.ask', { used: shortName(s), other: shortName(other) }),
      verdict: 'think',
      answer: `${shortName(s)}: ${tx(PICK_WHEN[s]!)} ${shortName(other)}: ${tx(PICK_WHEN[other]!)}`,
    });
  }
  return out;
}
