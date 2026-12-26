/* Code boxes: Run, Watch it run, Reset. */
{
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let w=null,seq=0,isReady=false;const wait=new Map();
function boot(){isReady=false;w=new Worker('py-worker.js');
  w.onmessage=({data:d})=>{if(d.ready){isReady=true;return}
    if(d.fatal){for(const j of wait.values()){clearTimeout(j.timer);j.done({out:'',err:'Python could not load: '+d.fatal,steps:[]})}wait.clear();w=null;return}
    if(d.started){const j=wait.get(d.started);if(j)j.timer=setTimeout(()=>{w.terminate();w=null;wait.delete(d.started);j.done({out:'',err:'Stopped after 8 seconds. Is there a loop that never ends?',steps:[]});for(const [k,o] of wait){wait.delete(k);o.done({out:'',err:'Stopped. Press Run again.',steps:[]})}},8000);return}
    const j=wait.get(d.id);if(j){clearTimeout(j.timer);wait.delete(d.id);j.done(d)}};
  w.onerror=e=>{for(const j of wait.values())j.done({out:'',err:'Python could not load. Check your connection and press Run again.',steps:[]});wait.clear();w=null}}
const run=(src,trace)=>new Promise(done=>{if(!w)boot();const id=++seq;wait.set(id,{done});w.postMessage({id,src,trace})});

window.codeBox=(src,want)=>`<div class="run" data-src="${esc(src)}" data-want="${esc(want||'')}"><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code, you can edit it" rows="${src.split('\n').length+1}">${esc(src)}</textarea>
<div class="runbar"><button class="btn primary" data-act="run">Run</button><button class="btn" data-act="watch">Watch it run</button><button class="btn" data-act="reset">Reset</button><span class="runmsg" role="status"></span></div><pre class="out" hidden></pre><div class="trace" hidden></div></div>`;

function watch(box,r,src){
  const el=box.querySelector('.trace'),lines=src.split('\n');let i=0,timer=null;el.hidden=false;
  el.innerHTML=`<div class="tcode">${lines.map((l,n)=>`<div data-l="${n+1}"><i>${n+1}</i><span>${esc(l)||' '}</span></div>`).join('')}</div><div class="tside"><div class="tcap"></div><div class="boxes"></div><pre class="tout"></pre></div>
  <div class="tbar"><button class="btn" data-t="back">Back</button><button class="btn primary" data-t="play">Play</button><button class="btn" data-t="fwd">Next step</button><input type="range" min="0" max="${r.steps.length-1}" value="0" aria-label="Step"></div>`;
  const rng=el.querySelector('input'),play=el.querySelector('[data-t=play]');let prev={};
  const show=()=>{const [ln,fn,vars,outLen,ev]=r.steps[i];rng.value=i;
    el.querySelectorAll('.tcode>div').forEach(d=>d.classList.toggle('on',+d.dataset.l===ln));
    const on=el.querySelector('.tcode .on');if(on){const c=on.parentNode;c.scrollTop=on.offsetTop-c.offsetTop-c.clientHeight/2}
    el.querySelector('.tcap').textContent=`Step ${i+1} of ${r.steps.length}: `+(ev==='return'?(fn?`leaving ${fn}()`:'finished'):`about to run line ${ln}`+(fn?`, inside ${fn}()`:''));
    el.querySelector('.boxes').innerHTML=vars.length?vars.map(([k,v])=>`<div class="vbox ${prev[k]!==v?'new':''}"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join(''):'<p class="mut">No variables yet</p>';
    prev=Object.fromEntries(vars);el.querySelector('.tout').textContent=r.out.slice(0,outLen)||'(nothing printed yet)'};
  const stop=()=>{clearInterval(timer);timer=null;play.textContent='Play'};
  el.querySelector('.tbar').onclick=e=>{const t=e.target.dataset.t;if(!t)return;if(t==='play'){if(timer)return stop();if(i>=r.steps.length-1)i=0;play.textContent='Pause';show();timer=setInterval(()=>{if(!el.isConnected||i>=r.steps.length-1)return stop();i++;show()},800);return}
    stop();i=Math.max(0,Math.min(r.steps.length-1,i+(t==='fwd'?1:-1)));show()};
  rng.oninput=()=>{stop();i=+rng.value;show()};show();play.click();
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const box=b.closest('.run'),ta=box.querySelector('textarea'),out=box.querySelector('.out'),msg=box.querySelector('.runmsg'),tr=box.querySelector('.trace'),act=b.dataset.act;
  if(act==='reset'){ta.value=box.dataset.src;out.hidden=tr.hidden=true;tr.innerHTML='';msg.textContent='';return}
  const src=ta.value;msg.textContent=isReady?'Running…':'Loading Python, about 13 MB the first time…';box.querySelectorAll('.runbar button').forEach(x=>x.disabled=true);
  const r=await run(src,act==='watch');box.querySelectorAll('.runbar button').forEach(x=>x.disabled=false);
  tr.hidden=true;tr.innerHTML='';out.hidden=false;out.innerHTML=esc(r.out)+(r.err?`<span class="bad">${esc(r.err)}</span>`:'')||'<span class="mut">(no output)</span>';
  const want=box.dataset.want;box.classList.remove('pass');
  if(want&&!r.err){const ok=want.split('|').every(x=>r.out.includes(x));msg.textContent=ok?'Correct, well done!':`Not yet. The output should contain: ${want.split('|').join(' and ')}`;box.classList.toggle('pass',ok)}else msg.textContent=r.err?'Read the message below. It names the line to look at.':'';
  if(act==='watch'&&r.steps.length)watch(box,r,src);
});
document.addEventListener('keydown',e=>{if(!e.target.matches('.run textarea'))return;
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();e.target.closest('.run').querySelector('[data-act=run]').click()}
  else if(e.key==='Tab'&&!e.shiftKey&&!e.target.dataset.esc){e.preventDefault();e.target.setRangeText('    ',e.target.selectionStart,e.target.selectionEnd,'end')}
  else if(e.key==='Escape')e.target.dataset.esc=1});
document.addEventListener('focusout',e=>{if(e.target.matches?.('.run textarea'))delete e.target.dataset.esc});
}
