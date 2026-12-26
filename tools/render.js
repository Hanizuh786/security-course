/* Render cartoons to MP4 + WebVTT + poster. usage: node render.js WAV_DIR OUT_DIR id [id...]   (needs playwright + ffmpeg)
   node render.js --sheet OUT.jpg id...   draws a contact sheet instead */
const {chromium}=require('playwright'),{spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path');
const {SCENES}=require('./scenes.js'),{compile}=require('./engine.js');const FPS=24;
const html=`<style>*{margin:0}body{background:#1a0f1f;font-family:Inter,sans-serif;overflow:hidden}svg{display:block}text{font-family:Inter,sans-serif}text[font-family]{font-family:"DejaVu Sans Mono",monospace}</style><svg id="s" viewBox="0 0 1280 720" width="1280" height="720"></svg>`;
const engine=fs.readFileSync(__dirname+'/engine.js','utf8'),scenes=fs.readFileSync(__dirname+'/scenes.js','utf8');
async function page(b,vp={width:1280,height:720}){const p=await b.newPage({viewport:vp});await p.setContent(html);await p.addScriptTag({content:engine+scenes});return p}
const ts=t=>new Date(t*1000).toISOString().slice(11,23);
(async()=>{
 const a=process.argv.slice(2),b=await chromium.launch();
 if(a[0]==='--sheet'){const ids=a.slice(2),p=await page(b,{width:1600,height:100});
  await p.evaluate(ids=>{let h='';for(const id of ids){const s=SCENES.find(x=>x.id===id),m=compile(s,s.beats.map(b=>b[1].split(' ').length/2.6));for(const q of m.beats)h+=`<svg viewBox="0 0 1280 720" width="400" height="225" style="display:inline-block">${draw(m,q.end-.05).replace(/"w"|#w\b/g,x=>x.replace('w','w'+h.length))}</svg>`}document.body.style.overflow='visible';document.body.style.lineHeight=0;document.body.innerHTML=h},ids);
  await p.screenshot({path:a[1],fullPage:true,type:'jpeg',quality:80});await b.close();return}
 const [wav,out,...ids]=a;fs.mkdirSync(out,{recursive:true});const p=await page(b);
 for(const id of ids){const s=SCENES.find(x=>x.id===id);
  const files=s.beats.map((_,j)=>path.join(wav,fs.readdirSync(wav).find(f=>f.startsWith(`${id}-${j}-`))));
  const durs=files.map(f=>+execFileSync('ffprobe',['-v','0','-show_entries','format=duration','-of','csv=p=0',f]));
  const m=compile(s,durs);await p.evaluate(([id,d])=>{const s=SCENES.find(x=>x.id===id);window.film=compile(s,d);window.go=t=>{document.getElementById('s').innerHTML=draw(film,t)}},[id,durs]);
  /* captions: split long lines at sentence ends */
  let v='WEBVTT\n\n';for(const q of m.beats){const ss=q.txt.match(/[^.?!]+[.?!]+/g)||[q.txt],n=q.txt.length;let t=q.start;for(const x of ss){const d=(q.end-q.start)*x.length/n;v+=`${ts(t)} --> ${ts(t+d)}\n${x.trim().replace(/<\/?[^>]*>/g,'')}\n\n`;t+=d}}fs.writeFileSync(`${out}/${id}.vtt`,v);
  const f=files.flatMap(f=>['-i',f]),mix=m.beats.map((q,j)=>`[${j+1}]adelay=${Math.round(q.start*1000)}:all=1[a${j}]`).join(';')+';'+m.beats.map((_,j)=>`[a${j}]`).join('')+`amix=inputs=${files.length}:normalize=0,apad,loudnorm=I=-17:TP=-2,aresample=44100[a]`;
  const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-framerate',FPS,'-i','-',...f,'-filter_complex',mix,'-map','0:v','-map','[a]','-t',m.total.toFixed(2),'-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-profile:v','main','-level','3.1','-refs','3','-bf','2','-g','48','-c:a','aac','-ar','48000','-b:a','96k','-ac','2','-movflags','+faststart',`${out}/${id}.mp4`],{stdio:['pipe','inherit','inherit'],env:{...process.env}});
  const N=Math.floor(m.total*FPS),done=new Promise((r,j)=>ff.on('close',c=>c?j(Error('ffmpeg '+c)):r()));
  const cdp=await p.context().newCDPSession(p);
  for(let i=0;i<N;i++){await p.evaluate(t=>go(t),i/FPS);const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:92,optimizeForSpeed:true});if(!ff.stdin.write(Buffer.from(data,'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
  ff.stdin.end();await done;
  execFileSync('ffmpeg',['-y','-v','error','-i',`${out}/${id}.mp4`,'-c:v','libvpx-vp9','-crf','36','-b:v','0','-cpu-used','5','-row-mt','1','-c:a','libopus','-b:a','64k',`${out}/${id}.webm`]);
  const pb=m.beats[Math.min(s.poster??2,m.beats.length-1)];await p.evaluate(t=>go(t),pb.end-.05);await p.screenshot({path:`${out}/${id}.jpg`,type:'jpeg',quality:78});
  console.log(id,m.total.toFixed(1)+'s',(fs.statSync(`${out}/${id}.mp4`).size/1e6).toFixed(2)+'MB');
 }await b.close()})();
