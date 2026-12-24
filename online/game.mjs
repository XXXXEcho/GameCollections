import { randomInt } from 'node:crypto';
import { flightPath, ringIndex } from '../design/src/flight.mjs';

export function newGame() {
  return {
    turn: randomInt(4), dice: null, sixes: 0, last: null, winner: null,
    planes: Array.from({ length: 4 }, () => [-1, -1, -1, -1]),
    options: []
  };
}

function collisions(game, stops) {
  const hits = [];
  for (const stop of stops) {
    if (stop <= 0 || stop > 50) continue;
    game.planes.forEach((fleet, seat) => {
      if (seat === game.turn) return;
      fleet.forEach((progress, plane) => {
        if (progress > 0 && progress <= 50 &&
            ringIndex(seat, progress) === ringIndex(game.turn, stop)) {
          hits.push({ seat, plane });
        }
      });
    });
  }
  return hits;
}

export function moves(game) {
  const { turn, dice, planes } = game;
  const options = [];
  planes[turn].forEach((progress, plane, fleet) => {
    // 停机坪里的飞机等价，保留一架起飞选项。
    if (progress < 0 && plane !== fleet.indexOf(-1)) return;
    const path = flightPath(progress, dice);
    if (!path) return;
    if (progress + dice > 56) path.stops.push(56 - (progress + dice - 56));
    options.push({ plane, end: path.stops.at(-1), ...path, hits: collisions(game, path.stops) });
  });
  return options;
}

function finishTurn(game, move, reason) {
  const { turn, dice } = game;
  game.last = { seat: turn, dice, move, reason };
  game.dice = null;
  game.options = [];
  if (game.planes[turn].every(p => p === 56)) {
    game.winner = turn;
  } else if (dice !== 6 || game.sixes === 3) {
    game.turn = (turn + 1) % 4;
    game.sixes = 0;
  }
}

export function movePlane(game, index) {
  const move = game.options[index];
  if (!Number.isInteger(index) || !move) throw new Error('请选择可走的飞机');
  game.planes[game.turn][move.plane] = move.end;
  for (const { seat, plane } of move.hits) game.planes[seat][plane] = -1;
  finishTurn(game, move, '');
}

export function roll(game, value = randomInt(1, 7)) {
  game.dice = value;
  if (game.dice === 6 && ++game.sixes === 3) {
    return finishTurn(game, null, '连续第三个 6，结束回合');
  }
  game.options = moves(game);
  if (!game.options.length) finishTurn(game, null, '需要 6 点起飞');
  else if (game.options.length === 1) movePlane(game, 0);
}

// AI 和超时代走只比较本次掷骰产生的合法走法。
function moveScore(game, move) {
  const from = game.planes[game.turn][move.plane];
  if (move.end === 0) return 13;
  let score = move.end - from + move.end / 60;
  if (move.end === 56) score += 30;
  else if (from <= 50 && move.end > 50) score += 6;
  for (const hit of move.hits) score += 10 + game.planes[hit.seat][hit.plane] / 2;
  return score;
}

export function autoMove(game) {
  if (!game.dice) roll(game);
  if (!game.dice) return;
  const best = game.options.reduce((a, b) => moveScore(game, b) > moveScore(game, a) ? b : a);
  movePlane(game, game.options.indexOf(best));
}
