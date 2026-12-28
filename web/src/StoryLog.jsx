import React from 'react';
import {CHAPTERS, SCENES, readScenes} from './worldStory.js';
import {StoryLines} from './WorldStory.jsx';

/** Every save can read the scenes for the stages it has cleared. */
export default function StoryLog({save}) {
  const read = readScenes(save.stage), next = SCENES[read.length];
  return <section className="os-journal" aria-label="The story so far">
    <div className="ej-section-title"><h2>The story so far</h2><p>{read.length} of {SCENES.length} scenes. Choose one to read it again.</p></div>
    {CHAPTERS.map((name, index) => {
      const scenes = read.filter(scene => scene.chapter === index + 1);
      return scenes.length > 0 && <div key={name}><h3>Chapter {index + 1}: {name}</h3>{scenes.map(scene => <details key={scene.clear}>
        <summary>{scene.title}<small>{scene.clear ? 'Stage ' + scene.clear : 'The beginning'}</small></summary>
        <StoryLines lines={scene.lines}/>
      </details>)}</div>;
    })}
    <p className="ej-empty">{next ? `Clear stage ${next.clear} to read the next scene.` : 'You’ve read every scene so far.'}</p>
  </section>;
}
