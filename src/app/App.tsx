import { useState } from 'react';
import { HomePage } from './components/HomePage';
import { EditorPage } from './components/EditorPage';
import { Editor2DPage } from './components/Editor2DPage';

type Route =
  | { name: 'home' }
  | { name: 'editor';   projectName: string }
  | { name: 'editor2d'; projectName: string };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });

  if (route.name === 'editor') {
    return (
      <EditorPage
        projectName={route.projectName}
        onBackHome={() => setRoute({ name: 'home' })}
      />
    );
  }

  if (route.name === 'editor2d') {
    return (
      <Editor2DPage
        projectName={route.projectName}
        onBackHome={() => setRoute({ name: 'home' })}
      />
    );
  }

  return (
    <HomePage
      onEdit={(name) => setRoute({ name: 'editor', projectName: name })}
      onEdit2D={(name) => setRoute({ name: 'editor2d', projectName: name })}
    />
  );
}
