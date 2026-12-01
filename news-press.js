/* A hand-cranked miniature press and the rooftop delivery range. */
const NewsPress = (() => {
  let renderer,
    scene,
    camera,
    rollers = [],
    wheel,
    sheet,
    bulb,
    view,
    observer,
    animation;
  const motion = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cats = ['michi', 'koko'].map((name) => {
    const sprite = new Image();
    sprite.src = 'assets/' + name + '-idle.webp';
    return sprite;
  });
  function makeScene() {
    const T = window.THREE;
    renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    scene = new T.Scene();
    scene.background = new T.Color(0x153b46);
    scene.fog = new T.FogExp2(0x153b46, 0.037);
    camera = new T.PerspectiveCamera(35, 1, 0.1, 90);
    scene.add(new T.HemisphereLight(0xffe5ac, 0x677998, 1.5));
    const light = new T.DirectionalLight(0xffcb87, 1.9);
    light.position.set(-4, 8, 7);
    scene.add(light);
    scene.add(new T.AmbientLight(0xfff0d9, 0.88));
    for (const [i, cat] of cats.entries()) {
      const map = new T.Texture(cat);
      map.repeat.set(0.25, 1);
      const ready = () => {
        map.needsUpdate = true;
        if (view?.isConnected) renderer.render(scene, camera);
      };
      if (cat.complete && cat.naturalWidth) ready();
      else cat.addEventListener('load', ready, { once: true });
      const helper = new T.Sprite(
        new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
      );
      helper.position.set(i ? 3.75 : -3.15, i ? 1.0 : 0.97, i ? -1.15 : 1.15);
      helper.scale.set(2.5, 2.5, 1);
      scene.add(helper);
    }
    function shape(geo, color, x, y, z, parent = scene) {
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.65 }));
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    }
    function box(w, h, d, color, x, y, z, parent) {
      return shape(new T.BoxGeometry(w, h, d), color, x, y, z, parent);
    }
    function cyl(r, h, color, x, y, z) {
      return shape(new T.CylinderGeometry(r, r, h, 24), color, x, y, z);
    }
    function ball(r, color, x, y, z, parent) {
      return shape(new T.SphereGeometry(r, 16, 12), color, x, y, z, parent);
    }
    box(22, 0.4, 13, 0x674c44, 0, -0.5, 0);
    box(6.8, 0.45, 3.7, 0x983f42, 0, 0.03, 0);
    for (const x of [-2.35, 2.35]) {
      box(0.36, 2.8, 1.5, 0x277273, x, 1.39, -0.25);
      ball(0.29, 0xe5ae59, x, 2.84, -0.25);
      box(0.64, 0.23, 1.8, 0xc79451, x, 0.3, -0.25);
    }
    for (const y of [1, 1.77]) {
      const roll = cyl(0.48, 4.8, y === 1 ? 0x403d47 : 0xd49e53, 0, y, -0.1);
      roll.rotation.z = Math.PI / 2;
      rollers.push(roll);
      for (const x of [-1.6, 1.6]) {
        const band = cyl(0.49, 0.13, 0xe8bd75, x, y, -0.1);
        band.rotation.z = Math.PI / 2;
      }
    }
    wheel = new T.Group();
    wheel.position.set(2.84, 1.73, -0.08);
    scene.add(wheel);
    const rim = shape(new T.TorusGeometry(0.84, 0.085, 12, 40), 0xdca855, 0, 0, 0, wheel);
    rim.rotation.y = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const spoke = box(0.09, 0.11, 1.58, 0xdba557, 0, 0, 0, wheel);
      spoke.rotation.x = (i * Math.PI) / 4;
    }
    ball(0.17, 0xad4e45, 0.17, 0.73, 0.25, wheel);
    sheet = new T.Group();
    scene.add(sheet);
    box(2.4, 0.06, 2.04, 0xffecbe, 0, 0, 0, sheet);
    box(1.94, 0.02, 0.14, 0x25444a, 0, 0.045, -0.57, sheet);
    for (let k = 0; k < 4; k++)
      box(0.78, 0.02, 0.065, 0x687065, 0.54, 0.045, -0.26 + k * 0.19, sheet);
    box(0.68, 0.02, 0.63, 0x8b4550, -0.5, 0.045, -0.04, sheet);
    box(0.54, 1.65, 0.54, 0x76514a, -3.07, 0.7, -1.24);
    bulb = ball(0.34, 0xecc883, -3.07, 1.67, -1.24);
    for (let i = 0; i < 14; i++) {
      const x = ((i % 7) - 3) * 2.3,
        y = 0.8 + ((i * 17) % 5) * 0.36,
        z = -5.2 - Math.floor(i / 7) * 2.8;
      box(1.7, y * 2, 1.2, 0x2a535d, x, y - 0.6, z);
      for (let j = 0; j < 3; j++)
        box(0.19, 0.26, 0.04, 0xffc578, x - 0.49 + j * 0.49, y + 0.05, z + 0.63);
    }
    const moon = ball(1.08, 0xffe0a0, -4.8, 5.05, -8);
    moon.material.emissive.setHex(0xc19051);
    moon.material.emissiveIntensity = 0.48;
    camera.position.set(6.2, 4.6, 9.3);
    camera.lookAt(0, 1.1, -0.15);
  }
  function mount(el, state) {
    view = el;
    cancelAnimationFrame(animation);
    observer?.disconnect();
    if (!el) return;
    try {
      if (!renderer) makeScene();
    } catch {
      el.innerHTML =
        '<img src="assets/moonbeam-newsroom.webp" alt="Michi and Koko operating the brass newsroom press">';
      return;
    }
    el.replaceChildren(renderer.domElement);
    renderer.domElement.setAttribute(
      'aria-label',
      'A miniature brass press with gold rollers, a handwheel and paper tray',
    );
    function resize() {
      if (!view?.isConnected) return;
      const w = view.clientWidth,
        h = view.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
    observer = new ResizeObserver(resize);
    observer.observe(el);
    const success = state === 'commit' || state === 'completed',
      failed = ['denied', 'aborted', 'declined'].includes(state);
    bulb.material.color.setHex(success ? 0x92e2ad : failed ? 0xe97867 : 0xffce76);
    sheet.visible = success || ['spooling', 'started', 'running', 'result'].includes(state);
    const start = performance.now();
    const spin = ['spooling', 'started', 'commit', 'completed'].includes(state);
    function frame(t) {
      if (view !== el || !el.isConnected) return;
      const p = motion() ? Math.min(1, (t - start) / 880) : 1;
      if (spin) {
        wheel.rotation.x = p * 3.15;
        rollers.forEach((r) => (r.rotation.y = p * 5));
      }
      sheet.position.set(0, 1.37, success ? 0.9 + p * 0.62 : 0.55);
      resize();
      if (p < 1 && spin) animation = requestAnimationFrame(frame);
    }
    resize();
    frame(start);
  }
  let roofAnim;
  function rooftop(c, order, attempt, animate) {
    cancelAnimationFrame(roofAnim);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    c.width = 900;
    c.height = 355;
    const target = NewsEngine.windows[order[1]],
      start = performance.now(),
      palette = ['#b45558', '#4a8e79', '#515b87'];
    function frame(t) {
      if (!c.isConnected) return;
      const p =
        animate && motion()
          ? Math.min(1, (t - start) / (attempt && !attempt.caught ? 1500 : 940))
          : 1;
      const flight = attempt && !attempt.caught ? Math.min(1, p * 1.65) : p;
      const returning =
        attempt && !attempt.caught ? Math.max(0, (p - 1 / 1.65) / (1 - 1 / 1.65)) : 0;
      const g = ctx.createLinearGradient(0, 0, 0, 355);
      g.addColorStop(0, '#162c43');
      g.addColorStop(1, '#4b6671');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 900, 355);
      ctx.fillStyle = '#ffe3a4';
      ctx.beginPath();
      ctx.arc(790, 60, 29, 0, 2 * Math.PI);
      ctx.fill();
      for (let i = 0; i < 29; i++) {
        ctx.fillRect(12 + ((i * 131) % 873), 11 + ((i * 33) % 108), 2 + (i % 2), 2 + (i % 2));
      }
      for (let i = 0; i < 11; i++) {
        const h = 34 + ((i * 53) % 95);
        ctx.fillStyle = '#28444e';
        ctx.fillRect(i * 91 - 15, 265 - h, 78, h + 100);
        ctx.fillStyle = '#e6b66b';
        ctx.fillRect(i * 91 + 12, 277 - h, 9, 14);
      }
      for (const [i, pos] of NewsEngine.windows.entries()) {
        const x = pos * 9;
        ctx.fillStyle = '#263b43';
        ctx.fillRect(x - 58, 183, 116, 171);
        ctx.fillStyle = palette[i];
        ctx.beginPath();
        ctx.moveTo(x - 72, 185);
        ctx.lineTo(x, 122);
        ctx.lineTo(x + 72, 185);
        ctx.fill();
        ctx.fillStyle = i === order[1] ? '#ffdc88' : '#a8b8a6';
        ctx.fillRect(x - 40, 191, 80, 53);
        ctx.fillStyle = '#5a493e';
        ctx.fillRect(x - 1, 192, 3, 52);
        ctx.fillStyle = '#f7e6c1';
        ctx.font = 'bold 19px Georgia';
        ctx.textAlign = 'center';
        ctx.fillText(NewsEngine.desks[i], x, 271);
        if (pos === target) {
          ctx.fillStyle = '#ffca67';
          ctx.fillText('★', x, 162);
          const cat = cats[1];
          if (cat.complete && cat.naturalWidth)
            ctx.drawImage(cat, 0, 0, 256, 256, x - 36, 185, 72, 63);
        }
      }
      ctx.fillStyle = '#775858';
      ctx.fillRect(0, 315, 900, 40);
      ctx.fillStyle = '#c99561';
      ctx.fillRect(43, 254, 14, 62);
      ctx.fillRect(36, 309, 36, 10);
      const sender = cats[0];
      if (sender.complete && sender.naturalWidth)
        ctx.drawImage(sender, 256, 0, 256, 256, 46, 240, 90, 88);
      ctx.save();
      const end = attempt ? attempt.x * 9 : 58;
      const x = attempt ? 53 + (end - 53) * flight * (1 - returning) : 53,
        y = attempt
          ? 250 -
            40 * flight -
            510 * flight * (1 - flight) +
            40 * returning -
            240 * returning * (1 - returning)
          : 250;
      ctx.translate(x, y);
      if (returning > 0 && returning < 1) {
        ctx.fillStyle = '#d9ab79';
        ctx.beginPath();
        ctx.ellipse(0, -13, 13, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8a6658';
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(15, -26);
        ctx.lineTo(9, -10);
        ctx.fill();
      }
      ctx.rotate(attempt && p < 1 ? p * 3.7 : -0.24);
      ctx.fillStyle = '#fff0c8';
      ctx.fillRect(-16, -11, 33, 22);
      ctx.fillStyle = '#32555a';
      ctx.fillRect(-12, -7, 24, 3);
      ctx.fillRect(-12, -1, 10, 7);
      ctx.fillRect(2, 0, 10, 2);
      ctx.restore();
      if (p < 1) roofAnim = requestAnimationFrame(frame);
    }
    frame(start);
    for (const cat of cats)
      if (!cat.complete)
        cat.addEventListener(
          'load',
          () => {
            if (c.isConnected && !animate) frame(start + 1600);
          },
          { once: true },
        );
  }
  function postcard(run) {
    const c = document.createElement('canvas');
    c.width = 920;
    c.height = 1070;
    const g = c.getContext('2d'),
      ink = ['#85434f', '#306959', '#3e4a78'][run.order[2]];
    g.fillStyle = '#f8edce';
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = ink;
    g.lineWidth = 4;
    g.strokeRect(32, 32, 856, 1006);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = 'bold 65px Georgia';
    g.fillText('The Moonbeam Post', 460, 126);
    g.font = '23px Georgia';
    g.fillText('Michi & Koko  •  Miko Learning Town  •  Night edition', 460, 177);
    g.fillRect(67, 205, 786, 5);
    g.font = 'bold 47px Georgia';
    g.fillText(run.title, 460, 295, 785);
    g.fillStyle = ink;
    g.fillRect(70, 345, 780, 380);
    g.fillStyle = '#ffe4a3';
    g.beginPath();
    g.arc(665, 439, 59, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 32; i++) g.fillRect(96 + ((i * 137) % 715), 375 + ((i * 43) % 149), 4, 4);
    for (let i = 0; i < 8; i++) {
      const x = 100 + i * 95,
        y = 543 + ((i * 31) % 84);
      g.fillStyle = '#ebce97';
      g.beginPath();
      g.moveTo(x - 30, y);
      g.lineTo(x + 16, y - 44);
      g.lineTo(x + 62, y);
      g.fill();
      g.fillRect(x - 21, y, 74, 714 - y);
      g.fillStyle = ink;
      g.fillRect(x + 4, y + 18, 18, 24);
    }
    g.fillStyle = ink;
    g.textAlign = 'left';
    g.font = 'bold 32px Georgia';
    g.fillText(run.desk + ' Desk', 76, 798);
    g.font = '26px Georgia';
    g.fillText(run.ledger[0].copies + ' copies printed in ' + run.ink + ' ink', 76, 853);
    g.fillText('Press receipt ' + run.ledger[0].id + '  •  Turn ' + run.state.turn, 76, 909);
    g.font = '22px Georgia';
    g.fillText('Printed at Moonbeam Newsroom', 76, 990);
    return c;
  }
  return { mount, rooftop, postcard };
})();
