const TerraceStage = (() => {
  const A = TerraceAtlas;
  function mount(host, flag, send) {
    const n = +flag[3],
      map = A.layout(n),
      reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const paper = document.createElement('div');
    paper.className = 'garden-paper';
    host.append(paper);
    paper.setAttribute('aria-label', 'Walkable terrace map');
    let rend,
      scene,
      cam,
      raf,
      ro,
      state,
      hint = false,
      cat,
      friend,
      moth,
      last = 0,
      disposed = false,
      mode = new URLSearchParams(location.search).has('paper');
    const resources = [],
      targets = [],
      lights = {},
      seals = [],
      fireflies = [],
      paperTiles = new Map();
    const tileHeight = (x, y) => {
      const raw = n === 2 ? 6 - y : y;
      return raw <= 1 ? 0.87 : raw <= 3 ? 0.55 : raw === 4 ? 0.32 : 0.12;
    };
    const world = ([x, y]) => [x - 4, tileHeight(x, y), y - 3];
    function mesh(group, geo, color, x, y, z, basic = false) {
      const material = basic
        ? new THREE.MeshBasicMaterial({ color })
        : new THREE.MeshStandardMaterial({ color, roughness: 0.78 });
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      group.add(m);
      return m;
    }
    const box = (p, w, h, d, c, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
    const cylinder = (p, a, b, h, c, x, y, z, sides = 12) =>
      mesh(p, new THREE.CylinderGeometry(a, b, h, sides), c, x, y, z);
    function spr(file, w, h, x, y, z, atlas = false) {
      const tx = new THREE.TextureLoader().load('assets/' + file);
      resources.push(tx);
      tx.colorSpace = THREE.SRGBColorSpace;
      if (atlas) tx.repeat.x = 0.25;
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }),
      );
      s.scale.set(w, h, 1);
      s.position.set(x, y, z);
      scene.add(s);
      return s;
    }
    function label(word, x, y, z) {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 64;
      const p = c.getContext('2d');
      p.fillStyle = '#282b49';
      p.fillRect(0, 0, 160, 64);
      p.strokeStyle = '#ddc67d';
      p.lineWidth = 6;
      p.strokeRect(3, 3, 154, 58);
      p.fillStyle = '#fff1c8';
      p.font = 'bold 36px Georgia';
      p.textAlign = 'center';
      p.fillText(word, 80, 45);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      resources.push(t);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
      s.scale.set(0.83, 0.33, 1);
      s.position.set(x, y, z);
      s.renderOrder = 6;
      scene.add(s);
    }
    function buildPaper() {
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 9; x++) {
          const p = [x, y],
            id = Object.keys(map.pads).find((k) => map.pads[k].join() === p.join()),
            key = p.join(),
            cell = document.createElement(id ? 'button' : 'span');
          cell.className = map.walk.has(key) ? 'stone' : 'brook';
          if (id) {
            cell.dataset.act = 'go:' + id;
            cell.title = A.signs[id];
            cell.setAttribute('aria-label', 'Walk to ' + A.signs[id]);
            cell.textContent = id;
          }
          paperTiles.set(key, cell);
          paper.append(cell);
        }
    }
    function terrain() {
      box(scene, 10, 0.47, 8, 0x345564, 0, -0.54, 0);
      box(scene, 9.73, 0.12, 7.73, 0x547f83, 0, -0.24, 0);
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 9; x++) {
          const [wx, h, wz] = world([x, y]),
            w = map.walk.has([x, y].join()),
            raw = n === 2 ? 6 - y : y;
          if (w) {
            const bridge =
              (raw === 4 && (x === 3 || x === 5)) || (raw === 1 && (x === 3 || x === 5));
            if (bridge) {
              for (let i = 0; i < 5; i++)
                box(scene, 0.18, 0.11, 0.76, 0xb88b69, wx + (i - 2) * 0.19, h - 0.06, wz);
              for (const zz of [-0.39, 0.39]) {
                box(scene, 1, 0.055, 0.055, 0xe0b777, wx, h + 0.21, wz + zz);
                cylinder(scene, 0.045, 0.05, 0.36, 0x90715d, wx - 0.43, h + 0.06, wz + zz);
              }
            } else {
              box(
                scene,
                0.94,
                h + 0.3,
                0.94,
                (x + y) % 2 ? 0x778777 : 0x888b78,
                wx,
                (h - 0.3) / 2,
                wz,
              );
              box(
                scene,
                0.9,
                0.07,
                0.9,
                raw <= 1 ? 0xc7c5ac : raw <= 3 ? 0xb5b79b : 0xcac39c,
                wx,
                h,
                wz,
              );
            }
          } else if ((x * 3 + y) % 4 === 0) {
            const b = mesh(scene, new THREE.DodecahedronGeometry(0.24), 0x7e9386, wx, -0.13, wz);
            b.scale.y = 0.55;
            for (let j = 0; j < 2; j++)
              mesh(
                scene,
                new THREE.ConeGeometry(0.08, 0.29, 5),
                0x94ad84,
                wx - 0.19 + j * 0.11,
                0.01,
                wz + 0.1,
              );
          } else if ((x + y) % 3 === 0) box(scene, 0.3, 0.012, 0.023, 0xabcebd, wx, -0.17, wz);
        }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = side * 4.4,
            y = 1 + i * 0.25,
            z = -2.8 + i * 0.48;
          cylinder(scene, 0.07, 0.12, y + 0.6, 0x8e6d67, x, y / 2 - 0.22, z);
          for (let j = 0; j < 5; j++) {
            const m = mesh(
              scene,
              new THREE.IcosahedronGeometry(0.2, 0),
              [0xb4a1cf, 0xcdabd7, 0x9e90bd][(i + j) % 3],
              x + ((j % 3) - 1) * 0.21,
              y + 0.15 - (j % 2) * 0.16,
              z + (j % 2) * 0.21,
            );
            m.scale.y = 1.5;
          }
        }
      }
      for (const [x, z] of [
        [-3.7, 2.7],
        [-2.5, 1.7],
        [2.4, -0.45],
        [3.8, 2.7],
        [-2.3, -2.7],
      ]) {
        for (let i = 0; i < 3; i++) {
          const px = x + 0.17 * i,
            pz = z + 0.17 * (i % 2);
          cylinder(scene, 0.16, 0.16, 0.025, 0x81af91, px, -0.14, pz, 10);
          if (i === 1) {
            for (let j = 0; j < 5; j++) {
              const a = (j * Math.PI * 2) / 5;
              const petal = mesh(
                scene,
                new THREE.SphereGeometry(0.055, 7, 5),
                0xf2b9ca,
                px + 0.055 * Math.cos(a),
                -0.075,
                pz + 0.055 * Math.sin(a),
              );
              petal.scale.y = 0.75;
            }
            cylinder(scene, 0.026, 0.026, 0.05, 0xffdc88, px, -0.045, pz);
          }
        }
      }
      for (const [x, z] of [
        [-4.4, 2.1],
        [4.37, 2.0],
        [-3.95, -0.6],
      ]) {
        cylinder(scene, 0.035, 0.055, 0.77, 0x856665, x, 0.26, z);
        cylinder(scene, 0.16, 0.13, 0.24, 0xffdb95, x, 0.73, z, 8);
        cylinder(scene, 0.05, 0.22, 0.12, 0xa36970, x, 0.91, z, 8);
      }
      for (const [k, p] of Object.entries(map.pads)) {
        const [x, h, z] = world(p),
          tone = k === 'B' || k === 'N' ? 0x8bdccc : 0xf1bb93;
        if (k === 'L' || k === 'R') {
          box(scene, 0.84, 0.76, 0.11, 0x9c7667, x, h + 0.46, z);
          box(scene, 0.69, 0.63, 0.12, 0xf0dfb8, x, h + 0.46, z);
          for (const xx of [-0.22, 0, 0.22])
            box(scene, 0.024, 0.62, 0.14, 0xa98b79, x + xx, h + 0.46, z);
          box(scene, 0.72, 0.027, 0.14, 0xa98b79, x, h + 0.47, z);
        } else if (k === 'Gate' || k === 'Bell') {
          for (const dx of [-0.39, 0.39])
            cylinder(scene, 0.06, 0.068, 1.0, 0xa86763, x + dx, h + 0.51, z);
          box(scene, 1.11, 0.11, 0.18, 0x8e5359, x, h + 1.01, z);
          box(scene, 0.94, 0.07, 0.13, 0xba8474, x, h + 0.79, z);
          if (k === 'Bell')
            mesh(scene, new THREE.ConeGeometry(0.19, 0.31, 12), 0xe5bf70, x, h + 0.68, z);
        } else if (k === 'Tea') {
          cylinder(scene, 0.46, 0.35, 0.24, 0xa77969, x, h + 0.19, z);
          const cup = cylinder(scene, 0.19, 0.11, 0.23, 0xa6d0b8, x, h + 0.43, z);
          cup.rotation.z = 0.04;
        } else {
          cylinder(scene, 0.17, 0.23, 0.36, 0x868d88, x, h + 0.2, z);
          const bulb = mesh(scene, new THREE.OctahedronGeometry(0.2), tone, x, h + 0.54, z, true);
          lights[k] = bulb;
        }
        label(k, x + 0.11, h + (k === 'Gate' || k === 'Bell' ? 1.18 : 0.89), z);
        const hit = box(scene, 0.92, 1.22, 0.91, 0xffffff, x, h + 0.38, z);
        hit.material.visible = false;
        hit.userData.pad = k;
        targets.push(hit);
      }
    }
    function render(t) {
      if (disposed || !rend) return;
      const dt = Math.min(120, t - last || 16);
      last = t;
      if (state && cat) {
        const [x, h, z] = world(state.pos),
          a = reduce ? 1 : 1 - Math.exp(-dt / 85);
        cat.position.x += (x - 0.17 - cat.position.x) * a;
        cat.position.z += (z + 0.23 - cat.position.z) * a;
        cat.position.y += (h + 0.48 - cat.position.y) * a;
        friend.position.x += (x + 0.3 - friend.position.x) * a;
        friend.position.z += (z + 0.4 - friend.position.z) * a;
        friend.position.y += (h + 0.32 - friend.position.y) * a;
      }
      if (!reduce) {
        fireflies.forEach((m, i) => {
          m.position.y = m.userData.y + 0.14 * Math.sin(t / 870 + i * 0.8);
          m.material.opacity = 0.66 + 0.25 * Math.sin(t / 660 + i);
        });
        if (moth) moth.material.rotation = 0.025 * Math.sin(t / 990);
      }
      rend.render(scene, cam);
      raf = requestAnimationFrame(render);
    }
    buildPaper();
    if (!mode)
      try {
        rend = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
        rend.setPixelRatio(Math.min(1.5, devicePixelRatio));
        host.prepend(rend.domElement);
        rend.domElement.setAttribute(
          'aria-label',
          'Three-dimensional lantern terraces. Tap a sign or use the destination controls and arrow keys.',
        );
        scene = new THREE.Scene();
        const backdrop = document.createElement('canvas');
        backdrop.width = 24;
        backdrop.height = 256;
        const sky = backdrop.getContext('2d'),
          wash = sky.createLinearGradient(0, 0, 0, 256);
        wash.addColorStop(0, '#353958');
        wash.addColorStop(0.57, '#647384');
        wash.addColorStop(1, '#aeb2a3');
        sky.fillStyle = wash;
        sky.fillRect(0, 0, 24, 256);
        const skyMap = new THREE.CanvasTexture(backdrop);
        skyMap.colorSpace = THREE.SRGBColorSpace;
        resources.push(skyMap);
        scene.background = skyMap;
        cam = new THREE.OrthographicCamera(-5.8, 5.8, 4.4, -4.4, 0.1, 70);
        cam.position.set(0, 11, 8);
        cam.lookAt(0, 0.2, 0);
        scene.add(new THREE.HemisphereLight(0xffecd4, 0x879cb3, 1.7));
        const sun = new THREE.DirectionalLight(0xffddac, 1.4);
        sun.position.set(-4, 7, 3);
        scene.add(sun);
        terrain();
        const [x, h, z] = world(map.pads.Gate);
        cat = spr('michi-idle.webp', 0.93, 0.93, x - 0.17, h + 0.48, z + 0.23, true);
        friend = spr('koko-idle.webp', 0.63, 0.63, x + 0.3, h + 0.32, z + 0.4, true);
        moth = spr('atlas-moth.webp', 1.55, 1.55, 4.12, 1.42, -1.36);
        for (let i = 0; i < 3; i++)
          seals.push(
            mesh(
              scene,
              new THREE.TorusGeometry(0.1, 0.033, 8, 16),
              [0xf3cf79, 0x9bc7bb, 0xd798c0][i],
              3.81 + i * 0.31,
              2.19,
              -1.32,
              true,
            ),
          );
        for (let i = 0; i < 23; i++) {
          const y = 0.47 + ((i * 17) % 15) / 11;
          const m = mesh(
            scene,
            new THREE.OctahedronGeometry(0.038),
            i % 3 === 0 ? 0xb3eed8 : 0xffdf8a,
            ((i * 73) % 87) / 10 - 4.3,
            y,
            ((i * 31) % 65) / 10 - 3.2,
            true,
          );
          m.material.transparent = true;
          m.userData.y = y;
          fireflies.push(m);
        }
        const ray = new THREE.Raycaster();
        rend.domElement.addEventListener('click', (e) => {
          const r = rend.domElement.getBoundingClientRect();
          ray.setFromCamera(
            {
              x: ((e.clientX - r.left) / r.width) * 2 - 1,
              y: 1 - (2 * (e.clientY - r.top)) / r.height,
            },
            cam,
          );
          const v = ray.intersectObjects(targets)[0];
          if (v) send('go:' + v.object.userData.pad);
        });
        ro = new ResizeObserver(() => {
          const w = host.clientWidth,
            h = Math.max(255, Math.min(480, w * 0.57)),
            ar = w / h,
            half = Math.max(3.72, 5.1 / ar);
          rend.setSize(w, h);
          cam.left = -half * ar;
          cam.right = half * ar;
          cam.top = half;
          cam.bottom = -half;
          cam.updateProjectionMatrix();
        });
        ro.observe(host);
        raf = requestAnimationFrame(render);
      } catch {
        rend?.domElement.remove();
        mode = true;
      }
    function update(g, showHint = hint) {
      hint = showHint;
      state = g;
      paper.hidden = !mode;
      if (rend) rend.domElement.hidden = mode;
      for (const [key, cell] of paperTiles) {
        cell.classList.toggle('here', key === g.pos.join());
        cell.classList.toggle(
          'next',
          hint && !!cell.dataset.act && cell.dataset.act === 'go:' + A.destination(g),
        );
      }
      seals.forEach((v, i) => (v.visible = i >= g.wards.length));
      for (const [k, light] of Object.entries(lights)) {
        light.material.color.setHex(
          g.expansions.includes(k)
            ? 0x8895a3
            : hint && k === A.destination(g)
              ? 0xffdf60
              : k === 'B' || k === 'N'
                ? 0x8bdccc
                : 0xf1bb93,
        );
      }
    }
    function toggle() {
      if (!rend || !scene) return;
      mode = !mode;
      update(state);
    }
    function dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      scene?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      resources.forEach((t) => t.dispose());
      rend?.dispose();
    }
    return { update, toggle, dispose };
  }
  return { mount };
})();
