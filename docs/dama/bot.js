// How a bot plays checkers. Everything is on the board, so there is nothing to keep from it.
// Easy: half the time any move, else it only looks at its own move (and the exchange that follows). Normal: a short search.
import * as C from '../party/core.js';
import { turn, legal, think, move, accept, sideOfPiece, isKing } from './game.js';
const NODES = [1500, 900]; // positions looked at, by rules: fast even on a phone
/** Pieces of `side` against the others, a king counting for more. */
const ahead = (b, side) => [...b].reduce((v, p) => { const s = sideOfPiece(p); return s < 0 ? v : v + (s === side ? 1 : -1) * (isKing(p) ? 5 : 3); }, 0) > 0;
export function bot(s, id, level) {
  const st = s.table?.st; if (st?.ph !== 'play' || turn(s) !== id) return null;
  if (st.offer === 1 - st.side && !ahead(st.b, st.side)) { const d = accept(s); if (d) return d; }
  const { moves } = legal(st.b, st.side, st.rules); if (!moves.length) return null;
  const m = level === 1 ? (C.rand(2) ? C.oneOf(moves) : think(st.b, st.side, st.rules, 1, st.hist)) : think(st.b, st.side, st.rules, NODES[st.rules], st.hist);
  return move(s, (m || moves[0]).path);
}
