const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('./model');

test('training is repeatable and responds to labels',()=>{
  const rows=T.examples(711,600);
  assert.deepEqual(T.train(rows),T.weights);
  const flipped=T.train(rows.map(({f,y})=>({f,y:1-y})));
  assert.ok(flipped.every((w,i)=>Math.abs(w+T.weights[i])<1e-8));
});
test('separate holdout of 240 synthetic windows',()=>{
  assert.deepEqual(T.holdout,{tp:112,tn:111,fp:9,fn:8});
  console.log(T.holdout);
});
test('one signal, three hits and one event',()=>{
  const d=T.analyse('single');
  assert.deepEqual(d.known,[{start:1800,end:2200}]);
  assert.deepEqual(d.hits.map(w=>w.start),[1200,1600,2000]);
  assert.deepEqual(d.events,[{start:1200,end:2800}]);
  const wide=T.analyse('single',800);
  assert.deepEqual(wide.x,d.x);
  assert.equal(wide.hits.length,1);
  assert.equal(T.analyse('single',100).hits.length,9);
});
test('touching hit groups hide the gap between two chirps',()=>{
  const a=T.analyse('pair'),b=T.analyse('pair',400,false);
  assert.equal(a.known.length,2);
  assert.equal(a.hits.length,4);
  assert.deepEqual(a.hits,b.hits);
  assert.deepEqual(a.events,[{start:800,end:3200}]);
  assert.deepEqual(b.events,[{start:800,end:2000},{start:2000,end:3200}]);
  assert.equal(T.analyse('pair',200,false).events.length,1);
});
test('a missed faint chirp differs from silence',()=>{
  const faint=T.analyse('weak'),silent=T.analyse('silence');
  assert.ok(silent.x.every(v=>v===0));
  assert.ok(faint.x.some(v=>v!==0));
  assert.equal(faint.known.length,1);
  assert.equal(silent.known.length,0);
  assert.equal(silent.hits.length+faint.hits.length,0);
});
test('all 120 combinations produce bounded scores and intervals',()=>{
  for(const name of ['single','pair','weak','silence'])
    for(let stride=100;stride<=800;stride+=50)
      for(const touch of [true,false]){
        const d=T.analyse(name,stride,touch);
        assert.equal(d.windows.length,1+Math.floor(3200/stride));
        for(const w of d.windows){
          assert.equal(w.score,T.score(T.weights,w.f));
          assert.ok(w.score>=0&&w.score<=1);
        }
        for(const h of d.hits) assert.equal(d.events.filter(e=>e.start<=h.start&&e.end>=h.end).length,1);
        for(const e of d.events) assert.ok(e.start>=0&&e.end<=4000&&e.end>e.start);
      }
});
test('reject invalid inputs',()=>{
  for(const value of [0,NaN,Infinity,801,'400',100.2]) assert.throws(()=>T.analyse('single',value),RangeError);
  assert.throws(()=>T.analyse('other'),/Unknown/);
  assert.throws(()=>T.analyse('pair',400,'false'),RangeError);
});
