// 棋盘上的进度为 0（起飞点）到 56（终点）。只在公共跑道上相撞。
export function ringIndex(color, progress) {
  return (13 * color + 2 + progress) % 52;
}

export function flightPath(progress, steps) {
  if (progress >= 56) return null;
  if (progress < 0) return steps === 6 ? { stops: [0], fly: false } : null;
  const landing = Math.min(56, progress + steps);
  const stops = [landing];
  if (landing < 50 && landing % 4 === 2 && landing !== 18) stops.push(landing + 4);
  const fly = stops.at(-1) === 18;
  if (fly) stops.push(30);
  return { stops, fly };
}
