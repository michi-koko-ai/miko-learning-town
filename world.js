/* Render the island's traveling light, route and sea glints on an orthographic board.
   The painted terrain and native map controls stay available without WebGL. */
(() => {
  const map = document.getElementById('map-window');
  const layer = document.getElementById('webgl');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.THREE) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});
  } catch { map.dataset.renderer = 'illustrated'; return; }
  map.dataset.renderer = 'three';
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0,0);
  layer.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0,1,1,0,.1,10);
  camera.position.z = 2;
  // The illustrated board is the WebGL world's terrain. The HTML image supplies
  // the same artwork while the texture loads or if the browser loses WebGL.
  if (location.protocol !== 'file:') {
    new THREE.TextureLoader().load('assets/town.webp', texture => {
      if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
      else if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
      texture.magFilter = THREE.NearestFilter;
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1,1), new THREE.MeshBasicMaterial({map:texture}));
      board.position.set(.5,.5,-.1); scene.add(board); wake();
    });
  }
  // Landmarks have map-space hit areas so players can visit by clicking the buildings.
  const landmarks=[[.27,.30,0],[.23,.61,1],[.53,.19,2],[.52,.63,3],[.78,.28,4],[.78,.62,5]];
  const picks = landmarks.map(([x,y,id])=>{
    const geometry=new THREE.PlaneGeometry(.15,.18);
    const hit=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
    hit.position.set(x,1-y,.05);hit.userData.district=id;scene.add(hit);return hit;
  });
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  function pick(event){
    const area=document.getElementById('plane').getBoundingClientRect();
    pointer.set((event.clientX-area.left)/area.width*2-1,1-(event.clientY-area.top)/area.height*2);
    ray.setFromCamera(pointer,camera);
    return ray.intersectObjects(picks)[0]?.object;
  }
  map.addEventListener('pointermove',event=>{ map.style.cursor=event.target.closest('button')||pick(event)?'pointer':''; });
  map.addEventListener('click',event=>{if(!event.target.closest('button')){const hit=pick(event);if(hit)location.hash='district/'+hit.userData.district;}});
  const point = (x,y) => new THREE.Vector3(x,1-y,0);
  const glow = new THREE.Mesh(new THREE.RingGeometry(.007,.011,12),new THREE.MeshBasicMaterial({color:0xffed99,transparent:true,opacity:.9,side:THREE.DoubleSide}));
  const start = point(.50,.46);
  glow.position.copy(start); scene.add(glow);
  const glints = [];
  const positions = [[.04,.07],[.95,.06],[.94,.85],[.08,.92],[.12,.78],[.67,.94],[.42,.975],[.97,.66]];
  positions.forEach(([x,y],i) => {
    const material = new THREE.MeshBasicMaterial({color:0xffffff,transparent:true});
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(.009,.0035),material);
    glint.position.copy(point(x,y)); scene.add(glint); glints.push(glint);
  });
  let from=start.clone(),to=start.clone(),travel=0,route,frame=0;
  function draw(time) {
    frame=0;
    const t=reduced.matches?1:Math.min(1,Math.max(0,(time-travel)/820));
    glow.position.lerpVectors(from,to,1-Math.pow(1-t,2));
    const pulse=reduced.matches?1:1+Math.sin(time/330)*.16;
    glow.scale.set(pulse,pulse*(map.clientWidth/Math.max(1,map.clientHeight)),1);
    glints.forEach((g,i)=>g.material.opacity=reduced.matches?.4:Math.max(.02,Math.sin(time/500+i)*.8));
    renderer.render(scene,camera);
    if (!reduced.matches && !document.hidden && !map.closest('[hidden]')) frame=requestAnimationFrame(draw);
  }
  function wake() {if(!frame) frame=requestAnimationFrame(draw);}
  window.townTravel=(x,y)=>{
    from=glow.position.clone();to=point(x,y);travel=performance.now();
    if(route){scene.remove(route);route.geometry.dispose();route.material.dispose();}
    const geometry=new THREE.BufferGeometry().setFromPoints([start,to]);
    route=new THREE.Line(geometry,new THREE.LineDashedMaterial({color:0xffeead,dashSize:.009,gapSize:.009,transparent:true,opacity:.85}));
    route.computeLineDistances();scene.add(route);wake();
  };
  function resize(){
    if(!map.clientWidth || !map.clientHeight) return;
    renderer.setSize(map.clientWidth,map.clientHeight,false);wake();
  }
  new ResizeObserver(resize).observe(map);
  const visibility = new MutationObserver(resize);
  for (const section of document.querySelectorAll('#main, #map-view')) {
    visibility.observe(section, {attributes:true, attributeFilter:['hidden']});
  }
  reduced.addEventListener('change',wake);document.addEventListener('visibilitychange',wake);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();map.dataset.renderer='illustrated';cancelAnimationFrame(frame);});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{map.dataset.renderer='three';frame=0;resize();});
  resize();
})();
