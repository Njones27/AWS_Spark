import { MapScene } from '../components/art/Scenery';
import { Sparky } from '../components/art/Sparky';
import { BuilderKeyButton } from '../components/BuilderKey';
import { TopBar } from '../components/Chrome';
import { Terms } from '../components/Terms';
import { STORY } from '../data/chapters';
import type { Chapter } from '../data/levels';
import { iconUrl } from '../data/services';
import { bt } from '../data/text';
import { href } from '../router';
import { BandOverride, useApp, useBand } from '../store';
import { Icon } from '../components/Icon';
import { t as tNow, tx as txNow, useT, useTx } from '../i18n';

// Stop positions in the 1000×600 map space.
const STOPS: Record<string, { x: number; y: number }[]> = {
  ch1: [
    { x: 90, y: 500 },
    { x: 250, y: 430 },
    { x: 170, y: 290 },
    { x: 330, y: 200 },
    { x: 510, y: 260 },
    { x: 610, y: 410 },
    { x: 790, y: 450 },
    { x: 880, y: 310 },
    { x: 780, y: 170 },
  ],
  ch2: [
    { x: 110, y: 470 },
    { x: 290, y: 400 },
    { x: 250, y: 220 },
    { x: 470, y: 180 },
    { x: 650, y: 330 },
    { x: 850, y: 260 },
  ],
  adv: [
    { x: 100, y: 490 },
    { x: 270, y: 400 },
    { x: 200, y: 240 },
    { x: 400, y: 170 },
    { x: 560, y: 300 },
    { x: 720, y: 440 },
    { x: 840, y: 260 },
  ],
};

/** True once every level in a chapter is done. */
export const chapterDone = (chapter: Chapter, completed: string[]) => chapter.levels.every((l) => completed.includes(l.id));

/** A Story Mode chapter opens when the one before it is finished. */
export function chapterOpen(chapter: Chapter, completed: string[], unlockAll: boolean) {
  const i = STORY.indexOf(chapter);
  return unlockAll || i <= 0 || chapterDone(STORY[i - 1], completed);
}

/** What has to be finished before a locked stop opens: the stop before it, or the chapter before this one. */
function unlockAfter(chapter: Chapter, index: number) {
  if (index > 0) return tNow('level.unitNumber', { unit: txNow(chapter.unit), number: chapter.levels[index - 1].number });
  const prev = STORY[STORY.indexOf(chapter) - 1];
  return prev ? txNow(prev.eyebrow) : tNow('map.theOneBefore');
}

export function isUnlocked(chapter: Chapter, index: number, completed: string[], unlockAll: boolean) {
  if (index === 0) return chapterOpen(chapter, completed, unlockAll);
  return unlockAll || completed.includes(chapter.levels[index - 1].id);
}

export function LevelMap({ chapter }: { chapter: Chapter }) {
  // The Advanced Track always uses Architect detail, for everything on the screen.
  return (
    <BandOverride.Provider value={chapter.id === 'adv' ? 'architect' : null}>
      <ChapterMap chapter={chapter} />
    </BandOverride.Provider>
  );
}

