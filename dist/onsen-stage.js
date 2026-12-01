const OnsenStage = (() => {
  const E = OnsenEngine,
    names = { W: 'West bench', E: 'East bench', L: 'Loom', V: 'Inspector' },
    glyph = { W: '🧵', E: '🧶', L: '🪡', V: '🎏' };
  function mount(host, walk) {
    let state,
      renderer,
      scene,
      camera,
      cat,
      koi,
      halo,
      raf,
      observer,
      dead = false,
      plan = false;
    const grid = document.createElement('div'),
      tiles = [],
      meshes = [],
      textures = [],
      reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    grid.className = 'bath-grid';
    host.append(grid);
    E.map.forEach((row, y) =>
      [...row].forEach((c, x) => {
        const water = c === '~',
          el = document.createElement(water ? 'span' : 'button');
        el.className = water ? 'water' : c === '|' || c === '=' ? 'bridge' : 'land';
        if (!water) {
          el.setAttribute('aria-label', (names[c] || 'Walk') + ' · ' + x + ', ' + y);
          el.onclick = () => walk(x, y);
        }
        grid.append(el);
        tiles.push({ el, x, y, c });
      }),
    );
    function sprite(file, w, h, x, y, z, atlas = false) {
      const tx = new THREE.TextureLoader().load('assets/' + file);
      textures.push(tx);
      if (atlas) {
        tx.repeat.set(0.25, 1);
        tx.offset.x = 0;
      }
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }),
      );
      sp.scale.set(w, h, 1);
      sp.position.set(x, y, z);
      scene.add(sp);
      return sp;
    }
    function shape(geometry, color, x, y, z) {
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true }),
      );
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    }
    const box = (w, h, d, color, x, y, z) => shape(new THREE.BoxGeometry(w, h, d), color, x, y, z);
    function sign(label, x, z) {
      const cv = document.createElement('canvas');
      cv.width = 360;
      cv.height = 92;
      const g = cv.getContext('2d');
      g.fillStyle = '#493d48';
      g.fillRect(0, 0, 360, 92);
      g.strokeStyle = '#edc986';
      g.lineWidth = 8;
      g.strokeRect(3, 3, 354, 86);
      g.font = 'bold 45px Georgia';
      g.fillStyle = '#fff7da';
      g.textAlign = 'center';
      g.fillText(label, 180, 61);
      const t = new THREE.CanvasTexture(cv);
      textures.push(t);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
      sp.scale.set(2.45, 0.63, 1);
      sp.position.set(x, 1.66, z - 0.32);
      sp.renderOrder = 4;
      scene.add(sp);
    }
    try {
      if (new URLSearchParams(location.search).has('plan')) throw Error('Tile view selected');
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'low-power',
      });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
      host.prepend(renderer.domElement);
      renderer.domElement.setAttribute(
        'aria-label',
        'Mountain bathhouse with three cedar bridges. Tap the path to walk.',
      );
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xb9dbd1);
      camera = new THREE.OrthographicCamera(-7.35, 7.35, 4.4, -4.4, 0.1, 100);
      camera.position.set(0, 14, 10);
      camera.lookAt(0, 0, -0.35);
      scene.add(new THREE.HemisphereLight(0xfffae6, 0x58727a, 1.7));
      const sun = new THREE.DirectionalLight(0xffdfbe, 1.55);
      sun.position.set(-6, 13, 5);
      scene.add(sun);
      box(25, 0.3, 19, 0x67b3ae, 0, -0.5, 0);
      for (const { x, y, c } of tiles) {
        const xx = x - 6,
          zz = y - 4;
        if (c === '~') {
          if ((x * 7 + y * 3) % 13 === 1) {
            box(0.43, 0.025, 0.035, 0xaeede2, xx, -0.31, zz);
            box(0.22, 0.025, 0.025, 0xaeede2, xx + 0.24, -0.31, zz + 0.1);
          }
          continue;
        }
        const bridge = c === '|' || c === '=';
        let tile = box(
          0.99,
          bridge ? 0.15 : 0.46,
          0.99,
          bridge ? 0xc18658 : (x + y) % 3 === 0 ? 0xb2bf8d : 0x9bb487,
          xx,
          bridge ? 0.07 : -0.1,
          zz,
        );
        tile.userData.cell = [x, y];
        meshes.push(tile);
        if (bridge) {
          for (const d of [-0.34, 0, 0.34])
            box(
              c === '|' ? 0.96 : 0.045,
              0.04,
              c === '|' ? 0.045 : 0.96,
              0x916046,
              xx + (c === '=' ? d : 0),
              0.16,
              zz + (c === '|' ? d : 0),
            );
          for (const d of [-0.47, 0.47]) {
            box(
              c === '|' ? 0.05 : 1,
              0.07,
              c === '|' ? 1 : 0.05,
              0xc95846,
              xx + (c === '|' ? d : 0),
              0.45,
              zz + (c === '=' ? d : 0),
            );
            box(
              0.075,
              0.56,
              0.075,
              0x894a40,
              xx + (c === '|' ? d : 0),
              0.25,
              zz + (c === '=' ? d : 0),
            );
          }
        } else if (names[c]) {
          box(0.87, 0.19, 0.6, 0xbc8660, xx, 0.23, zz - 0.12);
          for (const p of [-0.35, 0.35]) box(0.065, 0.64, 0.065, 0x95624b, xx + p, 0.51, zz - 0.37);
          const roof = shape(
            new THREE.ConeGeometry(0.7, 0.4, 4),
            c === 'V' ? 0xc56068 : c === 'L' ? 0xb8875c : 0x81688a,
            xx,
            0.99,
            zz - 0.25,
          );
          roof.rotation.y = Math.PI / 4;
          sign(names[c], xx, zz);
        }
      }
      for (const [x, z] of [
        [-6, -2.5],
        [6, -2.5],
        [-2, -3.3],
        [2, -3.3],
        [-4, 3.3],
        [4, 3.3],
      ]) {
        const islet = shape(new THREE.IcosahedronGeometry(0.72, 1), 0xa6ab8b, x, -0.24, z);
        islet.scale.set(1, 0.39, 0.79);
        shape(new THREE.CylinderGeometry(0.09, 0.13, 0.7, 6), 0x795b4b, x, 0.07, z);
        for (let i = 0; i < 3; i++)
          shape(
            new THREE.IcosahedronGeometry(0.49, 1),
            i % 2 ? 0xf2b2b8 : 0xefc3bd,
            x + (i - 1) * 0.23,
            0.6 + (i % 2) * 0.31,
            z + 0.03 * i,
          );
      }
      for (const [x, z] of [
        [-4, -1],
        [3.6, -2],
        [-2.7, 2.4],
        [2.6, 2.5],
        [-5.8, 3.6],
        [5.6, -3.6],
      ]) {
        for (let n = 0; n < 3; n++) {
          const px = x + n * 0.24,
            pz = z + (n % 2) * 0.21;
          const pad = shape(
            new THREE.CylinderGeometry(0.19, 0.17, 0.04, 9),
            n % 2 ? 0x8cb991 : 0x9dbb7e,
            px,
            -0.29,
            pz,
          );
          pad.scale.z = 0.75;
          if (n === 1)
            for (let i = 0; i < 5; i++) {
              const a = (i * 2 * Math.PI) / 5;
              const petal = shape(
                new THREE.IcosahedronGeometry(0.07, 0),
                0xf7b4c2,
                px + 0.055 * Math.cos(a),
                -0.235,
                pz + 0.055 * Math.sin(a),
              );
              petal.scale.y = 0.65;
            }
        }
      }
      sprite('koko-idle.webp', 0.95, 0.95, 4.5, 0.65, 1.2, true);
      cat = sprite('michi-idle.webp', 1.48, 1.48, 0, 0.8, 2, true);
      cat.material.depthTest = false;
      cat.renderOrder = 3;
      halo = shape(new THREE.TorusGeometry(0.4, 0.056, 8, 32), 0xffdf80, 0, 0.18, 2);
      halo.rotation.x = Math.PI / 2;
      for (const [x, z] of [
        [-3, 0.23],
        [-3, 1.74],
        [3, 0.23],
        [3, 1.74],
        [-0.72, -1.05],
        [0.72, -1.05],
      ]) {
        box(0.06, 0.66, 0.06, 0x744f48, x, 0.35, z);
        const lamp = shape(new THREE.SphereGeometry(0.16, 8, 6), 0xffb85a, x, 0.69, z);
        lamp.scale.y = 1.2;
        box(0.21, 0.05, 0.21, 0x80554b, x, 0.88, z);
      }
      koi = sprite('patchwork-koi.webp', 2.0, 2.0, 1.65, 1.27, -2.3);
      renderer.domElement.addEventListener('click', (ev) => {
        const b = renderer.domElement.getBoundingClientRect(),
          ray = new THREE.Raycaster();
        ray.setFromCamera(
          new THREE.Vector2(
            (2 * (ev.clientX - b.left)) / b.width - 1,
            1 - (2 * (ev.clientY - b.top)) / b.height,
          ),
          camera,
        );
        const hit = ray.intersectObjects(meshes)[0];
        if (hit) walk(...hit.object.userData.cell);
      });
      function resize() {
        const w = host.clientWidth,
          h = Math.round(w * 0.5);
        renderer.setSize(w, h);
        const aspect = w / h,
          half = Math.max(4.18, 7.35 / aspect);
        camera.left = -half * aspect;
        camera.right = -camera.left;
        camera.top = half;
        camera.bottom = -half;
        camera.updateProjectionMatrix();
      }
      observer = new ResizeObserver(resize);
      observer.observe(host);
      resize();
      function frame(t) {
        if (dead) return;
        if (state && !plan) {
          const rate = reduced ? 1 : 0.27;
          cat.position.x += (state.x - 6 - cat.position.x) * rate;
          cat.position.z += (state.y - 4 - cat.position.z) * rate;
          cat.position.y = 0.82 + (reduced ? 0 : 0.035 * Math.sin(t / 235));
          koi.position.y = 1.2 + (reduced ? 0 : 0.1 * Math.sin(t / 380));
          halo.position.set(cat.position.x, 0.19, cat.position.z);
          halo.material.color.setHex(state.hearts < 3 ? 0xf78d6c : 0xffdf80);
          const duel = state.wards === 1 && !state.parried && state.test && state.review;
          koi.position.x = duel ? 1.35 : 1.65;
          koi.position.z = duel ? 0.55 : -2.3;
          koi.scale.setScalar(state.won ? 1.3 : duel ? 2.35 : 1.95);
          renderer.render(scene, camera);
        }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    } catch {
      if (renderer) {
        renderer.domElement.remove();
        renderer.dispose();
      }
      renderer = null;
      plan = true;
    }
    function mode(v) {
      plan = v || !renderer;
      grid.hidden = !plan;
      if (renderer) renderer.domElement.hidden = plan;
    }
    function update(s) {
      state = s;
      for (const t of tiles) {
        const active = t.x === s.x && t.y === s.y;
        if (t.c !== '~') {
          t.el.textContent = active ? '🐈' : glyph[t.c] || (['|', '='].includes(t.c) ? '═' : '·');
          t.el.classList.toggle('current', active);
        }
      }
    }
    mode(plan);
    return {
      update,
      toggle() {
        mode(!plan);
        return plan;
      },
      isPlan: () => plan,
      dispose() {
        dead = true;
        cancelAnimationFrame(raf);
        observer?.disconnect();
        textures.forEach((t) => t.dispose());
        scene?.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        renderer?.dispose();
        renderer?.forceContextLoss();
      },
    };
  }
  return { mount };
})();
