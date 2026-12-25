import { randomInt } from 'node:crypto';
import { maps, defaultMap, flightPath, ringIndex } from './maps.mjs';

export function newGame(map = defaultMap) {
  return {
    map,
    turn: randomInt(4), dice: null, sixes: 0, last: null, winner: null,
    misses: [0, 0, 0, 0],
    planes: Array.from({ length: 4 }, () => [-1, -1, -1, -1]),
    options: []
  };
}

function collisions(game, stops) {
  const map = maps[game.map];
  const hits = [];
  for (const stop of stops) {
    if (stop <= 0 || stop > map.entry) continue;
    game.planes.forEach((fleet, seat) => {
      if (seat === game.turn) return;
      fleet.forEach((progress, plane) => {
        if (progress > 0 && progress <= map.entry &&
            ringIndex(map, seat, progress) === ringIndex(map, game.turn, stop)) {
          hits.push({ seat, plane });
        }
      });
    });
  }
  return hits;
}

export function moves(game) {
  const { turn, dice, planes } = game;
  const map = maps[game.map];
  const options = [];
  planes[turn].forEach((progress, plane, fleet) => {
    // 停在同一处的飞机等价，只留一架作选项。
    if (plane !== fleet.indexOf(progress)) return;
    const path = flightPath(map, progress, dice);
    if (!path) return;
    if (progress + dice > map.home) path.stops.push(2 * map.home - progress - dice);
    options.push({ plane, end: path.stops.at(-1), ...path, hits: collisions(game, path.stops) });
  });
  return options;
}

function finishTurn(game, move, reason) {
  const { turn, dice } = game;
  game.last = { seat: turn, dice, move, reason };
  game.dice = null;
  game.options = [];
  if (game.planes[turn].every(p => p === maps[game.map].home)) {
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

// 没有飞机在外面、连续三次没掷到 6，下一次必定是 6，四家同一规则。
export const maxMisses = 3;
const grounded = game => game.planes[game.turn].every(p => p < 0 || p === maps[game.map].home);

function throwValue(game) {
  return grounded(game) && game.misses[game.turn] >= maxMisses ? 6 : randomInt(1, 7);
}

export function roll(game, value = throwValue(game)) {
  game.dice = value;
  if (value === 6 || !grounded(game)) game.misses[game.turn] = 0;
  else game.misses[game.turn]++;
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
  const { entry, home } = maps[game.map];
  if (move.end === 0) return 13;
  let score = move.end - from + move.end / 60;
  if (move.end === home) score += 30;
  else if (from <= entry && move.end > entry) score += 6;
  for (const hit of move.hits) score += 10 + game.planes[hit.seat][hit.plane] / 2;
  return score;
}

export function autoMove(game) {
  if (!game.dice) roll(game);
  if (!game.dice) return;
  const best = game.options.reduce((a, b) => moveScore(game, b) > moveScore(game, a) ? b : a);
  movePlane(game, game.options.indexOf(best));
}
