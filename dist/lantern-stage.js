/* Three.js festival-floor view. The tile plan exposes the same walls, contacts and controls. */
const LanternStage = (() => {
  function mount(host, map, onTile) {
    const E = LanternEngine,
      colors = [0xf8bc56, 0xe9a5cf, 0x7ed2c2],
      grid = document.createElement('div');
    grid.className = 'fox-grid';
    grid.setAttribute('aria-label', 'Dungeon floor plan');
    host.append(grid);
    let state,
      plan = false,
      renderer,
      scene,
      camera,
      frame,
      observer,
      cat,
      fox,
      tiles = [],
      boxes = [],
      targetFox = 0,
      fxStart = -1000,
      textures = [],
      seals = [],
      badges = [],
      time = 0;
    const key = (p) => [(p % 9) - 4, Math.floor(p / 9) - 3.5];
    for (let p = 0; p < 72; p++) {
      const [x, y] = E.xy(p);
      const el = document.createElement(map.grid[y][x] === '#' ? 'span' : 'button');
      el.className = 'tile';
      if (el.tagName === 'BUTTON') {
        el.type = 'button';
        el.addEventListener('click', () => onTile(p));
      } else el.classList.add('wall');
      grid.append(el);
      tiles[p] = el;
    }
    const texture = (img) => {
      const tex = new THREE.TextureLoader().load('assets/' + img);
      textures.push(tex);
      return tex;
    };
    function label(text, color, bg) {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 116;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 320, 116);
      ctx.lineWidth = 8;
      ctx.strokeStyle = color;
      ctx.strokeRect(4, 4, 312, 108);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.font = 'bold ' + (text.length > 7 ? 43 : 55) + 'px sans-serif';
      ctx.fillText(text, 160, 59, 294);
      const tex = new THREE.CanvasTexture(canvas);
      textures.push(tex);
      return tex;
    }
    function surface(geo, color, x, y, z, parent = scene) {
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    }
    function plate(tex, w, h, x, y, z, parent = scene) {
      const o = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
      );
      o.rotation.x = -Math.PI / 2;
      o.position.set(x, y, z);
      parent.add(o);
      return o;
    }
    function sprite(tex, w, h, x, y, z) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
      );
      s.scale.set(w, h, 1);
      s.position.set(x, y, z);
      s.center.set(0.5, 0.2);
      scene.add(s);
      return s;
    }
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setClearColor(0x312535, 0);
      host.prepend(renderer.domElement);
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-5.6, 5.6, 4.9, -4.9, 0.1, 50);
      camera.position.set(0, 12, 6.3);
      camera.lookAt(0, 0, -0.1);
      scene.add(new THREE.HemisphereLight(0xffeed4, 0xb19bb2, 1.95));
      const light = new THREE.DirectionalLight(0xffdb99, 1.25);
      light.position.set(-4, 11, 5);
      scene.add(light);
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 9; x++) {
          const wall = map.grid[y][x] === '#',
            wx = x - 4,
            wz = y - 3.5;
          if (wall) {
            surface(new THREE.BoxGeometry(0.99, 0.32, 0.99), 0x645266, wx, 0.11, wz);
            surface(new THREE.BoxGeometry(0.86, 0.09, 0.86), 0x877287, wx, 0.31, wz);
          } else
            surface(
              new THREE.BoxGeometry(0.975, 0.12, 0.975),
              (x + y) % 2 ? 0xe2bd91 : 0xf5d3a5,
              wx,
              -0.05,
              wz,
            );
        }
      // Paper lanterns light the perimeter and leave every walkable square visible.
      for (const x of [-4, 4])
        for (const z of [-2.55, 0, 2.55]) {
          surface(new THREE.CylinderGeometry(0.035, 0.055, 0.55, 8), 0x75494d, x, 0.58, z);
          const lantern = surface(
            new THREE.SphereGeometry(0.19, 14, 12),
            z === 0 ? 0xf0ba70 : 0xf29377,
            x,
            0.95,
            z,
          );
          lantern.scale.set(0.83, 1.09, 0.83);
          lantern.material.emissive.setHex(0x70381f);
          surface(new THREE.CylinderGeometry(0.12, 0.12, 0.055, 12), 0x6d4040, x, 1.14, z);
        }
      map.pads.forEach((p, i) => {
        const [x, z] = key(p);
        surface(new THREE.BoxGeometry(0.96, 0.09, 0.94), colors[i], x, 0.07, z);
        plate(label(E.names[i], '#fff3cf', '#524052'), 0.89, 0.44, x, 0.13, z);
        for (const d of [-0.42, 0.42])
          surface(new THREE.BoxGeometry(0.08, 0.59, 0.09), 0xa95848, x + d, 0.32, z - 0.4);
        surface(new THREE.BoxGeometry(1.08, 0.09, 0.12), 0x9f454a, x, 0.64, z - 0.4);
      });
      map.order.forEach((id) => {
        const group = new THREE.Group();
        scene.add(group);
        surface(new THREE.BoxGeometry(0.77, 0.42, 0.77), colors[id], 0, 0.23, 0, group);
        const frac = E.fraction(map.values[id]);
        plate(label(frac, '#392c3f', '#fff2c9'), 0.73, 0.62, 0, 0.45, 0, group);
        const seal = surface(
          new THREE.TorusGeometry(0.43, 0.036, 8, 32),
          0xffd969,
          0,
          0.49,
          0,
          group,
        );
        seal.rotation.x = -Math.PI / 2;
        seal.visible = false;
        seal.material.emissive.setHex(0x8b6328);
        seals[id] = seal;
        boxes[id] = group;
      });
      const ct = texture('michi-walk.webp');
      ct.repeat.set(1 / 3, 0.5);
      ct.offset.y = 0.5;
      cat = sprite(ct, 1.09, 0.86, 0, 0.32, 0);
      const kt = texture('koko-idle.webp');
      kt.repeat.set(0.25, 1);
      sprite(kt, 0.74, 0.79, -3.65, 0.46, 2.9);
      fox = sprite(texture('lucky-lantern-fox.webp'), 1.42, 1.48, 3.36, 0.61, -3.45);
      for (let i = 0; i < 3; i++) {
        const b = surface(
          new THREE.SphereGeometry(0.1, 12, 10),
          0xffcf62,
          2.55 + i * 0.3,
          0.65,
          -3.47,
        );
        badges.push(b);
      }
      const ray = new THREE.Raycaster(),
        plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      renderer.domElement.addEventListener('click', (evt) => {
        if (!state) return;
        const rect = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(
          new THREE.Vector2(
            ((evt.clientX - rect.left) * 2) / rect.width - 1,
            1 - ((evt.clientY - rect.top) * 2) / rect.height,
          ),
          camera,
        );
        const v = new THREE.Vector3();
        if (ray.ray.intersectPlane(plane, v)) {
          const x = Math.round(v.x + 4),
            y = Math.round(v.z + 3.5);
          if (x >= 0 && x < 9 && y >= 0 && y < 8) onTile(y * 9 + x);
        }
      });
      function fit() {
        const rect = host.getBoundingClientRect(),
          aspect = rect.width / rect.height;
        const half = Math.max(4.3, 5.12 / aspect);
        camera.top = half;
        camera.bottom = -half;
        camera.left = -half * aspect;
        camera.right = half * aspect;
        camera.updateProjectionMatrix();
        renderer.setSize(rect.width, rect.height, false);
      }
      observer = new ResizeObserver(fit);
      observer.observe(host);
      fit();
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      function draw(t) {
        time = t;
        if (state && !plan) {
          const [x, z] = key(state.player),
            r = reduced ? 1 : 0.36;
          cat.position.x += (x - cat.position.x) * r;
          cat.position.z += (z - cat.position.z) * r;
          const active = Math.abs(x - cat.position.x) + Math.abs(z - cat.position.z) > 0.04;
          const stride = active && !reduced ? Math.floor(t / 90) % 6 : 0;
          ct.offset.set((stride % 3) / 3, stride < 3 ? 0.5 : 0);
          kt.offset.x = reduced ? 0 : (Math.floor(t / 400) % 4) / 4;
          fox.position.y = 0.61 + (reduced ? 0 : 0.07 * Math.sin(t / 370));
          fox.material.rotation = reduced
            ? 0
            : targetFox *
              Math.max(0, 1 - (t - fxStart) / 520) *
              0.32 *
              Math.sin((t - fxStart) / 55);
          for (const b of state.crates) {
            const [bx, bz] = key(b.pos),
              o = boxes[b.id];
            o.position.x += (bx - o.position.x) * r;
            o.position.z += (bz - o.position.z) * r;
          }
          renderer.render(scene, camera);
        }
        frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
    } catch {
      renderer?.dispose();
      renderer?.domElement.remove();
      renderer = null;
      plan = true;
    }
    function update(s, e) {
      const first = !state;
      state = s;
      const [cx, cz] = key(s.player);
      if (first && cat) cat.position.set(cx, 0.32, cz);
      for (const b of s.crates) {
        const [x, z] = key(b.pos);
        if (first && boxes[b.id]) boxes[b.id].position.set(x, 0, z);
      }
      for (let p = 0; p < 72; p++) {
        const el = tiles[p];
        if (el.tagName !== 'BUTTON') continue;
        const b = s.crates.find((v) => v.pos === p),
          goal = map.pads.indexOf(p),
          isCat = p === s.player;
        el.dataset.type = isCat ? 'cat' : b ? 'crate' : goal >= 0 ? 'shrine' : 'floor';
        const v = b ? E.fraction(map.values[b.id]) : '';
        el.textContent = isCat
          ? '🐾'
          : b
            ? (b.locked ? '✓ ' : '') + v
            : goal >= 0
              ? E.names[goal]
              : '';
        el.setAttribute(
          'aria-label',
          (isCat
            ? 'Michi'
            : b
              ? E.sigils[b.id] + ' crate ' + v
              : goal >= 0
                ? E.names[goal] + ' shrine'
                : 'Floor') +
            ' · column ' +
            ((p % 9) + 1) +
            ', row ' +
            (Math.floor(p / 9) + 1),
        );
      }
      for (const b of s.crates) if (seals[b.id]) seals[b.id].visible = b.locked;
      badges.forEach((b, i) => (b.visible = i < 3 - s.hits));
      if (['hit', 'miss', 'win'].includes(e)) {
        fxStart = time;
        targetFox = e === 'miss' ? -1 : 1;
      }
      grid.hidden = !plan;
      if (renderer) renderer.domElement.hidden = plan;
      host.dataset.plan = plan ? 'yes' : 'no';
    }
    function toggle() {
      if (renderer) plan = !plan;
      update(state);
      return plan;
    }
    function close() {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      scene?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
      textures.forEach((t) => t.dispose());
      renderer?.dispose();
      renderer?.forceContextLoss();
      host.replaceChildren();
    }
    return { update, toggle, close, can3D: !!renderer };
  }
  return { mount };
})();
