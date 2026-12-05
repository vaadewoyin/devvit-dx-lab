# Daily Memory Grid

Memorize the five marked cells on the 4×4 grid. The pattern hides after five seconds. Choose **Hide pattern** to start sooner. Select five cells, then choose **Check score**. Each correct cell earns a point. Everyone receives the same pattern for a given UTC date. The server checks the submitted cells and displays a score out of five. If midnight passes during a round, reload to start the new day.

## Play locally

Use Node 24.18.0 with npm. From this directory run:

```sh
npm ci
npm run build
npm run preview:local
```

Open http://127.0.0.1:4173/ and use Ctrl+C to stop the preview. The preview serves the built game page and the same Hono round and scoring routes used by the Devvit server. The Devvit inline post opens the expanded game through the platform SDK. The local preview goes straight to that game. The local preview supports a practice round with no stored identity or score.

Run `npm run test:types`, `npm run lint` and `npm run test:unit` for the local checks.

Based on [Reddit’s React starter](https://github.com/reddit/devvit-template-react/tree/a080d869f96a2500a40dbb353b41f6cd52117d51). See LICENSE for upstream terms.

On Reddit, signed-in players keep their first score for each UTC day in the app installation. Replaying or resending a score returns the accepted value. The daily leaderboard shows five players, with player IDs breaking ties in ascending order. History lists played days within the current seven-day UTC window. Signed-out players and the standalone preview can practice.
