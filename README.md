# Snake

A simple browser Snake game with an English UI. No build step — open the HTML file or serve the folder.

## How to play

- Eat the orange food to grow and raise your score.
- Hitting a wall or yourself ends the game.
- Best score is saved in your browser (`localStorage`).

### Controls

| Action | Keyboard | On-screen |
|--------|----------|-----------|
| Move | Arrow keys or WASD | D-pad buttons |
| Pause / Resume | Space | Pause button |
| Start / Restart | Enter (after game over) | Start / Restart |

## Run locally

**Option 1 — open the file**

1. Open `index.html` in your browser (double-click or drag into a window).

**Option 2 — local static server**

From this folder:

```bash
npx serve .
```

Then open the URL shown in the terminal (usually `http://localhost:3000`).

## Files

- `index.html` — page shell, score, canvas, controls
- `styles.css` — layout and high-contrast styling
- `game.js` — game loop, input, scoring
