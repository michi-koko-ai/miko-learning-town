const FlightStage = (function () {
  function mount(host) {
    const T = window.THREE;
    let renderer;
    try {
      if (T) renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {}
    if (!renderer) {
      const c = document.createElement('canvas');
      host.replaceChildren(c);
      c.width = 840;
      c.height = 390;
      return {
        show(f, g, n) {
          const d = c.getContext('2d');
          d.clearRect(0, 0, 840, 390);
          d.fillStyle = '#172944';
          d.fillRect(0, 0, 840, 390);
          for (let t = 0; t <= n; t++) {
            const px = 70 + (t * 700) / n;
            d.strokeStyle = t === n ? '#fbd07b' : '#9e87bb';
            d.beginPath();
            d.ellipse(px, 195, 28, 108, 0, 0, Math.PI * 2);
            d.stroke();
          }
          const trail = (rows, color, r) => {
            const coords = [
              [70, 195],
              ...rows.map((v) => [
                70 + ((v.t + 1) * 700) / n,
                195 + Math.min(2, Math.max(-2, v.next)) * 55,
              ]),
            ];
            d.beginPath();
            coords.forEach(([x, y], i) => (i ? d.lineTo(x, y) : d.moveTo(x, y)));
            d.strokeStyle = color;
            d.stroke();
            const [x, y] = coords.at(-1);
            d.fillStyle = color;
            d.beginPath();
            d.arc(x, y, r, 0, 7);
            d.fill();
          };
          if (g) trail(g.rows, '#a1d5de', 7);
          trail(f.rows, '#ffe98b', 11);
        },
        dispose() {},
      };
    }
    const canvas = renderer.domElement;
    host.replaceChildren(canvas);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new T.Scene();
    scene.background = new T.Color(0x34365d);
    scene.fog = new T.FogExp2(0x505272, 0.027);
    const cam = new T.PerspectiveCamera(45, 2, 0.1, 90);
    scene.add(new T.HemisphereLight(0xffdfbf, 0xa1a3d0, 1.8));
    const moon = new T.DirectionalLight(0xffdfa9, 1.2);
    moon.position.set(-3, 8, 4);
    scene.add(moon);
    const mat = (color, basic = false) =>
      basic
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({ color, roughness: 0.78 });
    function add(geo, m, x, y, z, to = scene) {
      const o = new T.Mesh(geo, m);
      o.position.set(x, y, z);
      to.add(o);
      return o;
    }
    const bark = mat(0x784f59),
      leaves = mat(0x54867a),
      pale = mat(0x86719c),
      water = mat(0x405f81, true),
      gold = mat(0xffdc78, true),
      lilac = mat(0xb9a0ee, true);
    add(new T.BoxGeometry(110, 0.4, 120), water, 0, -0.55, -20);
    for (let i = 0; i < 30; i++) {
      const side = i % 2 ? 1 : -1,
        z = 4 - Math.floor(i / 2) * 3.25,
        x = side * (6.8 + Math.sin(i * 13) * 1.1);
      add(new T.CylinderGeometry(0.18, 0.38, 3.2, 7), bark, x, 1.1, z);
      const crown = add(new T.IcosahedronGeometry(1.55, 1), i % 3 ? leaves : pale, x, 3.1, z);
      crown.scale.set(1.28, 0.86, 1.12);
      add(new T.BoxGeometry(0.9, 0.25, 0.66), leaves, side * 3.25, -0.13, z);
      if (i % 3 === 0) add(new T.SphereGeometry(0.07, 6, 5), lilac, x * 0.75, 1.3 + Math.cos(i), z);
    }
    // Batched willow fronds and moonlit ripples keep the pond detailed on mobile.
    const fronds = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), mat(0x668e81), 120);
    const ripples = new T.InstancedMesh(new T.SphereGeometry(1, 8, 4), mat(0x7891aa, true), 120);
    const place = new T.Object3D();
    for (let i = 0; i < 120; i++) {
      const tree = Math.floor(i / 4),
        side = tree % 2 ? 1 : -1,
        z = 4 - Math.floor(tree / 2) * 3.25,
        x = side * (6.8 + Math.sin(tree * 13) * 1.1),
        a = (i * Math.PI) / 2 + 0.47 * tree;
      place.position.set(x + 1.4 * Math.cos(a), 2.25 + 0.3 * Math.cos(i), z + 1.0 * Math.sin(a));
      place.scale.set(0.26, 1.12, 0.33);
      place.rotation.set(0, 0, 0.13 * Math.cos(a));
      place.updateMatrix();
      fronds.setMatrixAt(i, place.matrix);
      place.position.set(Math.sin(i * 4.7) * 6.2, -0.335, 5 - (i % 43) + 0.3 * Math.sin(i));
      place.scale.set(0.18 + 0.23 * (1 + Math.sin(i * 3.1)), 0.015, 0.028);
      place.rotation.set(0, 0, 0);
      place.updateMatrix();
      ripples.setMatrixAt(i, place.matrix);
    }
    scene.add(fronds, ripples);
    for (let i = 0; i < 58; i++) {
      const x = Math.sin(i * 76.1) * 32,
        y = 5 + Math.abs(Math.sin(i * 2.3)) * 10,
        z = -27 - (i % 24);
      add(
        new T.SphereGeometry(i % 6 === 0 ? 0.075 : 0.035, 5, 4),
        i % 3 === 0 ? gold : lilac,
        x,
        y,
        z,
      );
    }
    const rings = [];
    const amberHoop = mat(0xebbb7a, true);
    for (let j = 0; j <= 6; j++) {
      const z = -j * 3.8;
      const gate = new T.Group();
      scene.add(gate);
      const hoop = add(new T.TorusGeometry(2.2, 0.049, 7, 52), amberHoop, 0, 1.25, z, gate);
      hoop.scale.y = 0.77;
      rings.push({ gate, hoop });
      add(new T.BoxGeometry(0.12, 1.2, 0.16), bark, -2.2, 0.25, z, gate);
      add(new T.BoxGeometry(0.12, 1.2, 0.16), bark, 2.2, 0.25, z, gate);
      for (const side of [-1, 1])
        add(new T.SphereGeometry(0.12, 8, 5), gold, side * 2.15, 1.28, z, gate);
    }
    add(new T.SphereGeometry(1.1, 24, 20), mat(0xffe5b1, true), -9, 8, -28);
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = glowCanvas.height = 64;
    const pen = glowCanvas.getContext('2d'),
      halo = pen.createRadialGradient(32, 32, 1, 32, 32, 32);
    halo.addColorStop(0, 'rgba(255,247,177,.92)');
    halo.addColorStop(0.32, 'rgba(255,210,94,.52)');
    halo.addColorStop(1, 'rgba(255,196,78,0)');
    pen.fillStyle = halo;
    pen.fillRect(0, 0, 64, 64);
    const haloTexture = new T.CanvasTexture(glowCanvas);
    function bug(isGhost) {
      const obj = new T.Group(),
        wings = [];
      scene.add(obj);
      const face = mat(isGhost ? 0x92cfdb : 0xfbc37f, true),
        eyes = mat(0x332e46, true),
        cheek = mat(isGhost ? 0x6a9fad : 0xe68a81, true),
        coat = mat(isGhost ? 0x629eba : 0x9d623f);
      const belly = add(
        new T.SphereGeometry(0.29, 16, 12),
        isGhost ? mat(0xa0e0dd, true) : gold,
        0,
        -0.02,
        -0.19,
        obj,
      );
      belly.scale.set(1, 0.82, 1.65);
      const aura = new T.Sprite(
        new T.SpriteMaterial({
          map: haloTexture,
          transparent: true,
          opacity: isGhost ? 0.22 : 0.55,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      aura.scale.set(1.55, 1.55, 1);
      aura.position.set(0, -0.04, -0.3);
      obj.add(aura);
      const head = add(new T.SphereGeometry(0.29, 18, 14), face, 0, 0.12, 0.22, obj);
      head.scale.set(1.1, 1, 0.87);
      const smile = add(
        new T.TorusGeometry(0.055, 0.013, 6, 14, Math.PI),
        eyes,
        0,
        0.085,
        0.46,
        obj,
      );
      smile.rotation.z = Math.PI;
      for (const side of [-1, 1]) {
        add(new T.SphereGeometry(0.044, 8, 6), eyes, side * 0.115, 0.155, 0.445, obj);
        add(
          new T.SphereGeometry(0.012, 6, 5),
          mat(0xfffbe8, true),
          side * 0.115 - 0.009,
          0.173,
          0.48,
          obj,
        );
        const blush = add(
          new T.SphereGeometry(0.049, 8, 6),
          cheek,
          side * 0.203,
          0.091,
          0.398,
          obj,
        );
        blush.scale.set(1, 0.5, 0.45);
        const stalk = add(
          new T.CylinderGeometry(0.015, 0.014, 0.19, 5),
          coat,
          side * 0.125,
          0.427,
          0.21,
          obj,
        );
        stalk.rotation.z = -side * 0.42;
        add(
          new T.SphereGeometry(0.042, 7, 5),
          isGhost ? lilac : gold,
          side * 0.162,
          0.517,
          0.21,
          obj,
        );
        const wing = add(
          new T.SphereGeometry(0.26, 12, 8),
          mat(isGhost ? 0xc1dce9 : 0xffebcb, true),
          side * 0.32,
          0.16,
          -0.1,
          obj,
        );
        wing.scale.set(1.25, 0.16, 1.55);
        wings.push(wing);
      }
      return { obj, wings };
    }
    const hero = bug(false),
      ghost = bug(true);
    hero.obj.scale.setScalar(1.28);
    ghost.obj.scale.setScalar(0.83);
    let raf = 0,
      state = null,
      progress = 1,
      lastKey = '',
      lastCount = 0;
    function laneAt(rows, k) {
      return k ? rows[Math.min(k, rows.length) - 1]?.next || 0 : 0;
    }
    function pose(b, rows, amount, offset) {
      const t = Math.min(rows.length, Math.max(0, amount)),
        lo = Math.floor(t),
        hi = Math.ceil(t),
        phase = t - lo,
        prev = laneAt(rows, lo);
      let lane = prev;
      if (hi > lo) {
        const r = rows[lo],
          move = Math.min(1, phase / 0.6),
          gust = Math.max(0, (phase - 0.6) / 0.4);
        lane = prev + r.action * move + r.gust * gust;
      }
      b.obj.position.set(
        Math.max(-2.25, Math.min(2.25, lane)) * 1.32 + offset,
        1.05 + (offset ? 0.55 : 0) + Math.sin(t * Math.PI * 2) * 0.08,
        -t * 3.8,
      );
      b.obj.rotation.z = hi > lo ? (prev - lane) * 0.19 : 0;
      b.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.2 + Math.sin(t * 34) * 0.45)));
    }
    function paint() {
      if (!state) return;
      const { f, g, n, animate } = state,
        t = animate ? Math.max(0, f.rows.length - 1 + progress) : f.rows.length;
      pose(hero, f.rows, t, 0);
      ghost.obj.visible = !!g;
      if (g) pose(ghost, g.rows, Math.min(t, g.rows.length), -0.63);
      for (let j = 0; j < rings.length; j++) {
        rings[j].gate.visible = j <= n && j >= Math.floor(t);
        rings[j].hoop.material = j === n ? gold : amberHoop;
      }
      const z = -t * 3.8;
      cam.position.set(0.85 + 0.34 * hero.obj.position.x, 2.55, z + 5.2);
      cam.lookAt(0, 1.35, z - 2.35);
      renderer.render(scene, cam);
    }
    const size = () => {
      const w = Math.max(1, host.clientWidth),
        h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      paint();
    };
    const observer = new ResizeObserver(size);
    observer.observe(host);
    size();
    function show(f, g, n, key) {
      cancelAnimationFrame(raf);
      const animate =
        !matchMedia('(prefers-reduced-motion: reduce)').matches &&
        key === lastKey &&
        f.rows.length === lastCount + 1;
      state = { f, g, n, animate };
      lastKey = key;
      lastCount = f.rows.length;
      progress = animate ? 0 : 1;
      const start = performance.now();
      function tick(now) {
        progress = animate ? Math.min(1, (now - start) / 500) : 1;
        paint();
        if (progress < 1) raf = requestAnimationFrame(tick);
      }
      tick(start);
    }
    return {
      show,
      dispose() {
        cancelAnimationFrame(raf);
        observer.disconnect();
        const mats = new Set();
        scene.traverse((o) => {
          o.geometry?.dispose();
          if (o.material) mats.add(o.material);
        });
        mats.forEach((m) => m.dispose());
        haloTexture.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      },
    };
  }
  return { mount };
})();
