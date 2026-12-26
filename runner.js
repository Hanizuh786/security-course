/* Code boxes: Run, Watch it run, Reset. */
{
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let w=null,seq=0,isReady=false;const wait=new Map();
function boot(){isReady=false;w=new Worker('py-worker.js?v=2');
  w.onmessage=({data:d})=>{if(d.ready){isReady=true;return}
    if(d.fatal){for(const j of wait.values()){clearTimeout(j.timer);j.done({out:'',err:'Python could not load: '+d.fatal,steps:[]})}wait.clear();w=null;return}
    if(d.started){const j=wait.get(d.started);if(j)j.timer=setTimeout(()=>{w.terminate();w=null;wait.delete(d.started);j.done({out:'',err:'Stopped after 8 seconds. Is there a loop that never ends?',steps:[]});for(const [k,o] of wait){wait.delete(k);o.done({out:'',err:'Stopped. Press Run again.',steps:[]})}},8000);return}
    const j=wait.get(d.id);if(j){clearTimeout(j.timer);wait.delete(d.id);j.done(d)}};
  w.onerror=e=>{for(const j of wait.values())j.done({out:'',err:'Python could not load. Check your connection and press Run again.',steps:[]});wait.clear();w=null}}
const run=(src,trace,line)=>new Promise(done=>{if(!w)boot();const id=++seq;wait.set(id,{done});w.postMessage({id,src,trace,line})});

/* one line, seen from the keyboard down to the processor */
window.lookInside=async(el,src,line)=>{
  el.hidden=false;if(!line.trim()||line.trim().startsWith('#')){el.innerHTML='<p class="mut">Pick a line that does something. Empty lines and # comments are skipped by Python.</p>';return}
  el.innerHTML='<p class="mut">Opening Python up…</p>';const x=await run(src,false,line);if(!el.isConnected)return;
  if(!x.tokens){el.innerHTML=`<p class="bad">${esc(x.err)}</p>`;return}
  const bytes=[...new TextEncoder().encode(x.line)],b2=n=>n.toString(2).padStart(8,'0');
  el.innerHTML=`<ol class="xr"><li><h4>Your keys become numbers</h4><p>Memory holds only 0 and 1, so each character is stored as a number.</p><div class="chips2">${[...x.line].slice(0,24).map(c=>`<span><b>${c===' '?'space':esc(c)}</b>${[...new TextEncoder().encode(c)].map(n=>`<i>${n}</i><small>${b2(n)}</small>`).join('')}</span>`).join('')}</div>${bytes.length>24?`<p class="mut">…${bytes.length} bytes in all</p>`:''}</li>
  <li><h4>Letters become words: tokens</h4><div class="chips2 tk">${x.tokens.map(t=>`<span class="k-${t[1]}"><b>${esc(t[0])}</b><small>${esc(t[1])}</small></span>`).join('')}</div></li>`
  +(x.err?`<li><h4>Grammar check</h4><p class="bad">${esc(x.err)}</p></li></ol>`:
  `<li><h4>Words become a tree</h4><p>What belongs together? The deepest parts are done first.</p><div class="tree">${x.tree.map(n=>`<div style="padding-left:${n[0]*22}px"><b>${esc(n[1])}</b> ${esc(n[3])} <small>${esc(n[2])}</small></div>`).join('')}</div></li>
  <li><h4>The tree becomes small steps: bytecode</h4><p>Python works with a <b>stack</b>, like a pile of plates: put on top, take from the top.</p><div class="vm"><div class="ops">${x.ops.map((o,i)=>`<button data-o="${i}"><b>${esc(o[0])}</b> ${esc(o[1])}<small>${esc(o[2])}</small></button>`).join('')}</div><div class="stk"><small>Stack</small><div></div><small>Screen</small><pre></pre></div></div><div class="row"><button class="btn primary" data-v="play">Play</button><button class="btn" data-v="next">Next step</button></div>${x.note?`<p class="mut">${esc(x.note)}</p>`:''}</li>
  <li><h4>Down to the processor</h4><p>Python itself is a compiled program. For every step above, the processor runs many of its own instructions. The heart of a multiplication looks like this on a common 64-bit chip (an example, not a recording of your line):</p><pre>mov   rax, [rbx]      ; copy a number from memory into the chip
imul  rax, 2          ; multiply
mov   [rcx], rax      ; copy the result back to memory</pre></li>
  <li><h4>Asking the operating system</h4><p>${x.out?`Your line printed something. A program may not touch the screen itself, so on a normal computer it asks:</p><pre>write(1, ${esc(JSON.stringify(x.out.slice(0,80)))}, ${new TextEncoder().encode(x.out).length})</pre><p>That is a <b>system call</b>: output number 1 (the screen), these characters, this many bytes. The operating system checks the request and does the work.`:'This line printed nothing, so it needed no request for the screen. Opening a file, sending data or showing text would each be a <b>system call</b>, checked by the operating system.'}</p></li></ol>`);
  const ops=el.querySelectorAll('.ops button');if(!ops.length)return;let i=0,t=null;const pb=el.querySelector('[data-v=play]');
  const show=()=>{ops.forEach((b,k)=>b.classList.toggle('on',k===i));const o=ops[i],c=o.parentNode;c.scrollTop=o.offsetTop-c.offsetTop-c.clientHeight/2;const st=x.ops[i][3];el.querySelector('.stk div').innerHTML=st?(st.length?st.map((v,k)=>`<span class="${k===st.length-1?'top':''}">${esc(v)}</span>`).reverse().join(''):'<em>empty</em>'):'<em>not shown</em>';el.querySelector('.stk pre').textContent=x.out.slice(0,x.ops[i][4])||' '};
  const stop=()=>{clearInterval(t);t=null;pb.textContent='Play'};
  el.onclick=e=>{const o=e.target.closest('[data-o]'),v=e.target.dataset.v;if(o){stop();i=+o.dataset.o;show()}if(v==='next'){stop();i=(i+1)%ops.length;show()}if(v==='play'){if(t)return stop();if(i>=ops.length-1)i=0;pb.textContent='Pause';show();t=setInterval(()=>{if(!el.isConnected||i>=ops.length-1)return stop();i++;show()},1000)}};show()};

window.codeBox=(src,want)=>`<div class="run" data-src="${esc(src)}" data-want="${esc(want||'')}"><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code, you can edit it" rows="${src.split('\n').length+1}">${esc(src)}</textarea>
<div class="runbar"><button class="btn primary" data-act="run">Run</button><button class="btn" data-act="watch">Watch it run</button><button class="btn" data-act="inside" title="Shows what Python does with the line your cursor is on">Look inside this line</button><button class="btn" data-act="reset">Reset</button><span class="runmsg" role="status"></span></div><pre class="out" hidden></pre><div class="trace" hidden></div><div class="inside" hidden></div></div>`;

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
  const ins=box.querySelector('.inside');
  if(act==='inside'){let n=ta.value.slice(0,ta.selectionStart).split('\n').length-1;const ls=ta.value.split('\n');if(ta.selectionStart===ta.value.length||!ls[n].trim())n=Math.max(0,ls.findIndex(l=>l.trim()&&!l.trim().startsWith('#')));msg.textContent=`Line ${n+1}. Click another line, then press again. Values are those at the end of the program.`;return lookInside(ins,ta.value,ls[n])}
  if(act==='reset'){ta.value=box.dataset.src;out.hidden=tr.hidden=ins.hidden=true;tr.innerHTML='';msg.textContent='';return}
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
