const LakeStage = (() => {
  const dx = 2.45,
    dz = 1.55,
    X = (x) => (x - 1) * dx,
    Z = (y) => (1.5 - y) * dz;
  function mount(host, onTile) {
    const T = window.THREE;
    if (!T) return null;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      return null;
    }
    let dead = false,
      frame = 0,
      current = null,
      oldPos = null,
      leap = null,
      animStart = 0,
      lastPaint = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches,
      scene = new T.Scene(),
      cam = new T.OrthographicCamera(-5, 5, 3.5, -3.5, 0.1, 80);
    cam.position.set(0, 8.6, 8.3);
    cam.lookAt(0, 0.18, -0.3);
    renderer.setClearColor(0, 0);
    renderer.setPixelRatio(Math.min(1.65, devicePixelRatio || 1));
    renderer.domElement.setAttribute(
      'aria-label',
      'Mirror lake. Tap a neighboring lily or paddle with the direction controls.',
    );
    host.append(renderer.domElement);
    const art = [],
      labels = [],
      loader = new T.TextureLoader(),
      tiles = [];
    scene.add(new T.HemisphereLight(0xfff1da, 0x40778c, 2.35));
    const light = new T.DirectionalLight(0xffe3bb, 2.1);
    light.position.set(-6, 9, 4);
    scene.add(light);
    function mesh(geo, color, x, y, z, parent = scene) {
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.76 }));
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    }
    const box = (w, h, d, c, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), c, x, y, z, p);
    const cyl = (a, b, h, n, c, x, y, z, p) =>
      mesh(new T.CylinderGeometry(a, b, h, n), c, x, y, z, p);
    function spr(file, w, h, x, y, z, atlas = false, parent = scene) {
      const tex = loader.load('assets/' + file, () => {
        if (!dead) paint(performance.now());
      });
      tex.colorSpace = T.SRGBColorSpace;
      if (atlas) tex.repeat.x = 0.25;
      art.push(tex);
      const s = new T.Sprite(
        new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
      );
      s.scale.set(w, h, 1);
      s.position.set(x, y, z);
      parent.add(s);
      return s;
    }
    function ring(x, y, z, r, color) {
      const q = mesh(new T.TorusGeometry(r, 0.047, 7, 42), color, x, y, z);
      q.rotation.x = -Math.PI / 2;
      return q;
    }
    function boardSign(text, bg) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 82;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffe4a3';
      ctx.fillRect(0, 0, 256, 82);
      ctx.fillStyle = bg;
      ctx.fillRect(5, 5, 246, 72);
      ctx.fillStyle = '#fff9e2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 40px Georgia';
      ctx.fillText(text, 128, 43);
      const tx = new T.CanvasTexture(c);
      tx.colorSpace = T.SRGBColorSpace;
      art.push(tx);
      return tx;
    }
    const textures = {
      carry: boardSign('Carry', '#27535c'),
      fire: boardSign('Fire', '#9b513a'),
      shelve: boardSign('Shelve', '#60446c'),
    };
    const water = box(15, 0.1, 9.8, 0x287381, 0, -0.2, 0);
    water.material.transparent = true;
    water.material.opacity = 0.8;
    water.material.depthWrite = false;
    water.renderOrder = -2;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const x = side * (4.65 + 0.18 * (j % 2)),
          z = -2.6 + j * 1.15;
        const leaf = cyl(0.35, 0.32, 0.05, 12, 0x639b80, x, -0.08, z);
        leaf.scale.z = 0.75;
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5;
          const petal = mesh(
            new T.SphereGeometry(0.13, 7, 5),
            k % 2 ? 0xf0a4b8 : 0xf5c2ca,
            x + Math.cos(a) * 0.1,
            0.03,
            z + Math.sin(a) * 0.1,
          );
          petal.scale.set(0.55, 1.1, 0.8);
          petal.rotation.z = Math.cos(a) * 0.55;
        }
        cyl(0.055, 0.052, 0.08, 7, 0xf3cf73, x, 0.13, z);
      }
    }
    for (let i = 0; i < 49; i++) {
      const xx = ((i * 59) % 142) / 11 - 6.4,
        zz = ((i * 33) % 87) / 11 - 3.9;
      box(0.18 + ((i * 7) % 20) / 45, 0.015, 0.026, i % 3 ? 0x75acaa : 0xf6ce8f, xx, -0.133, zz);
    }
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 3; x++) {
        const gate = y === 3,
          xx = X(x),
          zz = Z(y),
          pad = cyl(
            gate ? 0.93 : 0.74,
            gate ? 0.82 : 0.61,
            0.26,
            gate ? 8 : 13,
            gate ? 0xb7aa8f : 0x92bc90,
            xx,
            0.04,
            zz,
          );
        pad.userData.cell = [x, y];
        tiles.push(pad);
        if (!gate) {
          const vein = box(0.72, 0.024, 0.035, 0x5e9777, xx, 0.182, zz);
          vein.rotation.y = -0.47;
          if ((x + y) % 2 === 0) {
            for (let j = 0; j < 5; j++) {
              const a = j * Math.PI * 0.4;
              cyl(
                0.085,
                0.025,
                0.12,
                5,
                0xe6a7b6,
                xx - 0.42 + Math.cos(a) * 0.075,
                0.22,
                zz + 0.12 + Math.sin(a) * 0.075,
              );
            }
          }
          if (y < 3) {
            for (const off of [-0.15, 0.15])
              box(0.075, 0.05, 0.64, 0x967851, xx + off, -0.015, zz - 0.8);
          }
        } else {
          for (const side of [-0.59, 0.59]) {
            cyl(0.064, 0.092, 1.2, 8, 0x843f4e, xx + side, 0.68, zz - 0.28);
            cyl(0.12, 0.1, 0.07, 8, 0xdcb387, xx + side, 1.13, zz - 0.28);
          }
          box(1.65, 0.14, 0.18, 0x9b4b54, xx, 1.32, zz - 0.28);
          box(1.77, 0.065, 0.22, 0x554366, xx, 1.42, zz - 0.28);
          const sign = new T.Sprite(
            new T.SpriteMaterial({ map: textures.carry, depthWrite: false }),
          );
          sign.position.set(xx, 1.82, zz - 0.23);
          sign.scale.set(1.76, 0.56, 1);
          scene.add(sign);
          labels.push(sign);
        }
        if (x < 2) {
          for (const off of [-0.13, 0.13])
            box(1.18, 0.05, 0.07, 0xa18d65, xx + 1.24, -0.01, zz + off);
        }
      }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const xx = side * (4.25 + 0.29 * (i % 2)),
          zz = -2.8 + i * 1.55;
        cyl(0.32, 0.42, 0.36, 7, 0x81978c, xx, 0.06, zz);
        cyl(0.045, 0.058, 0.93, 7, 0x695346, xx, 0.72, zz);
        cyl(0.17, 0.13, 0.29, 8, 0xffc679, xx, 1.15, zz);
        cyl(0.21, 0.1, 0.075, 8, 0x77596a, xx, 1.34, zz);
      }
    }
    const danger = ring(0, 0.205, 0, 0.67, 0xf37965),
      home = ring(0, 0.214, 0, 0.53, 0xffe4a1);
    const boat = new T.Group();
    scene.add(boat);
    const hull = cyl(0.53, 0.39, 0.24, 6, 0xffcc86, 0, 0.23, 0, boat);
    hull.scale.set(1.55, 1, 0.82);
    const bow = mesh(new T.ConeGeometry(0.28, 0.52, 4), 0xffdfa6, 0.62, 0.26, 0, boat);
    bow.rotation.z = -Math.PI / 2;
    spr('michi-idle.webp', 0.93, 0.93, -0.23, 0.77, 0, true, boat);
    spr('koko-idle.webp', 0.87, 0.87, 0.23, 0.74, -0.035, true, boat);
    const guardian = spr('mirror-carp.webp', 1.44, 1.44, 4.12, 1.22, -0.68);
    function resize() {
      if (dead) return;
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      const aspect = w / h,
        half = Math.max(3.65, 4.26 / aspect);
      cam.left = -half * aspect;
      cam.right = half * aspect;
      cam.top = half;
      cam.bottom = -half;
      cam.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      paint(performance.now());
    }
    function paint(now) {
      if (dead || !current) return;
      const k = reduced ? 1 : Math.min(1, (now - animStart) / 180),
        ease = 1 - (1 - k) * (1 - k);
      boat.position.set(
        oldPos.x + (X(current.x) - oldPos.x) * ease,
        0.06 * Math.sin(k * Math.PI),
        oldPos.z + (Z(current.y) - oldPos.z) * ease,
      );
      const t = leap && !reduced ? Math.min(1, (now - leap.start) / 590) : 1;
      const reach = Math.sin(t * Math.PI);
      guardian.position.set(
        4.12 + (leap ? X(leap.x) - 4.12 : 0) * reach,
        1.19 + (reduced ? 0 : Math.sin(now / 570) * 0.09) + Math.sin(t * 2 * Math.PI) * 0.34,
        -0.68 + (leap ? Z(leap.y) + 0.68 : 0) * reach,
      );
      guardian.material.rotation = -0.3 * Math.sin(t * 2 * Math.PI);
      danger.scale.setScalar(reduced ? 1 : 1 + 0.07 * Math.sin(now / 170));
      renderer.render(scene, cam);
    }
    function tick(now) {
      if (dead) return;
      if (!document.hidden && host.clientWidth && now - lastPaint > 45) {
        paint(now);
        lastPaint = now;
      }
      frame = requestAnimationFrame(tick);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    const caster = new T.Raycaster(),
      point = new T.Vector2();
    function tap(e) {
      if (!current || current.phase !== 'paddle') return;
      const b = renderer.domElement.getBoundingClientRect();
      point.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
      caster.setFromCamera(point, cam);
      const hit = caster.intersectObjects(tiles, false)[0];
      if (hit) onTile(...hit.object.userData.cell);
    }
    renderer.domElement.addEventListener('pointerup', tap);
    resize();
    if (!reduced) frame = requestAnimationFrame(tick);
    return {
      update(s) {
        oldPos = current ? { x: boat.position.x, z: boat.position.z } : { x: X(s.x), z: Z(s.y) };
        if (current && current.wave === s.wave && s.beat > current.beat)
          leap = { ...current.splash, start: performance.now() };
        current = {
          x: s.x,
          y: s.y,
          phase: s.phase,
          beat: s.beat,
          wave: s.wave,
          splash: LakeGame.wake(s),
        };
        animStart = performance.now();
        const q = LakeGame.wake(s);
        danger.position.set(X(q.x), 0.212, Z(q.y));
        danger.visible = s.phase === 'paddle';
        home.position.set(X(s.x), 0.219, Z(s.y));
        LakeGame.docks(s).forEach((key, i) => {
          labels[i].material.map = textures[key];
        });
        paint(animStart);
      },
      point(x, y) {
        const v = new T.Vector3(X(x), 0.177, Z(y)).project(cam);
        return { x: ((v.x + 1) * host.clientWidth) / 2, y: ((1 - v.y) * host.clientHeight) / 2 };
      },
      dispose() {
        dead = true;
        cancelAnimationFrame(frame);
        observer.disconnect();
        renderer.domElement.removeEventListener('pointerup', tap);
        scene.traverse((obj) => {
          obj.geometry?.dispose();
          obj.material?.dispose();
        });
        art.forEach((t) => t.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      },
    };
  }
  return { mount };
})();
