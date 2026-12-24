import React from 'react';
import {CHAPTERS, SCENES, foundPages} from './outpostStory.js';
import {JournalPage} from './OutpostStory.jsx';

/** Every save can read the pages for the stages it has cleared. */
export default function RangerJournal({save}) {
  const pages = foundPages(save.stage), total = SCENES.filter(scene => scene.page).length;
  const next = SCENES.find(scene => scene.page && save.stage <= scene.clear);
  return <section className="os-journal" aria-label="The ranger’s journal">
    <div className="ej-section-title"><h2>The ranger’s journal</h2><p>{pages.length} of {total} pages found.</p></div>
    {CHAPTERS.map((name, index) => {
      const found = pages.filter(scene => scene.chapter === index + 1);
      return found.length > 0 && <div key={name}><h3>Chapter {index + 1}: {name}</h3>{found.map(scene => <JournalPage key={scene.clear} page={scene.page}/>)}</div>;
    })}
    {next && <p className="ej-empty">Clear stage {next.clear} to find the next page.</p>}
  </section>;
}
