'use strict';
const Trace = (() => {
  // Times are integer milliseconds. A window contains 16 blocks of 50 ms.
  const rate = 4000, width = 800;
  function random(seed) {
    return () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
  }
  function noise(ms,r,level) {
    return Float32Array.from({length:ms*4},()=>level*(2*r()-1));
  }
  function sweep(x,start,duration,from,to,amp) {
    for(let i=0;i<duration*4;i++){
      const u=i/(duration*4);
      x[start*4+i]+=amp*Math.sin(Math.PI*u)*Math.sin(2*Math.PI*i/rate*(from+(to-from)*u/2));
    }
  }
  // Use a short lag to distinguish coherent high tones from broadband noise.
  function features(x){
    const tones=[];
    for(let i=0;i<x.length;i+=200){
      let energy=0,lag=0,cross=0;
      for(let j=i;j<i+200;j++){
        energy+=x[j]*x[j];
        if(j>i && (x[j]>0)!==(x[j-1]>0)) cross++;
        if(j>=i+2) lag+=x[j]*x[j-2];
      }
      if(energy>0.35 && lag/energy < -0.32) tones.push(cross*10);
    }
    const rise=tones.length ? tones.at(-1)-tones[0] : 0;
    return [tones.length/8, rise/500, Math.max(0,rise)/500];
  }
  function examples(seed,size){
    const r=random(seed);
    return Array.from({length:size},(_,i)=>{
      const x=noise(width,r,0.02+r()*0.24);
      const duration=180+Math.floor(300*r()), start=Math.floor((width-duration)*r());
      const low=610+r()*210, high=1080+r()*300, amp=0.18+0.7*r();
      const kind=i%6;
      if(kind<3) sweep(x,start,duration,low,high,amp);
      if(kind===3) sweep(x,start,duration,high,low,amp);
      if(kind===4) sweep(x,start,duration,low,low,amp);
      return {f:features(x),y:Number(kind<3)};
    });
  }
  function score(w,f){
    const z=w[0]+f.reduce((a,v,i)=>a+v*w[i+1],0);
    return 1/(1+Math.exp(-z));
  }
  function train(rows){
    const w=[0,0,0,0];
    for(let epoch=0;epoch<300;epoch++){
      const grad=[0,0,0,0];
      for(const {f,y} of rows){
        const error=y-score(w,f);
        grad[0]+=error;
        for(let i=0;i<f.length;i++) grad[i+1]+=error*f[i];
      }
      for(let i=0;i<w.length;i++) w[i]+=grad[i]/rows.length;
    }
    return w;
  }
  const weights=train(examples(711,600));
  const holdout={tp:0,tn:0,fp:0,fn:0};
  for(const {f,y} of examples(1999,240)){
    const hit=score(weights,f)>=0.5;
    holdout[hit?(y?'tp':'fp'):(y?'fn':'tn')]++;
  }
  function clip(name){
    const sets={single:[1800],pair:[1300,2300],weak:[1800],silence:[]};
    if(!Object.hasOwn(sets,name)) throw Error('Unknown example');
    const x=noise(4000,random(973),name==='silence'?0:0.078);
    const known=sets[name].map(start=>{
      sweep(x,start,400,660,1320,name==='weak'?0.064:0.86);
      return {start,end:start+400};
    });
    return {x,known};
  }
  function merge(hits,touch){
    const events=[];
    for(const {start,end} of hits){
      const last=events.at(-1);
      if(last && (start<last.end || (touch && start===last.end))) last.end=Math.max(last.end,end);
      else events.push({start,end});
    }
    return events;
  }
  function analyse(name,stride=400,touch=true){
    if(!Number.isInteger(stride)||stride<100||stride>width||typeof touch!=='boolean')
      throw RangeError('Invalid stride or merge rule');
    const {x,known}=clip(name), windows=[];
    for(let start=0;start+width<=4000;start+=stride){
      const f=features(x.subarray(start*4,(start+width)*4));
      windows.push({start,end:start+width,f,score:score(weights,f)});
    }
    const hits=windows.filter(w=>w.score>=0.5);
    return {x,known,windows,hits,events:merge(hits,touch)};
  }
  return {weights,holdout,analyse,examples,train,merge,score,width,rate};
})();
if(typeof module!=='undefined') module.exports=Trace;
