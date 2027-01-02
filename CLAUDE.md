# Map for whoever changes this repository

Static site in `docs/` (GitHub Pages, branch `main`). No build, no package.json, no server: phones sync through public MQTT relays.
[GAMES.md](GAMES.md) has the detail on game folders, bots and releases. Keep this map short and fix it when it stops being true.

## Which kind of game

| Kind | Games | Screens and logic to open |
| --- | --- | --- |
| Shell (most games) | every `docs/<id>/` with a `game.js`, except chips, poker and flip7 | `<id>/game.js` rules, `<id>/view.js` screens; shell `party/app.js`, table and undo `party/core.js` |
| Own app | `chips` (7 e ½: `sette.js`, `virtual.js`), `poker`, `flip7` (page is `docs/index.html`) | `<id>/app.js`; a change to the shell does **not** reach them |
| Not games | `tally/` running tally, `elsewhere/` QR pages for outside games (`list.js`), `start.js` start screen | |

Shared by families (change once, check each user):

| Shared | Used by |
| --- | --- |
| `table/tricks*.js` (`tricks.css`) | tressette, maraffone |
| `table/take.js`, `takeview.js` | scopa, ruba |
| `table/duel.js`, `board.js`, `board3d.js` | dama, reversi (`board.js` also battleship, memory) |
| `table/common.js`, `view.js` | card and board table games (hands, piles, seats, teams, score table) |
| `party/cards.js`, `words.js`, `dares.js` | French cards, word lists, no-alcohol dares |

## Which file for which change

| Change | Where |
| --- | --- |
| Name, color, tile, player counts, version | `<id>/about.js`; list of games `shared/games.js` |
| A game's words / rules page | `<id>/it.js` (`English\|Italian`) / `<id>/rules.js` (`en` and `it`, same shape, at least 6 doubts) |
| Words of the shell or used by many games | `shared/lang.js` |
| Record lines and the cards behind them | `line` and `why` in `<id>/view.js`; poker `why.js`, chips `why.js` |
| Menu, lobby, joining, invite, leader | `party/app.js`; also `chips/app.js`, `poker/app.js`, `flip7/app.js` |
| Moving a table, holding guests | `shared/hop.js`; updates mid-game `shared/update.js`; sync `shared/net.js` |
| Bots | `<id>/bot.js`, `shared/bots.js` |
| Layout and sizes | `<id>/style.css`; shared at the end of `party/style.css` and `shared/base.css`; chips and poker keep copies in their own css |
| 3D room | `room3d/room.js` (a game needs an entry in `LOOKS`, or 3D falls back to flat), `room3d/panel.js`, `room3d/clear.js` (keeps labels and chips off the cards; check with `test/covered.browser.mjs`); own scenes: `battleship/sea3d.js`, `horses/race3d.js`, `drinks/podium3d.js`, `code/board3d.js`, `table/board3d.js` |
| Sounds, suit symbols, Italian card pictures | `shared/sound.js`, `suits.js`, `italian.js` |

A shell `view.js` exports an object: `title, emblem, about, how, head(x), body(x), bar(x), act`, and as needed
`note, line, why, hear, final, hud, three, once`. `game.js` exports `MIN, OPTS, start(s)` and its moves, each returning the new
document (`C.change`) or null. State: one `table` document (`s.table.st`) plus one per player (`put` = answer to the open question).

`room3d/three-r180.js` and `shared/qrcode.js` are third-party and large: do not read them.

## Rules for every game

- Every text in English and Italian. Show suit symbols (`[coins]` etc.), never suit names.
- Its own main color. A suggested player count, no hard limit where possible, and a note on how a bigger table is handled.
- A Rules page with common doubts, matching what the code does. The record shows cards and a short why.
- Undo for misclicks. Bots (easy, normal) where they make sense. The leader can hand over and push updates without losing state.
- Collected cards show as a pile per player or team, in 2D and 3D; each round ends with a score table listing each item.
- 3D is optional. Each phone keeps one character in every game; a player who is out gets a KO face and falls on the table.
- Simple screens, few controls. No vibration. Hidden cards stay hidden; dealing is fair.
- No lookalikes of modern published games: traditional games with their real rules, or link to the official version (`elsewhere/`).
- `shelved/` is kept code that is not served or tested; leave it unless asked ([shelved/README.md](shelved/README.md)).

## Test

Run the tests of what changed, plus `test/modular.test.mjs`. Rules tests are `test/<group>/<id>.test.mjs` (groups: `table`,
`party`, `chips`, `poker`, `flip`, `crowd`, `prompts`, `drinks`, `tally`), bots `test/bots/<id>.test.mjs`.
Shared code changed: run all, `node --test $(find test -name '*.test.mjs')` (about 3 minutes).

Browser runs (simulated phones, screenshots in `/tmp/shots`): `test/<group>/<id>.browser.mjs` or `test/<group>/browser.mjs`.
Across games: `test/record.browser.mjs`, `test/rules/browser.mjs`, `test/update.browser.mjs`. Setup, from the repository root:

```sh
which mosquitto || apt-get install -y mosquitto   # apt-get update first if it is not found
mkdir -p /tmp/shots /tmp/mq
for p in 9001 9002; do printf 'listener %s\nprotocol websockets\nallow_anonymous true\n' $p > /tmp/mq/$p.conf; mosquitto -c /tmp/mq/$p.conf -d; done
python3 -m http.server 8080 -d docs >/tmp/mq/http.log 2>&1 &
```

Check new screens at 320x568, 390x664, 844x390, 768x1024 and 1280x800, in Italian too.

## Release

`git fetch && node tools/release.mjs` (again after merging `main`), then publish to `main`. Never raise versions by hand.
Changes outside `docs/` need no release.
