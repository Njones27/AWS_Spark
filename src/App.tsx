import { KeyNotice } from './components/BuilderKey';
import { ADVANCED } from './data/advanced';
import { CHAPTER_2 } from './data/chapter2';
import { CHAPTER_1 } from './data/levels';
import { Home } from './screens/Home';
import { LevelMap } from './screens/LevelMap';
import { LevelPlay } from './screens/LevelPlay';
import { Playground } from './screens/Playground';
import { Privacy } from './screens/Privacy';
import { StyleGuide } from './screens/StyleGuide';
import { English } from './i18n/English';
import { useRoute, type Route } from './router';

export function App() {
  const route = useRoute();
  return (
    <>
      {/* Every screen follows the Language menu. The style guide is a page for us, and the privacy notice is a legal
          text that needs a checked translation, so both stay English for now. */}
      {route.name === 'styleguide' || route.name === 'privacy' ? (
        <English>
          <Screen route={route} />
        </English>
      ) : (
        <Screen route={route} />
      )}
      <KeyNotice route={route.name} />
    </>
  );
}

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'map':
      return <LevelMap chapter={route.chapter === 'ch2' ? CHAPTER_2 : CHAPTER_1} />;
    case 'advanced':
      return <LevelMap chapter={ADVANCED} />;
    case 'level':
      return <LevelPlay id={route.id} />;
    case 'playground':
      return <Playground share={route.share} shareId={route.shareId} />;
    case 'styleguide':
      return <StyleGuide />;
    case 'privacy':
      return <Privacy />;
    default:
      return <Home />;
  }
}
