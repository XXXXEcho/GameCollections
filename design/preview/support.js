// 网址带 ?tick 时用普通计时器推动动画，预览窗口没显示时也能截图
if(location.search.includes('tick'))window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),16);
// 网址带 ?fast 时用假时钟跳过绘制，快速自动对局，只用于测试
if(location.search.includes('fast')){window.__fast=1;let T=0;const q=[],mc=new MessageChannel();mc.port1.onmessage=()=>{const f=q.splice(0);T+=48;f.forEach(g=>g(T))};window.requestAnimationFrame=f=>{q.push(f);if(q.length===1)mc.port2.postMessage(0);return 1};window.__err=[];addEventListener('error',e=>window.__err.push(e.message));addEventListener('unhandledrejection',e=>window.__err.push('rej '+(e.reason&&e.reason.stack||e.reason)))}
// 本地预览用的极简运行时，只用于截图检查
class DCLogic{constructor(p){this.props=p||{};this.state={}}setState(s){this.state=Object.assign({},this.state,typeof s==='function'?s(this.state):s);this.__r&&this.__r()}forceUpdate(){this.__r&&this.__r()}}
window.DCLogic=DCLogic;
addEventListener('DOMContentLoaded',()=>{
 const x=document.querySelector('x-dc'),h=x.querySelector('helmet');
 if(h){[...h.children].forEach(c=>document.head.appendChild(c));h.remove()}
 const tpl=x.cloneNode(true);if(x.hasAttribute('patch'))x.replaceChildren();const src=document.querySelector('[data-dc-script]').textContent;
 const C=new Function('DCLogic',src+';return Component')(DCLogic);const c=new C({});window.__c=c;if(window.__fast){const st=document.createElement('style');st.textContent='canvas{display:none!important}';document.head.append(st)}
 const get=(p,s)=>{p=p.trim();if(p==='true')return true;if(p==='false')return false;return p.split('.').reduce((o,k)=>o==null?undefined:o[k],s)};
 const fill=(t,s)=>t.replace(/\{\{(.*?)\}\}/g,(_,p)=>{const v=get(p,s);if(v===undefined){console.error('HOLE '+p)}return v==null?'':v});
 // <x-dc patch>：只改变了的地方，没变的元素原样留着，动画不重播、滚动不跳、按到一半的按钮不丢。不写就照旧整页重搭
 const patch=x.hasAttribute('patch');
 const keep={};const ren=(n,s,out)=>{
  if(n.nodeType===3){const d=document.createTextNode(fill(n.data,s));d.__t=n;out.appendChild(d);return}
  if(n.nodeType!==1)return;const t=n.localName;
  const whole=a=>{const m=/^\{\{(.*?)\}\}$/.exec((n.getAttribute(a)||'').trim());return m?get(m[1],s):n.getAttribute(a)};
  if(t==='sc-for'){(whole('list')||[]).forEach((it,i)=>{const q=Object.assign({},s,{[n.getAttribute('as')]:it,$index:i});n.childNodes.forEach(k=>ren(k,q,out))});return}
  if(t==='sc-if'){if(whole('value'))n.childNodes.forEach(k=>ren(k,s,out));return}
  if(n.hasAttribute('ref')&&keep[n.id]){if(patch){const h=document.createElement('i');h.__t=n;h.__keep=keep[n.id];h.setAttribute('data-keep','');out.appendChild(h)}else out.appendChild(keep[n.id]);return}
  const e=document.createElementNS(n.namespaceURI,t);e.__t=n;
  for(const a of n.attributes){if(a.name==='ref'){const f=whole('ref');keep[n.id]=e;setTimeout(()=>f(e));continue}if(/^on/i.test(a.name)){const f=whole(a.name),k=a.name.slice(2).toLowerCase();if(patch){(e.__on||(e.__on={}))[k]=f;e.addEventListener(k,v=>{const g=e.__on[k];g&&g.call(e,v)})}else e.addEventListener(k,f);continue}e.setAttribute(a.name,fill(a.value,s))}
  n.childNodes.forEach(k=>ren(k,s,e));out.appendChild(e)};
 // 新搭的一份和页面上的对着看：同一处模板来的就沿用旧元素，只改属性和字；多出来的插进去，没了的拿掉
 const real=b=>{if(b.__keep)return b.__keep;if(b.querySelectorAll)b.querySelectorAll('[data-keep]').forEach(h=>h.replaceWith(h.__keep));return b};
 const morph=(box,f)=>{const O=[...box.childNodes];let i=0;for(const b of [...f.childNodes]){let j=i;while(j<O.length&&O[j].__t!==b.__t)j++;if(j===O.length){box.insertBefore(real(b),O[i]||null);continue}
  for(;i<j;i++)O[i].remove();const a=O[i++];if(b.__keep)continue;if(a.nodeType===3){if(a.data!==b.data)a.data=b.data;continue}
  for(const q of b.attributes)if(a.getAttribute(q.name)!==q.value)a.setAttribute(q.name,q.value);for(const q of [...a.attributes])if(!b.hasAttribute(q.name))a.removeAttribute(q.name);a.__on&&Object.assign(a.__on,b.__on);morph(a,b)}
  for(;i<O.length;i++)O[i].remove()};
 // 网址带 ?check 时，每次更新后和整页重搭的结果逐字对照，只用于测试
 const same=location.search.includes('check')&&(v=>{const f=document.createElement('div');tpl.childNodes.forEach(k=>ren(k,v,f));const now=x.cloneNode(true),K=Object.values(keep),A=[...x.querySelectorAll('*')],B=[...now.querySelectorAll('*')];A.forEach((e,i)=>{if(K.includes(e)){const h=document.createElement('i');h.setAttribute('data-keep','');B[i].replaceWith(h)}});const p=now.innerHTML,q=f.innerHTML;window.__same=window.__same||{n:0,bad:0};window.__same.n++;if(p!==q){let i=0;while(p[i]===q[i])i++;window.__same.bad++;window.__same.at=[p.slice(Math.max(0,i-60),i+80),q.slice(Math.max(0,i-60),i+80)]}});
 c.__r=()=>{const f=document.createDocumentFragment(),v=c.renderVals();tpl.childNodes.forEach(k=>ren(k,v,f));if(patch){morph(x,f);if(same)same(v)}else x.replaceChildren(f)};
 x.style.display='block';c.__r();c.componentDidMount&&c.componentDidMount();
});
