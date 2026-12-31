# How the games are put together

One folder per game, with everything about that game in it. Changing one game touches only its folder, and only its tables are
offered the update. `node --test test/modular.test.mjs` checks these rules.

## A game's folder, `docs/<id>/`

| File | What it holds |
| --- | --- |
| `about.js` | Name, line and icon for the start screen (with their Italian), color, suggested players, how a bigger table is handled, version. `side: true` if it runs all evening beside the others and never holds a guest |
| `index.html` | The page. `<html data-game="<id>" style="--felt:…;--deep:…">`; `theme-color` is the color in `about.js` |
| `game.js` | The rules, no DOM: `MIN`, `OPTS`, `start`, … |
| `view.js` | The screens, and the 3D table if there is one |
| `rules.js` | The Rules page with common doubts, `{ en, it }` |
| `it.js` | The Italian of this game's texts, one `English\|Italian` line each. `{}` is anything, `#` a number |
| `style.css` | Only if needed |

Chips, poker and the Flip 7 counter have their own `app.js` instead of the shell. The counter is in `docs/flip7/`, but its page is `docs/index.html`.

## Shared code

`docs/shared/` (list of games, languages, player counts, moving a table, updates, sync, suits, cards, sounds), `docs/party/` (the shell:
rooms, joining, leader, menu, undo), `docs/table/` (hands, piles, teams; for board games two sides in `duel.js`, the board in `board.js` and `board3d.js`), `docs/room3d/` and `docs/tally/`. A game may use these, never
the folder of another game: what two games need goes in shared code. Change shared code only when more than one game needs it,
because then every open table is offered the update.

## Who changes game

Only the leader. A guest seated in a running game is held there (`hold`, `lock`, `guard` in `docs/shared/hop.js`): the start screen, another game
or another table's link lead back to the table, with "Leave this table". It ends when they leave, when the game ends, or when no relay answers.
When the leader moves the table, the guests follow by themselves.

## Update a game

1. Change the files in its folder.
2. Run its tests (`test/`, by the name of the game or of its group) and `node --test test/modular.test.mjs`.
3. `git fetch && node tools/release.mjs`: raises the version of what changed, and nothing else. Run it again if you merge `main` afterwards.
4. Publish to `main`. Never raise versions by hand.

## Add a game

1. Copy the folder of a small one on the shell, such as `docs/likely/`, and change its files. `version` starts at 1; the color must be new.
2. Add its id to `IDS` in `docs/shared/games.js`. The start screen, "Move to another game", player counts and updates follow by themselves.
3. Add its tests, then go on as for an update. Open tables of the other games are not disturbed.

## Tests

`node --test $(find test -name '*.test.mjs')` for the rules. The `*.browser.mjs` files play on simulated phones: they need `docs/` on port 8080
and two Mosquitto brokers with websockets on 9001 and 9002. `test/update.browser.mjs` publishes a release while tables are open.
