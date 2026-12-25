// 三款牌类的规则写在 design/src/，拼成模块：网页用 /logic.js，联机时服务器自己也跑一份。
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../design/src/' + name + '.js', import.meta.url), 'utf8');
const parts = { Mahjong: ['face', 'seats', 'mj'], Guandan: ['cards', 'seats', 'gd'], Bluff: ['cards', 'bluff'] };

export function source() {
  return 'class Logic {\n  constructor(props) { this.props = props; this.state = {}; }\n' +
    "  setState(next) { this.state = { ...this.state, ...(typeof next === 'function' ? next(this.state) : next) }; this.changed?.(); }\n}\n" +
    Object.entries(parts).map(([name, files]) => 'export class ' + name + ' extends Logic {\n' + files.map(read).join('\n') + '\n}\n').join('');
}
// 测试时可以换掉计时器，让牌局跑快些
export const load = (timer = setTimeout) => new Function('setTimeout', source().replaceAll('export class', 'class') + '\nreturn { Mahjong, Guandan, Bluff };')(timer);
