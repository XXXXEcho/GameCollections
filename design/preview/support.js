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
 const tpl=x.cloneNode(true);const src=document.querySelector('[data-dc-script]').textContent;
 const C=new Function('DCLogic',src+';return Component')(DCLogic);const c=new C({});window.__c=c;if(window.__fast){const st=document.createElement('style');st.textContent='canvas{display:none!important}';document.head.append(st)}
 const get=(p,s)=>{p=p.trim();if(p==='true')return true;if(p==='false')return false;return p.split('.').reduce((o,k)=>o==null?undefined:o[k],s)};
 const fill=(t,s)=>t.replace(/\{\{(.*?)\}\}/g,(_,p)=>{const v=get(p,s);if(v===undefined){console.error('HOLE '+p)}return v==null?'':v});
 const keep={};const ren=(n,s,out)=>{
  if(n.nodeType===3){out.appendChild(document.createTextNode(fill(n.data,s)));return}
  if(n.nodeType!==1)return;const t=n.localName;
  const whole=a=>{const m=/^\{\{(.*?)\}\}$/.exec((n.getAttribute(a)||'').trim());return m?get(m[1],s):n.getAttribute(a)};
  if(t==='sc-for'){(whole('list')||[]).forEach((it,i)=>{const q=Object.assign({},s,{[n.getAttribute('as')]:it,$index:i});n.childNodes.forEach(k=>ren(k,q,out))});return}
  if(t==='sc-if'){if(whole('value'))n.childNodes.forEach(k=>ren(k,s,out));return}
  if(n.hasAttribute('ref')&&keep[n.id]){out.appendChild(keep[n.id]);return}
  const e=document.createElementNS(n.namespaceURI,t);
  for(const a of n.attributes){if(a.name==='ref'){const f=whole('ref');keep[n.id]=e;setTimeout(()=>f(e));continue}if(/^on/i.test(a.name)){const f=whole(a.name);e.addEventListener(a.name.slice(2).toLowerCase(),f);continue}e.setAttribute(a.name,fill(a.value,s))}
  n.childNodes.forEach(k=>ren(k,s,e));out.appendChild(e)};
 c.__r=()=>{const f=document.createDocumentFragment(),v=c.renderVals();tpl.childNodes.forEach(k=>ren(k,v,f));x.replaceChildren(f)};
 x.style.display='block';c.__r();c.componentDidMount&&c.componentDidMount();
});
