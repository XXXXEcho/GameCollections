// 单机页面只暂存尚未送出的事件。联机由服务器裁判记录，无需客户端重复提交。
(() => {
  let flush = () => {};
  window.addEventListener('pagehide', () => flush());
  // 只重试网络错误、限流或服务端故障。保留原始局号和序号供服务器去重。
  const submit = async (body, attempt=0) => {
    try {
      const res = await fetch('/tycoon-events',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true,credentials:'omit',redirect:'error'});
      if (res.ok || (res.status<500 && res.status!==429)) return;
    } catch { /* 短时断网也可重试 */ }
    const delay = [1000,4000,15000,45000][attempt];
    if (delay) setTimeout(()=>submit(body,attempt+1),delay);
  };
  window.tycoonReporter = ({map,practice}) => {
    flush();
    const game = Array.from(crypto.getRandomValues(new Uint8Array(16)), n=>n.toString(16).padStart(2,'0')).join('');
    let seq=0, timer, rows=[];
    const send = () => {
      clearTimeout(timer);
      if(!rows.length) return;
      const body=JSON.stringify({game,map,practice,rows});
      rows=[];
      return submit(body);
    };
    flush=send;
    return row => {
      rows.push({...row,seq:++seq});
      if(rows.length>=16) send();
      else if(rows.length===1) timer=setTimeout(send,500);
    };
  };
})();
