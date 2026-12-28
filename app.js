'use strict';
const el=id=>document.getElementById(id);
let scene='single',data;
const range=w=>(w.start/1000).toFixed(2)+'–'+(w.end/1000).toFixed(2)+' s';
const scoreLabel=w=>w.score>0.999?'>0.999':w.score.toFixed(3);
const count=(n,word)=>n+' '+word+(n===1?'':'s');
for(let i=0;i<=8;i++){
  const tick=document.createElement('span');
  tick.style.left=i*12.5+'%';
  tick.textContent=i/2+'s';
  el('ticks').append(tick);
}
function waveform(){
  const c=el('wave'),ctx=c.getContext('2d'),scale=window.devicePixelRatio||1;
  const w=c.width=Math.round(c.clientWidth*scale), h=c.height=Math.round(c.clientHeight*scale);
  ctx.fillStyle='#d2eadf';
  for(let i=0;i<w;i++){
    let lo=1,hi=-1;
    for(let j=Math.floor(i*data.x.length/w);j<Math.ceil((i+1)*data.x.length/w);j++){
      lo=Math.min(lo,data.x[j]);
      hi=Math.max(hi,data.x[j]);
    }
    ctx.fillRect(i,(1-hi)*h/2,1,Math.max(scale,(hi-lo)*h/2));
  }
}
function bars(id,list,lanes=1){
  const track=el(id);
  track.replaceChildren();
  track.style.height=id==='hits'?Math.max(2,lanes)*29+16+'px':'';
  if(!list.length){
    const empty=document.createElement('small');
    empty.textContent='None';
    track.append(empty);
  }
  list.forEach((w,i)=>{
    const bar=document.createElement('i');
    bar.style.left=w.start/40+'%';
    bar.style.width=(w.end-w.start)/40+'%';
    if(lanes>1) bar.style.top=8+(i%lanes)*29+'px';
    bar.title=range(w)+(id==='hits'?' · Score '+scoreLabel(w):'');
    bar.setAttribute('aria-label',bar.title);
    if(id==='hits'){
      const label=document.createElement('span');
      label.textContent=scoreLabel(w);
      bar.append(label);
    }
    track.append(bar);
  });
}
function inspect(){
  const w=data.windows[+el('inspect').value];
  const [blocks,rise]=w.f;
  el('explain').textContent='Score '+scoreLabel(w)+' from '+count(blocks*8,'tonal block')+
    (blocks?' with an estimated pitch change of '+Math.round(rise*500)+' Hz.':'.')+
    (w.score>=0.5?' This clears the 0.50 threshold.':' This falls below 0.50.');
}
function render(){
  const stride=+el('stride').value;
  data=Trace.analyse(scene,stride,el('touch').checked);
  const {hits,events,known,windows}=data;
  const n=hits.length,m=events.length,k=known.length;
  const names={single:'One chirp.',pair:'Two chirps.',weak:'One faint chirp.',silence:'Silence.'};
  const words=['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'];
  const falseMerge=events.some(e=>known.filter(t=>e.start<t.end&&e.end>t.start).length>1);
  el('headline').innerHTML=names[scene]+' <em>'+(falseMerge?'One false merge.':(words[n]||n)+' hit'+(n===1?'':'s')+'.')+'</em>';
  el('lesson').textContent=scene==='silence'?'The signal is flat. No window reaches the detection threshold.':
    !n?'The generator placed a chirp at 1.80 s. The classifier misses it in the noise.':
    falseMerge?(stride===400?'Two groups of hits meet at 2.00 s. Turn off “Join touching windows” to separate them.':
      'The predicted windows bridge the gap between chirps. Try a 400 ms stride with touching windows kept separate.'):
    m>k?'The same chirp appears in separate events. Try joining touching windows.':
    scene==='pair'?'Both chirps have separate events. The predicted intervals still extend beyond the signals.':
    n===1?'A single window detects the chirp. Reduce the stride to test more overlapping windows.':
    'The same signal triggers '+n+' overlapping windows. Merging them gives one event.';
  for(const button of el('scenes').children) button.setAttribute('aria-pressed',button.dataset.clip===scene);
  el('nh').textContent=n;
  el('ne').textContent=m;
  el('nk').textContent=k;
  el('ms').textContent=stride+' ms';
  el('total').textContent=windows.length+' windows tested';
  waveform();
  bars('hits',hits,Math.min(n,Math.ceil(Trace.width/stride)));
  bars('events',events);
  bars('known',known);
  const select=el('inspect');
  select.replaceChildren(...windows.map((w,i)=>new Option(range(w)+' · '+(w.score>=0.5?'Hit':'Below threshold'),i)));
  select.value=windows.indexOf(windows.reduce((a,b)=>a.score>=b.score?a:b));
  inspect();
  const times=list=>list.map(range).join(', ')||'none';
  el('intervals').textContent='Known intervals: '+times(known)+'. Merged intervals: '+times(events)+'.';
}
const {tp,tn,fp,fn}=Trace.holdout;
el('results').textContent='On '+(tp+tn+fp+fn)+' separate synthetic test windows, '+(tp+tn)+' predictions were correct. There were '+fp+' false alarms and '+fn+' misses.';
el('weights').textContent=['Intercept','Tonal blocks divided by 8','Pitch change divided by 500 Hz','Positive change divided by 500 Hz'].map((name,i)=>name+' × '+Trace.weights[i].toFixed(3)).join(' · ');
el('inspect').onchange=inspect;
el('stride').oninput=el('touch').onchange=render;
for(const button of el('scenes').children) button.onclick=()=>{scene=button.dataset.clip;render()};
el('reset').onclick=()=>{scene='single';el('stride').value=400;el('touch').checked=true;render()};
window.addEventListener('resize',waveform);
render();
