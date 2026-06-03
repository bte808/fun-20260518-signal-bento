# Signal Bento

Signal Bento is a tiny browser puzzle about routing one pulse through a snack-sized signal board. Place a few direction turns, press **Run**, collect every bowl, and land at the exit.

## What It Does

- Gives you three compact signal-routing boards.
- Lets you place up, right, down, and left turns directly on the grid.
- Supports one-hand keyboard play for choosing turns, running, hints, reset, and level changes.
- Animates the pulse path so a wrong route is easy to understand.
- Lets you undo the last placed, erased, or hinted turn without switching tools.
- Tracks runs, turns, hints, collected bowls, completion score, and local best score per board.
- Copies a score card after a clean delivery, with board stats, route turns, and the demo link.
- Works as a static site: no account, API key, database, or build step.

## Who It Is For

This is for someone who wants a quick logic snack: a small puzzle to finish during a break, a classroom warm-up for cause-and-effect thinking, or a lightweight example of a no-dependency browser game.

## Live Demo

https://bte808.github.io/fun-20260518-signal-bento/

## Why It Is Useful

Signal Bento turns path planning into immediate feedback. You can see exactly where a decision changes the route, which makes it useful for teaching sequencing, debugging, and simple systems thinking without making players read a rules manual first.

## Why It Is Fun

The whole loop is tactile and short: place one turn, watch the pulse move, adjust, then try for a cleaner score. The **Hint** button keeps every board finishable, so the puzzle stays playful instead of getting stuck.

Completed boards remember their best score in this browser, which gives each tiny route a reason to replay with fewer turns, runs, or hints.

## Inspiration

This project borrows only the broad idea of tiny, readable systems from recent public inspiration:

- GitHub Blog: [The latest on open source games](https://github.blog/open-source/maintainers/the-latest-on-open-source-games/)
- Pok Pok: [New Toy: Code Factory](https://playpokpok.com/new-toy-code-factory/)

No code, artwork, copy, levels, or protected assets were copied from those sources.

## How To Play

1. Pick a level at the top.
2. Choose an arrow turn from the right panel.
3. Tap a grid tile to place the turn.
4. Press **Run** and watch the pulse.
5. Collect every bowl before entering **OUT**.
6. Use **Hint** if you want the next helpful turn.
7. After a clean delivery, use **Copy Score** to share the board, score, stats, and route.

Keyboard play also works: arrow keys select a turn, Backspace or Delete selects erase, Enter or Space runs the pulse, H gives a hint, Z undoes the last turn change, C copies a finished score card, R resets, and N moves to the next board.

## Run Locally

Open `index.html` directly in a browser, or serve the folder locally:

```bash
npm run start
```

Then open:

```text
http://localhost:5173
```

## Verify

Run the no-dependency smoke test:

```bash
npm test
```

The test checks that the static files exist, the browser entry loads `app.js`, the responsive CSS is present, and all three built-in solutions complete successfully.
It also checks the local best-score helper so score persistence keeps matching the three built-in boards.
It also checks the undo control, score-card formatter, keyboard shortcut map, and button shortcut annotations.

## Possible Extensions

- Add a daily seed that generates one extra board.
- Add one new tile type, such as a splitter or one-way gate.
- Add a tiny end-of-board animation for clean deliveries.
