# The System

A free, private, no-ads self-improvement app that turns real life into a role-playing game.
Daily quests, eight stats, levels 1 to 100, ranks E to S. All data stays on your phone.

The full plan is in [docs/DESIGN.md](docs/DESIGN.md).

## Use it on iPhone

1. Open the app's GitHub Pages link in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the Home Screen. It runs full-screen and works offline.

Save a backup now and then from **System > Backup**. Deleting the Home Screen app deletes its data.

## Run it on a computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install     # once, downloads the libraries
npm run dev     # starts the app at http://localhost:5173 and reloads as you edit
npm test        # runs the game-rule tests
npm run build   # makes the final app in dist/
```

## Where things live

| Folder | What's in it |
| --- | --- |
| `src/game/` | The rules: XP, levels, ranks, quest picking, streaks. No screens, just logic. Tests are in `__tests__/`. |
| `src/data/` | The quest pool and the list of states. Edit `questPool.ts` to add quests. |
| `src/state/` | Saving/loading (`storage.ts`) and every action that changes your save (`actions.ts`). |
| `src/screens/` | One file per screen: Awakening, Home, Quests, Stats, Settings, Check-in. |
| `src/components/` | Pieces used by several screens: panels, the body diagram, icons. |
| `src/theme.css` | All the System Blue colors and the glowing panel look. |
| `pwa/sw.js` | The service worker that makes the app work offline. |
| `.github/workflows/deploy.yml` | Publishes to GitHub Pages when `main` changes. |

## Built with

React, TypeScript and Vite. Fonts: Orbitron and Rajdhani (Open Font License), bundled so they work offline.
