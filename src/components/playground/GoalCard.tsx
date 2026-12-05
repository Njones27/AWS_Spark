import { Icon } from '../Icon';
import { useLang, useT } from '../../i18n';

interface Props {
  /** How many people the town pieces send, and what the first group is called. */
  demand: number;
  who: string;
  what: string;
  onWhat: (what: string) => void;
  /** Requests answered on the last run, or null when the map isn't running. */
  answered: number | null;
}

/** "Goal: 120 families can sign up", checked every time the team presses Run. */
export function GoalCard({ demand, who, what, onWhat, answered }: Props) {
  const t = useT();
  // "120 families", but German keeps its nouns capitalized.
  const group = useLang() === 'de' ? who : who.toLowerCase();
  const done = answered !== null && answered >= demand * 0.999;
  return (
    <section className={`goal-card ${answered === null ? '' : done ? 'is-met' : 'is-missed'}`} aria-label={t('goalCard.label')}>
      <div className="goal-line">
        <Icon name="target" />
        <strong>{t('goalCard.goal', { count: demand, who: group })}</strong>
        <input
          id="goal-what"
          aria-label={t('goalCard.what')}
          value={what}
          placeholder={t('goalCard.placeholder')}
          maxLength={80}
          onChange={(e) => onWhat(e.target.value)}
        />
      </div>
      {answered === null ? (
        <p className="goal-hint">{t('goalCard.hint', { who })}</p>
      ) : (
        <>
          <div className="goal-bar" aria-hidden="true">
            <i style={{ width: `${demand ? Math.min(100, (answered / demand) * 100) : 0}%` }} />
          </div>
          <p className="goal-result" aria-live="polite">
            {t('map.doneOf', { done: Math.round(answered), total: demand })}{' '}
            {done ? (
              <>
                <Icon name="check" /> {t('goalCard.met')}
              </>
            ) : (
              <>
                <Icon name="alert" /> {t('level.mark.pending')}
              </>
            )}
          </p>
        </>
      )}
    </section>
  );
}
