/* Replay the queue measured by the controls. People waiting are individual meshes. */
window.festivalReplay = (() => {
  let renderer, scene, camera, groups, animation, host, observer;
  function release() {
    cancelAnimationFrame(animation);
    observer?.disconnect();
    if (!renderer) return;
    const geometries = new Set(), materials = new Set();
    scene.traverse(o => { if(o.geometry) geometries.add(o.geometry); if(o.material) materials.add(o.material); });
    geometries.forEach(g=>g.dispose()); materials.forEach(m=>m.dispose());
    renderer.dispose(); renderer.forceContextLoss(); renderer=null; host=null;
  }
  function replay(target,history,readyAt) {
    release();host=target;
    if(!window.THREE)return;
    try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(host.clientWidth,105);
    const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');host.appendChild(canvas);
    scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-8,8,2.5,-2.5,.1,80);
    camera.position.set(6,10,22);camera.lookAt(0,.25,0);
    scene.add(new THREE.AmbientLight(0xfff3e4,1.6));
    const sun=new THREE.DirectionalLight(0xffebbb,2.1);sun.position.set(-5,9,8);scene.add(sun);
    const block=new THREE.BoxGeometry(1,1,1);
    function box(parent,x,y,z,w,h,d,color) {
      const mesh=new THREE.Mesh(block,new THREE.MeshLambertMaterial({color}));
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
    }
    box(scene,0,-.55,0,14,.22,2.35,0x575979);
    const engines=[];
    for(let i=0;i<3;i++){
      const engine=new THREE.Group();engine.position.set(-5+i*1.45,0,0);
      box(engine,0,0,0,1.15,1.0,1.2,0x73aac2);box(engine,0,.64,0,1.28,.25,1.25,0xb6edd7);
      box(engine,0,.03,.64,.57,.37,.05,0x354153);box(engine,-.26,.91,-.18,.24,.32,.26,0xffcf82);
      scene.add(engine);engines.push(engine);
    }
    groups=[];
    for(let i=0;i<Math.max(...history);i++){
      const token=new THREE.Group();const x=.1+(i%8)*.78,z=Math.floor(i/8)*.65;
      box(token,0,0,0,.5,.52,.46,i%2?0xf0c698:0xdca789);
      box(token,0,.43,0,.43,.39,.44,0xffdfa6);
      box(token,-.15,.66,0,.13,.18,.15,0xe9b78d);box(token,.15,.66,0,.13,.18,.15,0xe9b78d);
      token.position.set(x,-.15,z);scene.add(token);groups.push(token);
    }
    let tick=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started=performance.now();
    function draw(now){
      if(!target.isConnected||!target.closest('#game-dialog:not([hidden])')){release();return;}
      tick=reduced?3:Math.min(3,Math.floor((now-started)/580));
      engines[2].visible=tick+1>=readyAt;
      groups.forEach((g,i)=>{g.visible=i<history[tick];g.position.y=reduced?-.15:-.15+Math.sin(now/130+i)*.045;});
      target.dataset.tick=String(tick+1);target.querySelector('b').textContent='Tick '+(tick+1)+' · '+history[tick]+' waiting';
      renderer.render(scene,camera);
      if(tick<3)animation=requestAnimationFrame(draw);
    }
    observer=new MutationObserver(()=>{if(!target.isConnected||!target.closest('#game-dialog:not([hidden])'))release();});
    observer.observe(document.getElementById('game-dialog'),{attributes:true,childList:true,subtree:true,attributeFilter:['hidden']});
    draw(performance.now());
  }
  return replay;
})();
