import { useState } from 'react';
import type { JudgeQuestion } from '../../engine/judge';
import { Sparky } from '../art/Sparky';
import { Icon } from '../Icon';
import { useT, type MessageKey } from '../../i18n';

const VERDICT_LABEL: Record<'good' | 'fix', MessageKey> = { good: 'judge.verdict.good', fix: 'judge.verdict.fix' };
const VERDICT_ICON = { good: 'check', fix: 'alert' } as const;

/** Questions a judge might ask about the team's own map. Answers come from checking the map itself. */
export function JudgePanel({ questions, onClose }: { questions: JudgeQuestion[]; onClose: () => void }) {
  const t = useT();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [typed, setTyped] = useState<Record<string, string>>({});
  const show = (id: string) => setOpen((o) => ({ ...o, [id]: true }));

  return (
    <aside className="inspector judge-panel" aria-labelledby="judge-title">
      <section className="judge-card">
        <header className="judge-head">
          <Sparky mood="think" size={52} bob={false} />
          <div>
            <p className="eyebrow">{t('play.judge')}</p>
            <h3 id="judge-title">{questions.length ? t('judge.count', { count: questions.length }) : t('judge.empty')}</h3>
          </div>
          <button className="icon-btn" aria-label={t('dialog.close')} onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        {!questions.length && <p className="muted">{t('judge.empty.body')}</p>}
        {questions.map((q) => (
          <div key={q.id} className={`judge-q ${open[q.id] ? `is-${q.verdict}` : ''}`}>
            <strong>{q.ask}</strong>
            {q.verdict === 'think' && (
              <textarea
                id={`judge-answer-${q.id}`}
                aria-label={t('judge.yourAnswer')}
                rows={2}
                maxLength={300}
                placeholder={t('judge.answerPlaceholder')}
                value={typed[q.id] ?? ''}
                onChange={(e) => setTyped((cur) => ({ ...cur, [q.id]: e.target.value }))}
              />
            )}
            {open[q.id] ? (
              <p className="judge-answer" aria-live="polite">
                {q.verdict !== 'think' && (
                  <b>
                    <Icon name={VERDICT_ICON[q.verdict]} /> {t(VERDICT_LABEL[q.verdict])}{' '}
                  </b>
                )}
                {q.answer}
              </p>
            ) : (
              <button className="btn btn-ghost btn-sm" onClick={() => show(q.id)}>
                {q.verdict === 'think' ? t('judge.showAnswer') : t('judge.checkMap')}
              </button>
            )}
          </div>
        ))}
      </section>
    </aside>
  );
}
