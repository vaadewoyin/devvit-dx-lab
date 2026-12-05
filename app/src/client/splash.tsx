import './index.css';
import { createRoot } from 'react-dom/client';
import { requestExpandedMode } from '@devvit/web/client';

createRoot(document.getElementById('root')!).render(
  <main>
    <h1>Daily Memory Grid</h1>
    <p>Memorize five cells. Rebuild the pattern from memory.</p>
    <button onClick={(event) => requestExpandedMode(event.nativeEvent, 'game')}>
      Play today's grid
    </button>
  </main>
);
