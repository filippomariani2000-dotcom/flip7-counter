# Flip 7 score counter

A static web app (no build step, no server of its own) for scoring live Flip 7 games on iPhone and Android.

- **One phone**: tiles for 2 to 24 players, type each round total.
- **Everyone's phone**: join by QR code, link or 6-character code. Everyone taps their own cards, the scoreboard is live.

Both modes score the original Flip 7, Flip 7: With a Vengeance, and Vengeance in Brutal Mode. The version belongs to
each game (`room.v`); games without it are the original.

`docs/` is the site; serve it over https (GitHub Pages: branch `main`, folder `/docs`).

| File | What it does |
| --- | --- |
| `docs/game.js` | Scoring rules and state, no DOM. Tested by `node --test test/*.mjs` |
| `docs/net.js` | Phone sync: encrypted messages over three free public MQTT relays at once |
| `docs/app.js` | Screens and taps |
| `docs/sw.js` | Offline cache. Bump `C` on every release |

`test/browser/` holds the Playwright runs with eight simulated phones. They need the site on port 8080 and two local
Mosquitto brokers with websockets on ports 9001 and 9002.
`docs/qrcode.js` is [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Fonts: Lilita One and Nunito (SIL OFL).

## Poker table

`docs/poker/` is served at `/poker/`: Texas Hold'em for up to 60 phones, with real or virtual cards. Rules in `docs/poker/game.js`,
cards in `docs/poker/cards.js`, tested by `node --test test/poker/game.test.mjs`. It reuses the sync code of the chips game.

`docs/room3d/` is the optional 3D room shared by poker and 7 e ½: `room.js` draws, `panel.js` connects it to a game,
`three-r180.js` is a trimmed copy of three.js (MIT). `docs/sound.js` makes the sounds.

## Party games

Ride the Bus, Horse race, Most likely to, Impostor, Werewolf and Word on your forehead live in `docs/bus/`, `horses/`, `likely/`, `impostor/`,
`werewolf/` and `forehead/`: `game.js` has the rules (no DOM), `view.js` the screens. `docs/party/` is what they share: `app.js` the shell,
`core.js` table, players, leader and undo, `words.js` the word database (add words there), `prompts.js` the questions, `race3d.js` the 3D race.
Secrets are scrambled, not locked per player: fine among friends, not for money. Tests: `test/party/`.

## Shared by the games

`docs/players.js` holds the suggested number of players of each game, how many packs or special roles a bigger table gets
(the games read it too) and the text of the info button.

`docs/hop.js` moves a table from one game to another, `docs/tally/` is the running tally over many games,
`docs/lang.js` holds the Italian texts (set localStorage `lang` to `check` to log untranslated phrases).

## Poker chips

The site opens on a choice between the two games. `docs/chips/` is served at `/chips/`: up to 60 phones trade chips, the leader ends the game.
It shares no code or data with the counter. Rules are in `docs/chips/game.js`, tested by `node --test test/chips/game.test.mjs`.

7 e ½ with cards on the phones is a mode of this game, in the same room: rules in `docs/chips/sette.js`, screens in `virtual.js`,
cards drawn in `carte.js`, tested by `test/chips/sette.test.mjs` and `test/chips/sette.browser.mjs`.

## Flip 7 with virtual cards

`docs/flip/` is served at `/flip/`: the original Flip 7, With a Vengeance and Brutal Mode for up to 60 phones, on the shell of the party
games (`docs/party/`). Rules in `game.js` after the official rulebooks and FAQs, points counted by `docs/game.js`, our own cards in `cards.js`.
Tested by `node --test test/flip/game.test.mjs` and, with whole games on four phones, `node test/flip/browser.mjs`.

## Table games

`docs/scopa/`, `briscola/`, `scala/`, `ruba/`, `battleship/`, `dice/` and `memory/` run on the shell of the party games. `docs/table/` holds
what they share: sealed hands, the Italian pack, teams, the leader playing for somebody who is away, and one file of Italian words per game
(`docs/table/it/`). Tests: `node --test test/table/*.test.mjs` and, on simulated phones, `test/table/*.browser.mjs`.
