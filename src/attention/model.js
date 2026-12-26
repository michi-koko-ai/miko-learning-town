// Each position is a row. Small, explicit weights make every display reproducible.
const Lamp = (() => {
  const dot = (a,b) => a.reduce((s,v,i) => s + v*b[i], 0);
  const project = (x,W) => W[0].map((_,j) => dot(x,W.map(r=>r[j])));
  function softmax(scores) {
    const m = Math.max(...scores);
    if (!Number.isFinite(m)) throw Error('At least one key must be visible');
    const e = scores.map(v=>Math.exp(v-m));
    const sum = e.reduce((a,b)=>a+b,0);
    return e.map(v=>v/sum);
  }
  function read(q,K,V,visible=()=>true,scale=true) {
    const raw = K.map(k=>dot(q,k));
    const scores = raw.map((d,j)=>visible(j) ? d/(scale?Math.sqrt(q.length):1) : -Infinity);
    const weights = softmax(scores);
    return {raw,scores,weights,out:project(weights,V)};
  }
  // Basis order: Michi, lifts, blue, red, lamp. The two heads specialize by construction.
  function lamp(red=false,actor=false) {
    const words = ['Michi','举起',red?'红':'蓝','灯'];
    const X = [0,1,red?3:2,4].map(i=>[0,1,2,3,4].map(j=>+(i===j)));
    const W = {
      Q:[[0,1],[0,2],[1,1],[1,1],[2,0]],
      K:actor?[[2,0],[0,1],[0,0],[0,0],[0,0]]:[[0,1],[0,0],[2,0],[2,0],[0,0]],
      V:actor?[[1,0],[0,1],[0,0],[0,0],[0,0]]:[[0,0],[0,0],[1,0],[0,1],[0,0]]
    };
    const [Q,K,V]=[W.Q,W.K,W.V].map(w=>X.map(x=>project(x,w)));
    return {words,X,W,Q,K,V};
  }
  const rotate = ([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
  const cacheMiB = (n,h)=>2*32*n*h*128*2/2**20;
  return {dot,project,read,softmax,lamp,rotate,cacheMiB};
})();
if(typeof module!=='undefined') module.exports=Lamp;
