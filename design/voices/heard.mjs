// 语音识别听到的和台词对一遍。只看字音，同音字、数字写法都算对。
const same = [['3三叁山'], ['4四肆是似自'], ['5五伍午舞无'], ['6六陆溜'], ['7七柒'], ['8八捌吧巴'], ['9九玖久酒'], ['2二贰两俩'], ['勾钩沟够狗购'], ['圈全泉权犬劝'], ['尖间坚肩件见剑奸'], ['对队堆兑'], ['个各歌'], ['老姥'], ['Kk客凯'], ['压鸭呀丫牙'], ['大打达'], ['你妮拟'], ['过锅国郭'], ['炸诈咋渣'], ['弹蛋旦但'], ['钢刚岗缸杠'], ['板版半'], ['连联莲练恋链'], ['顺瞬'], ['子紫字籽'], ['带代待袋戴'], ['花华划哗'], ['头投透'], ['游由油有又友'], ['贡供共公工功攻宫'], ['进近尽劲'], ['还环'], ['抗扛炕'], ['剩胜圣盛'], ['张章长掌'], ['王往汪'], ['小晓笑'], ['一1衣依医'], ['万晚完弯玩'], ['筒桶同童铜痛'], ['索锁所缩'], ['幺腰妖邀'], ['鸡机基击'], ['碰捧'], ['胡湖糊壶虎'], ['摸末莫默'], ['暗按岸'], ['补捕'], ['金今斤'], ['龙笼隆'], ['雀却确'], ['倒到道'], ['抢枪'], ['天添'], ['点典'], ['吃痴']];
const sound = new Map(same.flatMap(([all]) => [...all].map(c => [c, all[0]])));
const plain = text => [...text.replace(/10/g, '十').replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '')].filter(c => !'啊呀哦喽咯啦嘛呢哎唉嗐呜嘿哈耶哇嗯哟喂了'.includes(c)).map(c => sound.get(c) || c);
export function alike(lines, heard) {
  const want = lines.flatMap((line, i) => plain(line).map(c => ({ c, i }))), got = plain(heard);
  // 最长公共子序列，看哪几句里有字没对上
  const n = want.length, m = got.length, best = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let a = n - 1; a >= 0; a--) for (let b = m - 1; b >= 0; b--) best[a][b] = want[a].c === got[b] ? best[a + 1][b + 1] + 1 : Math.max(best[a + 1][b], best[a][b + 1]);
  const miss = new Set();
  let a = 0, b = 0;
  while (a < n) {
    if (b < m && want[a].c === got[b]) [a, b] = [a + 1, b + 1];
    else if (b < m && best[a][b + 1] >= best[a + 1][b]) b++;
    else miss.add(want[a++].i);
  }
  return { miss };
}
