// How a bot plays reversi. Everything is on the board, so there is nothing to keep from it.
// Easy: mostly any move, sometimes the one that turns the most discs (as beginners do). Normal: best() of the game.
import * as C from '../party/core.js';
import { turn, moves, flips, best, move } from './game.js';
export function bot(s, id, level) {
  const st = s.table?.st; if (st?.ph !== 'play' || turn(s) !== id) return null;
  const list = moves(st.cells, st.n, st.side); if (!list.length) return null;
  if (level > 1) return move(s, best(st.cells, st.n, st.side) ?? list[0]);
  const turned = c => flips(st.cells, st.n, c, st.side).length;
  return move(s, C.rand(4) ? C.oneOf(list) : [...list].sort((a, b) => turned(b) - turned(a))[0]);
}