function ChapterMap({ chapter }: { chapter: Chapter }) {
  const band = useBand();
  const t = useT();
  const tx = useTx();
  const advanced = chapter.id === 'adv';
  const levels = chapter.levels;
  const completed = useApp((s) => s.completed);
  const unlockAll = useApp((s) => s.unlockAll);
  const setUnlockAll = useApp((s) => s.setUnlockAll);
  const nextIndex = levels.findIndex((l, i) => !completed.includes(l.id) && isUnlocked(chapter, i, completed, unlockAll));
  const progress = levels.filter((l) => completed.includes(l.id)).length;
  const finished = progress === levels.length;
  const stops = STOPS[chapter.id];

  return (
    <div className={`screen map-screen ${advanced ? 'is-advanced' : ''}`}>
      <TopBar
        back={{ href: href.home, label: t('map.home') }}
        title={
          <>
            <small>{tx(chapter.eyebrow)}</small> {tx(chapter.title)}
          </>
        }
        hideBand={advanced}
      >
        {advanced && <AdvancedChip />}
      </TopBar>
      <main className="map-main">
        <div className="map-board">
          <MapScene stops={stops} progress={progress} variant={advanced ? 'city' : 'town'} />
          {levels.map((l, i) => {
            const done = completed.includes(l.id);
            const open = isUnlocked(chapter, i, completed, unlockAll);
            const p = stops[i];
            return (
              <a
                key={l.id}
                href={open ? href.level(l.id) : undefined}
                aria-disabled={!open}
                className={`stop ${done ? 'is-done' : ''} ${open ? 'is-open' : 'is-locked'} ${i === nextIndex ? 'is-next' : ''}`}
                style={{ left: `${p.x / 10}%`, top: `${p.y / 6}%` }}
                title={
                  open
                    ? t('map.stopTitle', { unit: tx(chapter.unit), number: l.number, title: tx(l.title) })
                    : t('map.lockedUntil', { what: unlockAfter(chapter, i) })
                }
              >
                <span className="stop-disc">
                  {open ? <img src={iconUrl(l.teaches[0])} alt="" /> : <Icon name="lock" size={22} />}
                  <span className="stop-num" role={done ? 'img' : undefined} aria-label={done ? t('level.mark.ok') : undefined}>
                    {done ? <Icon name="star" size={14} /> : l.number}
                  </span>
                </span>
                <span className="stop-label">
                  {!open && <span className="sr-only">{t('map.lockedPrefix')} </span>}
                  <strong>{tx(l.title)}</strong>
                  <em>{tx(l.concept)}</em>
                </span>
              </a>
            );
          })}
        </div>
        <aside className="map-side">
          <div className="speech">
            <Sparky mood={finished ? 'cheer' : 'happy'} size={84} />
            <p>
              <Terms
                text={
                  finished
                    ? tx(bt(chapter.ending, band))
                    : nextIndex >= 0
                      ? t('map.nextUp', { title: tx(levels[nextIndex].title), goal: tx(bt(levels[nextIndex].goal, band)) })
                      : tx(chapter.blurb)
                }
              />
            </p>
          </div>
          {advanced && (
            <p className="term-hint">
              <Icon name="book" /> {t('map.termHint.before')} <span className="term-sample">{t('map.termHint.word')}</span>{' '}
              {t('map.termHint.after')}
            </p>
          )}
          {nextIndex >= 0 && (
            <a className="btn btn-primary btn-lg" href={href.level(levels[nextIndex].id)}>
              {progress
                ? t('map.keepGoing')
                : advanced
                  ? t('map.firstShift')
                  : chapter === STORY[0]
                    ? t('map.startStory')
                    : t('map.startChapter', { chapter: tx(chapter.eyebrow) })}{' '}
              <Icon name="play" />
            </a>
          )}
          {!advanced && (
            <nav className="chapter-list" aria-label={t('map.chapters')}>
              {STORY.map((c, ci) => {
                const open = chapterOpen(c, completed, unlockAll);
                const done = c.levels.filter((l) => completed.includes(l.id)).length;
                return (
                  <a
                    key={c.id}
                    href={open ? href.chapter(c.id) : undefined}
                    aria-disabled={!open}
                    aria-current={c.id === chapter.id ? 'page' : undefined}
                    className={`chapter-link ${c.id === chapter.id ? 'is-current' : ''} ${open ? '' : 'is-locked'}`}
                  >
                    <Icon name={done === c.levels.length ? 'star' : open ? 'book' : 'lock'} />
                    <span>
                      <strong>
                        {tx(c.eyebrow)}
                        {!open && ` · ${t('map.locked')}`}
                      </strong>
                      {tx(c.title)} ·{' '}
                      {open
                        ? t('map.doneOf', { done, total: c.levels.length })
                        : t('map.opensAfter', { chapter: tx(STORY[ci - 1].eyebrow) })}
                    </span>
                  </a>
                );
              })}
            </nav>
          )}
          {advanced && (
            <p className="map-note">
              {t('map.advancedNote')}
            </p>
          )}
          <label className="teacher-toggle">
            <input type="checkbox" checked={unlockAll} onChange={(e) => setUnlockAll(e.target.checked)} />
            {t('map.teacherMode')}
          </label>
          <BuilderKeyButton variant="row" />
        </aside>
      </main>
    </div>
  );
}

/** Stands in for the band switch on Advanced Track screens, which always use Architect text. */
export function AdvancedChip() {
  const t = useT();
  return (
    <span className="btn btn-chip advanced-chip" title={t('map.advancedChipTitle')}>
      <Icon name="cap" /> {t('map.advancedChip')}
      <span className="band-grades">{t('home.collegeTag')}</span>
    </span>
  );
}
