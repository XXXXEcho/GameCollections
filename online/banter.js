// 牌桌上的互动：说话、大表情、送东西。页面、服务器和录音脚本共用这一份。
// 掼蛋是两人搭档，话不能变成暗号：不说自己牌好牌坏，不叫搭档出什么。加新话时也守住这条。
// 每句五种说法，顺序和 seats.js 的 PEOPLE 一致：你、小林、大伟、老陈、小橘。
export const talks = {
  hello: { mood: 'glad', say: ['大家好，开打开打', '嗨，大家好呀', '来来来，开整', '各位，慢慢打', '我来啦，喵'] },
  hurry: { mood: 'think', say: ['快点出呀，等半天了', '快出呀，花都谢啦', '磨叽啥呢，快出', '年轻人，莫想太久', '快点嘛，快点嘛'] },
  nice: { mood: 'glad', say: ['打得漂亮', '哇，打得真好', '好，打得硬', '嗯，有点水平', '厉害厉害'] },
  mate: { mood: 'smug', say: ['稳住，我们能赢', '加油，我们可以的', '别怕，有我呢', '沉住气，还有得打', '冲呀，我们最棒'] },
  thanks: { mood: 'glad', say: ['谢啦', '谢谢你呀', '谢了兄弟', '多谢多谢', '谢谢，么么哒'] },
  sorry: { mood: 'sad', say: ['我的错，没打好', '对不起嘛，打错了', '怪我怪我', '老了，眼花了', '人家不是故意的'] },
  think: { mood: 'think', say: ['让我想想', '等一下下，我想想', '别催，我琢磨琢磨', '不急，容我想想', '嗯，让我算一算'] },
  taunt: { mood: 'smug', say: ['就这？', '就这点本事呀', '就这？不够看', '还嫩了点', '略略略，打不过我'] },
  wow: { mood: 'shock', say: ['这都有？', '不会吧，这也有', '好家伙，藏这么深', '哟，藏得挺深', '哇，你开挂啦'] },
  laugh: { mood: 'glad', say: ['哈哈哈', '嘻嘻嘻', '哈哈哈，痛快', '呵呵呵', '嘿嘿嘿'] },
  peace: { mood: 'calm', say: ['别吵啦，打牌打牌', '好啦好啦，不吵啦', '都消停点，打牌', '和气生财嘛', '不许吵架哦'] },
  again: { mood: 'smug', say: ['再来一副', '再来一局嘛', '不服，再来', '再陪你们玩一副', '还要玩，还要玩'] }
};
// 收到东西时的反应，不在菜单里
export const replies = {
  flower: { mood: 'glad', say: ['这花真好看', '哇，送我的吗', '嘿，还给我送花', '有心了', '好香呀'] },
  tea: { mood: 'glad', say: ['好茶', '谢谢，正好渴了', '痛快，再来一杯', '嗯，好茶', '烫烫烫'] },
  egg: { mood: 'sad', say: ['谁扔的鸡蛋', '哎呀，我的头发', '谁，谁扔的', '没大没小', '哇，粘粘的'] },
  slipper: { mood: 'shock', say: ['哎哟，我的头', '好痛呀', '哎，敢打我', '哎哟，我这老骨头', '喵，痛痛痛'] },
  cracker: { mood: 'shock', say: ['吓我一跳', '呀，别炸我', '好大的动静', '热闹，热闹', '好响好响'] }
};
export const gifts = { flower: '送花', like: '点赞', tea: '敬茶', egg: '鸡蛋', slipper: '拖鞋', cracker: '鞭炮' };
export const faces = { glad: '开心', smug: '得意', shock: '惊呆', sad: '委屈', think: '琢磨' };
export const kindly = ['flower', 'like', 'tea'];
// 说一句隔 3 秒，送东西隔 1.2 秒
export const pause = { say: 3000, face: 3000, gift: 1200 };
export const valid = ({ type, what } = {}) => typeof what === 'string' && Object.hasOwn({ say: talks, face: faces, gift: gifts }[type] || {}, what);

// 人机收到东西怎么回：先出一声，凶的话可能扔回来。脾气按人分：大伟爱还手，老陈稳重，小橘最闹
const temper = [.3, .25, .6, .1, .75];
export function answer(face, what, luck = Math.random) {
  const out = [];
  if (what === 'like') out.push({ type: 'say', what: 'thanks', wait: 700 });
  else out.push({ type: 'say', what, wait: 350 });
  if (!kindly.includes(what) && luck() < temper[face]) out.push({ type: 'gift', what: luck() < .5 ? 'egg' : 'slipper', wait: 1900 });
  else if (kindly.includes(what) && luck() < .4) out.push({ type: 'gift', what: luck() < .5 ? 'like' : 'flower', wait: 2100 });
  return out;
}
export const wording = (what, person) => (talks[what] || replies[what]).say[person];
