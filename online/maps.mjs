// 飞行棋地图：路线、航线和格子位置都在这里，规则和画面共用一份。
// 棋盘是 n × n 的方格。path 从上边正中往右下走（R 右、D 下），走完四分之一圈，其余三份转直角得到。
// 每圈格数除以 4 余 1，四色才能轮流排开，所以四分之一只能是 9、13、17 格。
// 坐标以格为单位，只写右上角那一家：yard 机场 [x, y, 宽, 高]，pads 停机位，start 起飞点。
const layouts = {
  island: {
    name: '海岛', note: '经典路线，52 格', n: 14, path: 'RRRDDDDRRRDDD', jumps: [[18, 30]],
    yard: [11.12, 1.14, 2.8, 2.78], start: [11.62, .52],
    pads: [[11.87, 1.88], [13.17, 1.88], [11.87, 3.18], [13.17, 3.18]]
  },
  night: {
    name: '夜航', note: '环城跑道，两条航线', n: 14, path: 'RRRRRRDDDDDDD', jumps: [[14, 26], [34, 46]],
    yard: [9.05, 2.3, 2.9, 2.9], start: [10.5, 1.62],
    pads: [[9.83, 3.08], [11.17, 3.08], [9.83, 4.42], [11.17, 4.42]]
  },
  candy: {
    name: '奶油', note: '快局，36 格，格子最大', n: 10, path: 'RDDDRRRDD', jumps: [[10, 18]],
    yard: [7.12, .08, 2.8, 2.8], start: [7.6, 2.4],
    pads: [[8.2, .72], [9.32, .72], [9.32, 1.84], [8.42, 1.8]]
  },
  wood: {
    name: '木头', note: '菱形山路，52 格', n: 14, path: 'RDRDRDRDRDRDD', jumps: [[18, 30]],
    yard: [11.12, .08, 2.8, 2.8], start: [10.45, .95],
    pads: [[11.87, .83], [13.17, .83], [11.87, 2.13], [13.17, 2.13]]
  }
};

// 进度：0 起飞点，1 到 entry 在公共跑道，之后是终点道，home 是终点。
export const maps = Object.fromEntries(Object.entries(layouts).map(([key, map]) => {
  const quarter = map.path.length;
  const entry = quarter * 4 - 2;
  const lane = map.n / 2 - 2;
  return [key, { ...map, key, quarter, entry, lane, home: entry + lane + 1 }];
}));
export const defaultMap = 'island';

export function ringIndex(map, seat, progress) {
  return (map.quarter * seat + 2 + progress) % (map.quarter * 4);
}

export function flightPath(map, progress, steps) {
  if (progress >= map.home) return null;
  if (progress < 0) return steps === 6 ? { stops: [0], fly: false } : null;
  const landing = Math.min(map.home, progress + steps);
  const stops = [landing];
  const jump = at => map.jumps.find(([from]) => from === at);
  // 落在自己颜色的格子再跳 4 格；落在航线起点直接飞过去。
  if (landing < map.entry && landing % 4 === 2 && !jump(landing)) stops.push(landing + 4);
  const line = jump(stops.at(-1));
  if (line) stops.push(line[1]);
  return { stops, fly: !!line };
}

// 某一家某个进度在棋盘上的格心。spin 把整张棋盘转几个直角。
export function placer(map, spin = 0) {
  const turn = ([x, y], times) => {
    for (let i = 0; i < times; i++) [x, y] = [map.n - y, x];
    return [x, y];
  };
  const cells = [];
  let x = map.n / 2, y = 0;
  for (const step of map.path) {
    cells.push([x + .5, y + .5]);
    if (step === 'R') x++;
    else y++;
  }
  const ring = [0, 1, 2, 3].flatMap(k => cells.map(cell => turn(cell, k + spin)));
  const own = (point, seat) => turn(point, seat + spin);
  const middle = map.n / 2 + .5;
  return {
    ring,
    own,
    at(seat, progress, plane = 0) {
      if (progress < 0) return own(map.pads[plane], seat);
      if (progress === 0) return own(map.start, seat);
      if (progress <= map.entry) return ring[ringIndex(map, seat, progress)];
      return own([middle, progress - map.entry + .5], seat);
    }
  };
}
