const KiteStage = (() => {
  const E = KiteDerby;
  function mount(host, flag, send) {
    const plane = document.createElement('div');
    plane.className = 'paper-field';
    host.append(plane);
    const grid = document.createElement('div');
    grid.className = 'airgrid';
    plane.append(grid);
    const cells = [];
    for (let h = 2; h >= 0; h--)
      for (let x = -2; x <= 2; x++) {
        const a = E.actions.find((k) => E.lanes[k] === x),
          el = document.createElement(a ? 'button' : 'span');
        if (a) {
          el.dataset.act = 'aim:' + a;
          el.setAttribute('aria-label', 'Aim at ' + a + ' hoop, row ' + h);
          el.textContent = a;
        }
        el.title = 'Lane ' + x + ' · height ' + h;
        grid.append(el);
        cells.push({ x, h, el, a });
      }
    let flat = new URLSearchParams(location.search).has('paper'),
      renderer,
      scene,
      cam,
      kite,
      cord,
      fox,
      raf,
      resize,
      disposed = false,
      g,
      last = 0,
      aim = [],
      texture = [],
      rings = [],
      flutters = [],
      seals = [],
      tail = [],
      hero,
      runner;
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches,
      ink = +flag[5],
      terrain = +flag[3];
    const colors = [
      [0xce704e, 0x4a9baf],
      [0x416884, 0xe9c276],
      [0xc97083, 0x77a38a],
    ][ink];
    function mesh(p, geometry, c, x, y, z, basic = false) {
      const m = new THREE.Mesh(
        geometry,
        basic
          ? new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
          : new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.78 }),
      );
      m.position.set(x, y, z);
      p.add(m);
      return m;
    }
    const box = (p, w, h, d, c, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
    const stick = (p, from, to, r, color) => {
      const a = new THREE.Vector3(...from),
        b = new THREE.Vector3(...to),
        dir = b.clone().sub(a),
        m = mesh(p, new THREE.CylinderGeometry(r, r, dir.length(), 7), color, 0, 0, 0);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return m;
    };
    function sprite(file, w, h, x, y, z, atlas = false) {
      const t = new THREE.TextureLoader().load('assets/' + file);
      t.colorSpace = THREE.SRGBColorSpace;
      if (atlas) t.repeat.x = 0.25;
      texture.push(t);
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }),
      );
      s.position.set(x, y, z);
      s.scale.set(w, h, 1);
      scene.add(s);
      return s;
    }
    function label(group, word, x, y, z, w = 1.35) {
      const c = document.createElement('canvas');
      c.width = 192;
      c.height = 68;
      const p = c.getContext('2d');
      p.fillStyle = '#384953';
      p.fillRect(0, 0, 192, 68);
      p.strokeStyle = '#f4d79c';
      p.lineWidth = 5;
      p.strokeRect(2, 2, 188, 64);
      p.font = 'bold 37px Georgia';
      p.fillStyle = '#fff5ce';
      p.textAlign = 'center';
      p.fillText(word, 96, 47);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      texture.push(t);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true }));
      s.scale.set(w, (w * 68) / 192, 1);
      s.position.set(x, y, z);
      s.renderOrder = 4;
      group.add(s);
    }
    function pennant(p, c, x, y, z) {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([0, 0.12, 0, 0.48, 0.035, 0.035, 0, -0.14, 0], 3),
      );
      geom.computeVertexNormals();
      return mesh(p, geom, c, x, y, z, true);
    }
    function paperKite() {
      const p = new THREE.Group();
      scene.add(p);
      const tips = [
        [0, 0.62, 0],
        [0.53, 0.06, -0.015],
        [0, -0.67, 0],
        [-0.53, 0.06, -0.015],
      ];
      for (let i = 0; i < 4; i++) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute(
          'position',
          new THREE.Float32BufferAttribute([...tips[i], ...tips[(i + 1) % 4], 0, 0.04, 0.125], 3),
        );
        geo.computeVertexNormals();
        mesh(p, geo, [colors[0], 0xf6dfb2, colors[1], colors[0]][i], 0, 0, 0, true);
        stick(p, tips[i], tips[(i + 1) % 4], 0.017, 0xc1976d);
      }
      stick(p, tips[0], tips[2], 0.014, 0xead4a0);
      stick(p, tips[1], tips[3], 0.014, 0xead4a0);
      for (let i = 0; i < 3; i++) {
        const group = new THREE.Group();
        p.add(group);
        group.position.set(0, -0.72 - i * 0.18, -0.02);
        stick(group, [0, 0.11, 0], [0, -0.12, 0], 0.014, 0xedc286);
        pennant(group, colors[i % 2], -0.03, 0, 0).scale.setScalar(0.48);
        const other = pennant(group, colors[(i + 1) % 2], 0.02, 0.01, 0);
        other.scale.set(-0.48, 0.48, 0.48);
        tail.push(group);
      }
      return p;
    }
    const sailY = (h) => 1.08 + h * 0.9;
    function board() {
      const sky = document.createElement('canvas');
      sky.width = 12;
      sky.height = 256;
      const p = sky.getContext('2d'),
        grad = p.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, ['#8ec4d3', '#afd3cc', '#e9b398'][terrain]);
      grad.addColorStop(0.6, '#fbe6bc');
      grad.addColorStop(1, '#bcd5cd');
      p.fillStyle = grad;
      p.fillRect(0, 0, 12, 256);
      const skyMap = new THREE.CanvasTexture(sky);
      skyMap.colorSpace = THREE.SRGBColorSpace;
      texture.push(skyMap);
      scene.background = skyMap;
      const ripples = document.createElement('canvas');
      ripples.width = 768;
      ripples.height = 512;
      const sea = ripples.getContext('2d'),
        water = sea.createLinearGradient(0, 0, 0, 512);
      water.addColorStop(0, '#57aab8');
      water.addColorStop(0.55, '#84d1d1');
      water.addColorStop(1, '#b0dcd3');
      sea.fillStyle = water;
      sea.fillRect(0, 0, 768, 512);
      for (let i = 0; i < 260; i++) {
        const x = (i * 137) % 762,
          y = (i * 71) % 506;
        sea.strokeStyle = i % 3 ? '#d7edda' : '#68b9c4';
        sea.lineWidth = 1.1 + (i % 3) * 0.5;
        sea.beginPath();
        sea.moveTo(x, y);
        sea.bezierCurveTo(x + 4, y - 1.6, x + 11, y + 1.4, x + 19 + (i % 13), y);
        sea.stroke();
      }
      const seaMap = new THREE.CanvasTexture(ripples);
      seaMap.colorSpace = THREE.SRGBColorSpace;
      texture.push(seaMap);
      const seaPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 21),
        new THREE.MeshBasicMaterial({ map: seaMap }),
      );
      seaPlane.rotation.x = -Math.PI / 2;
      seaPlane.position.set(0, -0.66, -4);
      scene.add(seaPlane);
      for (let i = 0; i < 43; i++) {
        box(
          scene,
          0.18 + (i % 3) * 0.2,
          0.013,
          0.035,
          0xc0ddcd,
          ((i * 17) % 29) - 14,
          -0.65,
          ((i * 11) % 17) - 15,
        );
      }
      for (let i = 0; i < 7; i++) {
        const m = mesh(
          scene,
          new THREE.ConeGeometry(2.35 + (i % 3) * 0.2, 1.6 + (i % 2), 5),
          [0x9bb3ac, 0x8aa59f][i % 2],
          i * 3.25 - 9,
          -0.02,
          -9.8 - (i % 2) * 1.8,
        );
        m.scale.z = 0.65;
      }
      for (const [x, z, w, d] of [
        [-4, 1.65, 3.1, 5.4],
        [4.35, -1, 2.8, 5],
        [-2.0, 3.2, 2.7, 1.75],
      ]) {
        const cliff = mesh(
          scene,
          new THREE.CylinderGeometry(1, 0.79, 1.14, 9),
          0xc49e78,
          x,
          -0.46,
          z,
        );
        cliff.scale.set(w * 0.62, 1, d * 0.57);
        const turf = mesh(
          scene,
          new THREE.CylinderGeometry(1, 0.97, 0.16, 9),
          0xa3b77f,
          x,
          0.12,
          z,
        );
        turf.scale.set(w * 0.64, 1, d * 0.59);
      }
      for (let j = 0; j < 18; j++)
        box(scene, 0.215, 0.11, 1.28, j % 3 ? 0xc49e72 : 0xd3b384, -2.15 + j * 0.225, 0.22, 2.84);
      for (const x of [-1.95, -0.35, 1.42])
        for (const z of [2.27, 3.39]) stick(scene, [x, -0.68, z], [x, 0.44, z], 0.075, 0x96765b);
      for (let i = 0; i < 5; i++) {
        const x = -5 + i * 2.35,
          z = -8.0 + (i % 2) * 0.6;
        const c = mesh(
          scene,
          new THREE.SphereGeometry(0.68, 12, 7),
          0xffedce,
          x,
          2.35 + (i % 2) * 0.48,
          z,
          true,
        );
        c.scale.set(1.9, 0.32, 0.5);
      }
      const mastX = -2.15,
        mastZ = -4.65;
      const hull = mesh(
        scene,
        new THREE.CylinderGeometry(0.47, 0.26, 0.2, 7),
        0xb97657,
        mastX,
        -0.54,
        mastZ,
      );
      hull.scale.x = 1.6;
      hull.scale.z = 0.6;
      stick(scene, [mastX, -0.46, mastZ], [mastX, 0.4, mastZ], 0.024, 0x82634e);
      const sail = pennant(scene, 0xffe5ac, mastX, 0.19, mastZ);
      sail.scale.set(1.1, 2.2, 1);
      for (const x of [-3.05, 0, 3.05]) {
        for (const y of [-0.36, 0.36])
          stick(scene, [x + y, -0.5, -2.6], [x + y, 0.76, -2.6], 0.055, 0xa98159);
        box(scene, 1.28, 0.13, 1, 0xbfa16f, x, 0.69, -2.6);
      }
      E.actions.forEach((action, i) => {
        const x = E.lanes[action] * 1.52,
          group = new THREE.Group();
        group.position.set(x, sailY(1), -2.6);
        scene.add(group);
        const hoop = mesh(
          group,
          new THREE.TorusGeometry(0.67, 0.075, 9, 36),
          [0xdc8e73, 0xdab761, 0x70a9a2][i],
          0,
          0,
          0,
        );
        for (let j = 0; j < 4; j++) {
          const ribbon = pennant(group, colors[j % 2], -0.64 + 0.05 * (j % 2), 0.22 - j * 0.15, 0);
          ribbon.scale.setScalar(0.44);
          flutters.push(ribbon);
        }
        label(group, action, 0, 0.91, 0.01, 1.17);
        const hit = box(group, 1.42, 1.82, 0.28, 0xffffff, 0, -0.06, 0);
        hit.material.visible = false;
        hit.userData.action = action;
        aim.push(hit);
        const pole = stick(
          scene,
          [x - 0.63, 0.73, -2.66],
          [x - 0.63, sailY(2) + 0.08, -2.66],
          0.037,
          0xc3a36c,
        );
        rings.push({ group, pole, hoop });
      });
      for (const [x, z] of [
        [-4.8, -1],
        [-4.3, 0.28],
        [4.7, -0.47],
        [3.9, -3.1],
        [-4.7, 3],
      ]) {
        stick(scene, [x, 0.2, z], [x, 0.92, z], 0.07, 0x9a7a5c);
        for (let i = 0; i < 3; i++) {
          const leaf = mesh(
            scene,
            new THREE.IcosahedronGeometry(0.28, 0),
            [0x91a779, 0xdeacaa, 0xb2bb88][i],
            x + (i - 1) * 0.21,
            1.06 + (i % 2) * 0.16,
            z,
          );
          leaf.scale.y = 0.8;
        }
      }
      for (let i = 0; i < 8; i++) {
        const x = -5 + i * 0.23,
          z = 1.5 + (i % 3) * 0.23;
        stick(scene, [x, 0.2, z], [x, 0.38, z], 0.01, 0x8f9e62);
        mesh(scene, new THREE.IcosahedronGeometry(0.07, 0), i % 2 ? 0xedcc80 : 0xeba6b5, x, 0.4, z);
      }
      hero = sprite('michi-idle.webp', 1.15, 1.15, -1.16, 0.85, 2.69, true);
      runner = sprite('koko-idle.webp', 0.95, 0.95, 0.98, 0.77, 2.88, true);
      fox = sprite('kite-fox.webp', 1.93, 1.93, 4.0, 1.13, -0.5);
      for (let i = 0; i < 3; i++)
        seals.push(
          mesh(
            scene,
            new THREE.OctahedronGeometry(0.115),
            [0xe59c78, 0xf4d078, 0x8dc5b4][i],
            3.62 + i * 0.33,
            2.28,
            -0.5,
            true,
          ),
        );
      kite = paperKite();
      kite.scale.setScalar(1.17);
      const pts = new Float32Array(15 * 3),
        geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      cord = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x634f49 }));
      cord.frustumCulled = false;
      scene.add(cord);
    }
    function render(t) {
      if (disposed || !renderer) return;
      const dt = Math.min(80, t - last || 16);
      last = t;
      if (g) {
        const f = g.flight,
          fly = f && ['flight', 'miss', 'receipt', 'reward'].includes(g.phase),
          x = fly ? f.x * 1.52 : 0,
          y = fly ? sailY(f.y) : 2.0,
          z = fly ? 1.95 - f.beat * 1.14 : 1.85,
          s = reduced ? 1 : 1 - Math.exp(-dt / 95);
        kite.position.x += (x - kite.position.x) * s;
        kite.position.y += (y - kite.position.y) * s;
        kite.position.z += (z - kite.position.z) * s;
        kite.rotation.z +=
          ((fly ? -f.trim * 0.15 : 0) +
            (reduced ? 0 : 0.06 * Math.sin(t / 500)) -
            kite.rotation.z) *
          s;
        const p = cord.geometry.attributes.position;
        for (let i = 0; i < 15; i++) {
          const a = i / 14;
          p.setXYZ(
            i,
            -1.05 + (kite.position.x + 1.05) * a,
            0.73 + (kite.position.y - 0.73) * a - 0.19 * Math.sin(a * Math.PI),
            2.74 + (kite.position.z - 2.74) * a,
          );
        }
        p.needsUpdate = true;
      }
      if (!reduced) {
        tail.forEach((part, i) => (part.rotation.z = 0.18 * Math.sin(t / 360 + i * 0.55)));
        flutters.forEach((part, i) => (part.rotation.y = 0.3 * Math.sin(t / 330 + i)));
      }
      renderer.render(scene, cam);
      raf = requestAnimationFrame(render);
    }
    if (!flat)
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
        host.prepend(renderer.domElement);
        renderer.domElement.tabIndex = 0;
        renderer.domElement.setAttribute(
          'aria-label',
          'Three-dimensional kite course. Tap a bamboo hoop to aim your trim for the next wind beat.',
        );
        scene = new THREE.Scene();
        cam = new THREE.OrthographicCamera(-6, 6, 3.4, -3.4, 0.1, 70);
        cam.position.set(0, 4.7, 10);
        cam.lookAt(0, 1.25, -0.6);
        scene.add(new THREE.HemisphereLight(0xffefd8, 0xa1b5a2, 1.6));
        const sun = new THREE.DirectionalLight(0xffedcc, 1.4);
        sun.position.set(-4, 8, 4);
        scene.add(sun);
        board();
        const ray = new THREE.Raycaster();
        renderer.domElement.addEventListener('click', (ev) => {
          if (g?.phase !== 'flight') return;
          const r = renderer.domElement.getBoundingClientRect();
          ray.setFromCamera(
            {
              x: (2 * (ev.clientX - r.left)) / r.width - 1,
              y: 1 - (2 * (ev.clientY - r.top)) / r.height,
            },
            cam,
          );
          const hit = ray.intersectObjects(aim)[0];
          if (hit) send('aim:' + hit.object.userData.action);
        });
        resize = new ResizeObserver(() => {
          const w = host.clientWidth,
            h = Math.max(235, Math.min(440, w * 0.53)),
            ar = w / h,
            half = Math.max(2.55, 5.36 / ar);
          renderer.setSize(w, h);
          cam.left = -half * ar;
          cam.right = half * ar;
          cam.top = half;
          cam.bottom = -half;
          cam.updateProjectionMatrix();
        });
        resize.observe(host);
        raf = requestAnimationFrame(render);
      } catch {
        renderer?.domElement.remove();
        flat = true;
      }
    function update(state) {
      g = state;
      plane.hidden = !flat;
      if (renderer) renderer.domElement.hidden = flat;
      const f = g.flight,
        height = f ? f.height : 1;
      rings.forEach((r) => {
        r.group.position.y = sailY(height);
        r.pole.visible = true;
      });
      seals.forEach((s, i) => (s.visible = i >= g.wards.length));
      cells.forEach(({ x, h, el, a }) => {
        el.classList.toggle('kite-here', !!f && x === f.x && h === f.y);
        el.classList.toggle('hoop', !!a && h === height);
        if (a) {
          el.disabled = g.phase !== 'flight' || h !== height;
          el.textContent = h === height ? a : '';
        }
      });
    }
    function toggle() {
      if (!renderer || !scene) return;
      flat = !flat;
      update(g);
    }
    function dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      resize?.disconnect();
      scene?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      texture.forEach((t) => t.dispose());
      renderer?.dispose();
    }
    return { update, toggle, dispose };
  }
  return { mount };
})();
