const ClueMap = (() => {
  const E = ClueEngine,
    names = ['West', 'North', 'East', 'South'],
    colors = ['#e8a279', '#e8c76d', '#9bcab2', '#bdb2e6'];
  let renderer,
    scene,
    camera,
    michi,
    observer,
    frame = 0,
    host;
  const scale = 1.06,
    coord = (n) => (n - 4) * scale;
  function build() {
    const T = window.THREE;
    renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(1.65, devicePixelRatio || 1));
    scene = new T.Scene();
    scene.background = new T.Color(0x234f46);
    camera = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 80);
    camera.position.set(0, 13, 6);
    camera.lookAt(0, 0, 0);
    scene.add(new T.HemisphereLight(0xffedc4, 0x839996, 1.4));
    scene.add(new T.AmbientLight(0xffefce, 0.75));
    const light = new T.DirectionalLight(0xffcf8e, 1.6);
    light.position.set(-3, 8, 7);
    scene.add(light);
    const blocks = new Map();
    function box(w, h, d, color, x, y, z) {
      const key = [w, h, d, color].join('/');
      if (!blocks.has(key)) blocks.set(key, { w, h, d, color, poses: [] });
      blocks.get(key).poses.push([x, y, z]);
    }
    E.map.forEach((line, z) =>
      Array.from(line).forEach((tile, x) => {
        const px = coord(x),
          pz = coord(z),
          wall = tile === '#',
          hash = (x * 19 + z * 7) % 5;
        box(
          1.02,
          0.15,
          1.02,
          wall ? 0x365a4d : [0x9fa181, 0xb8ab8b, 0xa7ac91, 0xcdba98, 0xafaf92][hash],
          px,
          -0.12,
          pz,
        );
        if (wall) {
          const h = 0.28 + hash * 0.07;
          box(1.01, h, 0.99, hash % 2 ? 0x607961 : 0x6c8168, px, h / 2 - 0.05, pz);
          box(0.97, 0.08, 0.94, 0x7e976f, px, h, pz);
          if (hash === 1 || hash === 3)
            box(0.19, 0.2, 0.17, 0xe5b67a, px + 0.21, h + 0.12, pz - 0.13);
        }
      }),
    );
    for (const [i, r] of E.rooms.entries()) {
      box(0.89, 0.13, 0.65, colors[i], coord(r[0]), 0.025, coord(r[1]) - 0.12);
      box(0.57, 0.4, 0.23, 0x745140, coord(r[0]), 0.23, coord(r[1]) - 0.35);
      for (let b = 0; b < 4; b++)
        box(
          0.075,
          0.17,
          0.13,
          [0xd19868, 0xe1bc78, 0x86b09e, 0xb5a0c4][b],
          coord(r[0]) - 0.16 + 0.1 * b,
          0.39,
          coord(r[1]) - 0.215,
        );
    }
    box(0.9, 0.12, 0.86, 0xf5c370, 0, 0, 0);
    const matrix = new T.Matrix4();
    for (const b of blocks.values()) {
      const mesh = new T.InstancedMesh(
        new T.BoxGeometry(b.w, b.h, b.d),
        new T.MeshStandardMaterial({ color: b.color, roughness: 0.85 }),
        b.poses.length,
      );
      b.poses.forEach((v, i) => mesh.setMatrixAt(i, matrix.makeTranslation(...v)));
      scene.add(mesh);
    }
    const load = new T.TextureLoader();
    function cat(name, size) {
      const tex = load.load('assets/' + name + '-idle.webp', () => {
        if (host?.isConnected) renderer.render(scene, camera);
      });
      tex.repeat.set(0.25, 1);
      const sprite = new T.Sprite(
        new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
      );
      sprite.scale.set(size, size, 1);
      scene.add(sprite);
      return sprite;
    }
    michi = cat('michi', 1.15);
    const koko = cat('koko', 1.03);
    koko.position.set(0.49, 0.56, -0.2);
    for (const [i, r] of E.rooms.entries()) {
      const beacon = new T.Mesh(
        new T.OctahedronGeometry(0.16),
        new T.MeshStandardMaterial({
          color: colors[i],
          emissive: colors[i],
          emissiveIntensity: 0.32,
        }),
      );
      beacon.position.set(coord(r[0]), 0.82, coord(r[1]) - 0.32);
      scene.add(beacon);
    }
  }
  function detach() {
    observer?.disconnect();
    cancelAnimationFrame(frame);
    host = null;
  }
  function paint(el, p, previous) {
    detach();
    host = el;
    if (!el) return;
    try {
      if (!renderer) build();
    } catch {
      el.innerHTML = '<canvas aria-label="Top-down archive map"></canvas>';
      const c = el.firstChild;
      c.width = 680;
      c.height = 430;
      const g = c.getContext('2d');
      drawGrid(g, 110, 12, 45, p, []);
      return;
    }
    el.replaceChildren(renderer.domElement);
    renderer.domElement.setAttribute(
      'aria-label',
      'Michi walks a tiled catacomb with four glowing archive shelves and Koko at the center.',
    );
    function resize() {
      if (host !== el || !el.isConnected) return;
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const a = w / h,
        v = Math.max(4.95, 5.12 / a);
      camera.left = -v * a;
      camera.right = v * a;
      camera.top = v;
      camera.bottom = -v;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    }
    observer = new ResizeObserver(resize);
    observer.observe(el);
    const from = previous || p,
      t0 = performance.now();
    function tick(t) {
      if (host !== el || !el.isConnected) return;
      const k = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 1
        : Math.min(1, (t - t0) / 140);
      michi.position.set(
        coord(from[0] + (p[0] - from[0]) * k),
        0.62 + Math.sin(k * Math.PI) * 0.09,
        coord(from[1] + (p[1] - from[1]) * k) + 0.12,
      );
      resize();
      if (k < 1) frame = requestAnimationFrame(tick);
    }
    tick(t0);
  }
  function drawGrid(g, ox, oy, size, p, trail) {
    const at = (q, i) => [ox + (q[0] + 0.5) * size, oy + (q[1] + 0.5) * size][i];
    E.map.forEach((line, y) =>
      Array.from(line).forEach((v, x) => {
        g.fillStyle = v === '#' ? '#57735d' : '#e3d3a5';
        g.fillRect(ox + x * size, oy + y * size, size - 1, size - 1);
      }),
    );
    g.lineWidth = size * 0.14;
    g.strokeStyle = '#438e7e';
    g.beginPath();
    [E.home, ...trail].forEach((q, i) => {
      if (!i) g.moveTo(at(q, 0), at(q, 1));
      else g.lineTo(at(q, 0), at(q, 1));
    });
    g.stroke();
    for (const [i, q] of E.rooms.entries()) {
      g.fillStyle = colors[i];
      g.fillRect(at(q, 0) - size * 0.37, at(q, 1) - size * 0.34, size * 0.74, size * 0.68);
      g.fillStyle = '#254739';
      g.textAlign = 'center';
      g.font = 'bold ' + Math.round(size * 0.39) + 'px Georgia';
      g.fillText(names[i][0], at(q, 0), at(q, 1) + size * 0.16);
    }
    g.fillStyle = '#883e37';
    g.beginPath();
    g.arc(at(p, 0), at(p, 1), size * 0.2, 0, Math.PI * 2);
    g.fill();
  }
  function postcard(data) {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 990;
    const g = c.getContext('2d'),
      w = E.expedition(data.config);
    g.fillStyle = '#f6ecd1';
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#a28b58';
    g.lineWidth = 5;
    g.strokeRect(25, 25, 850, 940);
    g.fillStyle = '#294e40';
    g.font = 'bold 52px Georgia';
    g.textAlign = 'center';
    g.fillText('The Lost Clue Atlas', 450, 112);
    g.font = '28px Georgia';
    g.fillText(w.object + ' · ' + E.ticket(data.config), 450, 162);
    let q = E.home;
    const path = [];
    for (const a of data.actions) {
      if (E.directions[a]) {
        q = E.tile(q, a);
        path.push(q);
      }
    }
    drawGrid(g, 163, 204, 64, data.state.position, path);
    g.textAlign = 'left';
    g.fillStyle = '#294e40';
    g.font = 'bold 29px Georgia';
    g.fillText(data.state.delivered ? 'Filed with Koko' : 'Expedition in progress', 75, 846);
    g.font = '23px Georgia';
    g.fillText(
      'Pinned source ' + (data.state.pinned || 'none') + ' · ' + data.state.steps + ' walked tiles',
      75,
      894,
    );
    g.fillText('Catacomb of Lost Clues · Miko Learning Town', 75, 936);
    return c;
  }
  return { paint, detach, postcard };
})();
