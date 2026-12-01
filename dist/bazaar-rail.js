/* Three physical turnouts on the same track in the 3D and plan views. */
const BazaarRail = (() => {
  const junction = (i) => 1 + 3 * i;
  function path(i, lane) {
    const x = junction(i),
      z = lane ? 1.35 : -1.35;
    return [
      [x, 0],
      [x + 0.42, z],
      [x + 1.62, z],
      [x + 2.15, 0],
      [x + 3, 0],
    ];
  }
  function point(route, f) {
    const lengths = route.slice(1).map(([x, z], i) => Math.hypot(x - route[i][0], z - route[i][1])),
      total = lengths.reduce((a, b) => a + b, 0);
    let d = Math.max(0, Math.min(1, f)) * total;
    for (let i = 0; i < lengths.length; i++) {
      if (d <= lengths[i] || i === lengths.length - 1) {
        const t = d / lengths[i];
        return [
          route[i][0] + (route[i + 1][0] - route[i][0]) * t,
          route[i][1] + (route[i + 1][1] - route[i][1]) * t,
        ];
      }
      d -= lengths[i];
    }
    return route.at(-1);
  }
  function mount(host, turn) {
    let plan = false,
      renderer,
      scene,
      cam,
      cart,
      fox,
      raf,
      ro,
      ride = null,
      position = [1, 0],
      choices = [0, 0, 0],
      passed = 0,
      last = 0,
      manifest,
      groups = [],
      textures = [];
    const fallback = document.createElement('canvas');
    fallback.className = 'rail-plan';
    fallback.setAttribute('aria-label', 'Top-down diagram of three railway switches');
    host.append(fallback);
    const ctx = fallback.getContext('2d');
    function workX(x) {
      return x - 5;
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function world(p, y = 0) {
      return new THREE.Vector3(workX(p[0]), y, p[1]);
    }
    function block(parent, geom, color, x, y, z) {
      const o = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
      o.position.set(x, y, z);
      parent.add(o);
      return o;
    }
    function pole(parent, a, b, r, color) {
      const d = b.clone().sub(a),
        m = block(parent, new THREE.CylinderGeometry(r, r, d.length(), 7), color, 0, 0, 0);
      m.position.copy(a.clone().add(b).multiplyScalar(0.5));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      return m;
    }
    function sprite(file, w, h, x, y, z, atlas = false, parent = scene) {
      const tex = new THREE.TextureLoader().load('assets/' + file);
      textures.push(tex);
      if (atlas) tex.repeat.set(0.25, 1);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
      );
      sp.position.set(x, y, z);
      sp.scale.set(w, h, 1);
      parent.add(sp);
      return sp;
    }
    function sign(text, x, y, z, fg, bg, w = 0.72, h = 0.54) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 112;
      const g = c.getContext('2d');
      g.fillStyle = bg;
      g.fillRect(0, 0, 256, 112);
      g.strokeStyle = fg;
      g.lineWidth = 10;
      g.strokeRect(5, 5, 246, 102);
      g.font = 'bold 61px sans-serif';
      g.fillStyle = fg;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, 128, 59, 225);
      const tex = new THREE.CanvasTexture(c);
      textures.push(tex);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
      sp.scale.set(w, h, 1);
      sp.position.set(x, y, z);
      scene.add(sp);
    }
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setClearColor(0x284a45, 0);
      host.prepend(renderer.domElement);
      scene = new THREE.Scene();
      cam = new THREE.OrthographicCamera(-6, 6, 3.6, -3.6, 0.1, 50);
      cam.position.set(0, 10, 6.7);
      cam.lookAt(0, 0, 0);
      scene.add(new THREE.HemisphereLight(0xfff3cd, 0xb3c9bb, 1.8));
      const sun = new THREE.DirectionalLight(0xffdfa5, 1.4);
      sun.position.set(-5, 9, 4);
      scene.add(sun);
      block(scene, new THREE.BoxGeometry(11.45, 0.38, 5.95), 0x987655, 0, -0.23, 0);
      block(scene, new THREE.BoxGeometry(11.35, 0.11, 5.84), 0xe2c29d, 0, 0.005, 0);
      for (const [x, z] of [
        [-5.1, -2.2],
        [-5.12, 2.1],
        [4.99, 2.17],
      ]) {
        block(scene, new THREE.CylinderGeometry(0.08, 0.14, 0.72, 8), 0x83613f, x, 0.39, z);
        for (const [dx, dy, r] of [
          [0, 0.99, 0.47],
          [-0.29, 0.86, 0.32],
          [0.25, 0.9, 0.34],
        ])
          block(
            scene,
            new THREE.IcosahedronGeometry(r, 1),
            x < 0 ? 0x8da876 : 0xd49366,
            x + dx,
            dy,
            z,
          );
      }
      for (let k = 0; k < 9; k++) {
        const x = -4.6 + k * 1.13;
        block(scene, new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6), 0x967b52, x, 0.27, -2.7);
        if (k < 8)
          pole(
            scene,
            new THREE.Vector3(x, 0.44, -2.7),
            new THREE.Vector3(x + 1.13, 0.44, -2.7),
            0.035,
            0xa27b50,
          );
      }
      for (let i = 0; i < 3; i++) {
        groups[i] = [];
        const x = junction(i);
        for (let lane = 0; lane < 2; lane++) {
          const c = lane ? 0xba6d50 : 0x389082,
            pts = path(i, lane);
          const lamps = [];
          groups[i][lane] = lamps;
          for (let k = 1; k < pts.length; k++) {
            const a = pts[k - 1],
              b = pts[k],
              dx = b[0] - a[0],
              dz = b[1] - a[1],
              len = Math.hypot(dx, dz),
              ox = (-dz / len) * 0.1,
              oz = (dx / len) * 0.1;
            for (const side of [-1, 1])
              pole(
                scene,
                world([a[0] + side * ox, a[1] + side * oz], 0.14),
                world([b[0] + side * ox, b[1] + side * oz], 0.14),
                0.032,
                0x766752,
              );
            for (let t = 0; t < 1; t += 0.26 / len) {
              const px = a[0] + dx * t,
                pz = a[1] + dz * t;
              pole(
                scene,
                world([px - ox * 1.7, pz - oz * 1.7], 0.105),
                world([px + ox * 1.7, pz + oz * 1.7], 0.105),
                0.036,
                0xa57955,
              );
            }
          }
          const z = lane ? 2.16 : -2.04,
            sx = workX(x + 0.98);
          block(scene, new THREE.BoxGeometry(1.42, 0.64, 0.58), 0xe5bc83, sx, 0.38, z);
          block(scene, new THREE.BoxGeometry(1.57, 0.16, 0.82), c, sx, 0.76, z);
          for (const dx of [-0.55, -0.19, 0.19, 0.55])
            block(scene, new THREE.BoxGeometry(0.135, 0.025, 0.84), 0xf1d792, sx + dx, 0.853, z);
          const shade = block(
            scene,
            new THREE.SphereGeometry(0.105, 12, 10),
            0xf9ac73,
            sx - 0.56,
            0.57,
            z + 0.36,
          );
          shade.scale.y = 1.25;
          for (const d of [-0.51, 0.51])
            block(
              scene,
              new THREE.CylinderGeometry(0.045, 0.048, 0.68, 8),
              0x875e45,
              sx + d,
              0.42,
              z - 0.28,
            );
          sign(
            String(i + 1) + (lane ? 'B' : 'A'),
            sx,
            0.48,
            z + 0.38,
            '#fff0c6',
            lane ? '#875237' : '#2e6a5f',
          );
          const lamp = block(
            scene,
            new THREE.SphereGeometry(0.12, 14, 12),
            c,
            workX(x + 0.62),
            0.32,
            pts[1][1],
          );
          lamps.push(lamp);
        }
      }
      cart = new THREE.Group();
      scene.add(cart);
      block(cart, new THREE.BoxGeometry(0.74, 0.34, 0.55), 0xae604a, 0, 0.32, 0);
      block(cart, new THREE.BoxGeometry(0.83, 0.09, 0.63), 0xf5c571, 0, 0.49, 0);
      for (const x of [-0.23, 0.23])
        for (const z of [-0.28, 0.28]) {
          const wheel = block(
            cart,
            new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12),
            0x60494b,
            x,
            0.19,
            z,
          );
          wheel.rotation.x = Math.PI / 2;
        }
      sprite('michi-idle.webp', 0.52, 0.52, -0.14, 0.72, 0, true, cart);
      sprite('koko-idle.webp', 0.52, 0.52, 0.2, 0.7, 0.015, true, cart);
      fox = sprite('tanuki-merchant.webp', 1.2, 1.26, 4.7, 0.97, -1.74);
      sign('GOAL', 4.85, 0.38, 0.65, '#fff1c4', '#895e44', 0.84, 0.37);
    } catch {
      renderer?.dispose();
      renderer?.domElement.remove();
      renderer = null;
      plan = true;
    }
    function scale() {
      const r = host.getBoundingClientRect(),
        w = r.width,
        h = r.height;
      if (!w || !h) return;
      fallback.width = Math.round(w * Math.min(2, devicePixelRatio));
      fallback.height = Math.round(h * Math.min(2, devicePixelRatio));
      if (renderer) {
        const half = Math.max(2.9, 5.98 / (w / h));
        cam.left = (-half * w) / h;
        cam.right = -cam.left;
        cam.top = half;
        cam.bottom = -half;
        cam.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    }
    function drawPlan() {
      const w = fallback.width,
        h = fallback.height,
        t = (x, z) => [((x + 0.6) / 11.2) * w, h * (0.5 + z * 0.205)];
      ctx.fillStyle = '#f5dfba';
      ctx.fillRect(0, 0, w, h);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.font = 'bold ' + Math.max(14, w * 0.024) + 'px sans-serif';
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++)
        for (let n = 0; n < 2; n++) {
          ctx.strokeStyle = n === choices[i] ? (n ? '#a85f42' : '#277969') : '#a69a81';
          ctx.lineWidth = ((n === choices[i] ? 6 : 3) * w) / 660;
          ctx.beginPath();
          path(i, n).forEach(([x, z], j) => {
            const p = t(x, z);
            j ? ctx.lineTo(...p) : ctx.moveTo(...p);
          });
          ctx.stroke();
          const [x, y] = t(junction(i) + 1, n ? 1.94 : -1.82);
          ctx.fillStyle = '#463b38';
          ctx.fillText(i + 1 + (n ? 'B' : 'A'), x, y);
        }
      const [cx, cy] = t(...position);
      ctx.fillStyle = '#883d48';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(9, w * 0.018), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff4d9';
      ctx.fillText('🐾', cx, cy + w * 0.007);
    }
    function frame(t) {
      last = t;
      if (ride) {
        const f = Math.min(1, (t - ride.at) / ride.duration);
        position = point(ride.route, f);
        if (f === 1) {
          const cb = ride.done;
          ride = null;
          cb();
        }
      }
      if (plan) drawPlan();
      else if (renderer) {
        cart.position.copy(world(position));
        fox.position.y = 0.97 + (reduced ? 0 : 0.045 * Math.sin(t / 440));
        renderer.render(scene, cam);
      }
      raf = requestAnimationFrame(frame);
    }
    function update(m, points, i) {
      manifest = m;
      choices = [...points];
      passed = i;
      for (let j = 0; j < groups.length; j++)
        for (let k = 0; k < 2; k++)
          for (const lamp of groups[j][k]) {
            lamp.material.emissive.setHex(k === choices[j] ? 0x9b741e : 0x000000);
            lamp.scale.setScalar(k === choices[j] ? 1.2 : 0.68);
          }
      fallback.hidden = !plan;
      if (renderer) renderer.domElement.hidden = plan;
    }
    function pick(e) {
      const rect = host.getBoundingClientRect();
      let x = ((e.clientX - rect.left) / rect.width) * 11.2 - 0.6;
      if (!plan && renderer) {
        const ray = new THREE.Raycaster();
        ray.setFromCamera(
          new THREE.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            1 - ((e.clientY - rect.top) / rect.height) * 2,
          ),
          cam,
        );
        const v = new THREE.Vector3();
        if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v)) x = v.x + 5;
      }
      const i = Math.max(0, Math.min(2, Math.floor((x - 0.45) / 3)));
      if (manifest && i >= passed) turn(i);
    }
    host.addEventListener('click', pick);
    ro = new ResizeObserver(scale);
    ro.observe(host);
    scale();
    raf = requestAnimationFrame(frame);
    const set = (i) => {
      ride = null;
      position = [junction(i), 0];
    };
    function drive(i, lane, done) {
      ride = { route: path(i, lane), duration: reduced ? 100 : 720, at: performance.now(), done };
    }
    function toggle() {
      if (renderer) plan = !plan;
      update(manifest, choices, passed);
    }
    function close() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener('click', pick);
      scene?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
      textures.forEach((t) => t.dispose());
      renderer?.dispose();
      renderer?.forceContextLoss();
      host.replaceChildren();
    }
    return { update, set, drive, toggle, close, can3D: !!renderer };
  }
  return { path, point, mount };
})();
