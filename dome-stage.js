const DomeStage = (() => {
  const E = DomeDuel,
    colors = [0xe291af, 0xeab969, 0xaf91db];
  function mount(host, onAction) {
    const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const grid = document.createElement('div');
    grid.className = 'optics-paper';
    host.append(grid);
    let paper = new URLSearchParams(location.search).has('paper'),
      renderer,
      scene,
      camera,
      plates,
      rings,
      owl,
      spark,
      beam,
      raf,
      obs,
      dead = false,
      state,
      painted = '',
      turnable = false;
    const textures = [],
      targets = [],
      mirrors = [],
      gems = [],
      lights = [],
      grains = [];
    const xyz = ([x, y], h = 0.28) => new THREE.Vector3(x - 4, h, y - 3);
    function shape(parent, geometry, color, x, y, z, bright = false) {
      const mat = bright
        ? new THREE.MeshBasicMaterial({ color })
        : new THREE.MeshStandardMaterial({
            color,
            roughness: 0.64,
            metalness: 0.19,
            flatShading: true,
          });
      const m = new THREE.Mesh(geometry, mat);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    }
    const box = (parent, w, h, d, color, x, y, z, bright = false) =>
      shape(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, bright);
    function sprite(file, w, h, x, y, z, atlas = false) {
      const t = new THREE.TextureLoader().load('assets/' + file, () => {
        if (!dead) draw(performance.now());
      });
      textures.push(t);
      if (atlas) {
        t.repeat.x = 0.25;
        t.offset.x = 0;
      }
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }),
      );
      s.position.set(x, y, z);
      s.scale.set(w, h, 1);
      scene.add(s);
      return s;
    }
    function placard(parent, str, color, x, y, z, w = 1.2) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 80;
      const g = c.getContext('2d');
      g.fillStyle = '#2b2946';
      g.fillRect(0, 0, 256, 80);
      g.strokeStyle = color;
      g.lineWidth = 6;
      g.strokeRect(3, 3, 250, 74);
      g.textAlign = 'center';
      g.fillStyle = '#fff0d0';
      g.font = 'bold 37px Georgia';
      g.fillText(str, 128, 53);
      const t = new THREE.CanvasTexture(c);
      textures.push(t);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }),
      );
      sp.renderOrder = 3;
      sp.position.set(x, y, z);
      sp.scale.set(w, (w * 80) / 256, 1);
      parent.add(sp);
      return sp;
    }
    function reflect(parent, editable, label) {
      const holder = new THREE.Group();
      parent.add(holder);
      shape(
        holder,
        new THREE.CylinderGeometry(0.43, 0.49, 0.12, 8),
        editable ? 0xb88458 : 0x635779,
        0,
        0.14,
        0,
      );
      const spin = new THREE.Group();
      holder.add(spin);
      box(spin, 1.03, 0.21, 0.16, editable ? 0xe7bb72 : 0x79738d, 0, 0.32, 0);
      box(spin, 0.9, 0.23, 0.065, editable ? 0xacdfdf : 0xa4a4bd, 0, 0.37, 0, true);
      if (editable) {
        const cap = shape(
          holder,
          new THREE.CylinderGeometry(0.42, 0.42, 0.36, 12),
          0xffffff,
          0,
          0.31,
          0,
        );
        cap.material.transparent = true;
        cap.material.opacity = 0;
        cap.material.depthWrite = false;
        cap.userData.action = 'turn:' + label;
        targets.push(cap);
        placard(holder, String(label + 1), '#e9c57d', 0.3, 0.58, 0.24, 0.44);
      }
      return { holder, spin };
    }
    try {
      if (paper) throw Error('Paper sky chart requested');
      renderer = new THREE.WebGLRenderer({
        alpha: false,
        antialias: true,
        powerPreference: 'low-power',
      });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
      host.prepend(renderer.domElement);
      renderer.domElement.setAttribute(
        'aria-label',
        'Optical puzzle table. Tap one of the three numbered brass mirrors to turn it.',
      );
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x24223e);
      camera = new THREE.OrthographicCamera(-6.3, 6.3, 3.5, -3.5, 0.1, 100);
      camera.position.set(0, 11, 7.4);
      camera.lookAt(0, 0, -0.12);
      scene.add(new THREE.HemisphereLight(0xffe8c3, 0x645589, 1.55));
      const sun = new THREE.DirectionalLight(0xffd6b1, 1.6);
      sun.position.set(-3, 9, 5);
      scene.add(sun);
      plates = new THREE.Group();
      rings = new THREE.Group();
      scene.add(plates, rings);
      for (let i = 0; i < 58; i++) {
        const x = ((i * 37) % 131) / 10 - 6.4,
          z = ((i * 29) % 101) / 10 - 5.1;
        const s = shape(
          scene,
          new THREE.OctahedronGeometry(i % 5 === 0 ? 0.041 : 0.025),
          i % 3 ? 0xbdafdf : 0xf4db9a,
          x,
          -0.46,
          z,
          true,
        );
        grains.push(s);
      }
      box(plates, 9.56, 0.2, 7.5, 0x6c5572, 0, -0.13, 0);
      box(plates, 9.36, 0.18, 7.26, 0xb79061, 0, -0.015, 0);
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 9; x++) {
          box(plates, 0.966, 0.12, 0.967, (x + y) % 2 ? 0x454662 : 0x4b516c, x - 4, 0.09, y - 3);
        }
      for (const [i, y] of [1, 5].entries()) {
        const c = i ? 0xa493d9 : 0xe8bd72;
        shape(plates, new THREE.CylinderGeometry(0.37, 0.44, 0.22, 12), c, 4, 0.26, y - 3);
        shape(
          plates,
          i ? new THREE.OctahedronGeometry(0.27) : new THREE.SphereGeometry(0.25, 12, 8),
          c,
          4,
          0.54,
          y - 3,
          true,
        );
        placard(plates, i ? 'Star' : 'Moon', i ? '#c7a6ef' : '#f2cb84', 4.13, 0.94, y - 3, 1.05);
      }
      for (let i = 0; i < 5; i++) mirrors.push(reflect(plates, i >= 2, i - 2));
      for (let i = 0; i < 2; i++)
        lights.push(
          shape(
            plates,
            new THREE.ConeGeometry(0.23, 0.49, 12),
            i ? 0xf0c46c : 0xc3a5f5,
            -4,
            0.36,
            0,
            true,
          ),
        );
      const floor = shape(
        rings,
        new THREE.CylinderGeometry(3.63, 3.84, 0.18, 64),
        0x50445f,
        0,
        -0.06,
        0,
      );
      floor.scale.z = 0.82;
      const rim = shape(
        rings,
        new THREE.TorusGeometry(3.18, 0.045, 8, 72),
        0xe5c487,
        0,
        0.17,
        0,
        true,
      );
      rim.rotation.x = Math.PI / 2;
      rim.scale.y = 0.78;
      for (let i = 0; i < 3; i++) {
        const h = new THREE.Group();
        rings.add(h);
        const gem = shape(
          h,
          new THREE.OctahedronGeometry(0.57),
          [0x9fdad3, 0xf0be76, 0xb2a0e9][i],
          0,
          0.63,
          0,
        );
        gem.userData.index = i;
        targets.push(gem);
        placard(h, 'Lens ' + (i + 1), '#ead69e', 0, 1.45, 0, 1.35);
        gems.push({ h, gem });
      }
      owl = sprite('nebula-owl.webp', 1.63, 1.63, 5.22, 1.12, -1.84);
      sprite('michi-idle.webp', 1.19, 1.19, -5.12, 0.65, 1.8, true);
      sprite('koko-wave.webp', 1.22, 1.22, 5.1, 0.67, 2.5, true);
      spark = shape(scene, new THREE.SphereGeometry(0.12, 12, 8), 0xffdf72, 0, 0.46, 0, true);
      renderer.domElement.addEventListener('click', (ev) => {
        if (!state) return;
        const r = renderer.domElement.getBoundingClientRect(),
          ray = new THREE.Raycaster();
        ray.setFromCamera(
          new THREE.Vector2(
            ((ev.clientX - r.left) / r.width) * 2 - 1,
            1 - ((ev.clientY - r.top) / r.height) * 2,
          ),
          camera,
        );
        const active = targets.filter((o) => {
          let n = o;
          while (n) {
            if (!n.visible) return false;
            n = n.parent;
          }
          return true;
        });
        const hit = ray.intersectObjects(active)[0]?.object;
        if (!hit) return;
        if (hit.userData.action && turnable) onAction(hit.userData.action);
        else if (state.phase === 'echo' && Number.isInteger(hit.userData.index))
          onAction('lens:' + hit.userData.index);
      });
    } catch {
      renderer?.domElement.remove();
      renderer?.dispose();
      renderer = null;
      paper = true;
    }
    function clearBeam() {
      if (!beam) return;
      plates.remove(beam);
      beam.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      beam = null;
    }
    function drawBoard(g) {
      if (!renderer) return;
      const b = E.geometry(g, g.branch);
      plates.visible = g.phase !== 'echo';
      rings.visible = !plates.visible;
      for (const [i, item] of [...b.fixed, ...b.mirrors].entries()) {
        const m = mirrors[i];
        m.holder.position.set(item.x - 4, 0, item.y - 3);
        const face = item.face || g.mirrors[g.branch][i - 2];
        m.spin.rotation.y = face === '/' ? Math.PI / 4 : -Math.PI / 4;
      }
      lights.forEach((l, i) => {
        l.position.z = b.start[1] - 3;
        l.position.x = -4 + i * 0.16;
      });
      const path = g.beam
        ? g.beam.path.slice(0, g.beam.step + 1)
        : g.trial === g.branch
          ? E.trace(g, g.branch).path
          : [];
      clearBeam();
      beam = new THREE.Group();
      plates.add(beam);
      for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i],
          [a, c] = path[i - 1];
        box(
          beam,
          Math.abs(x - a) + 0.08,
          0.072,
          Math.abs(y - c) + 0.08,
          g.branch === 'low' ? 0xdeaccf : 0xffdb74,
          (x + a) / 2 - 4,
          0.45,
          (y + c) / 2 - 3,
          true,
        );
      }
      spark.visible = path.length > 0 && plates.visible;
      if (spark.visible) spark.position.copy(xyz(path.at(-1), 0.47));
      if (!plates.visible) {
        const left = g.carousel.filter((o) => !g.sorted.includes(o.delivery));
        gems.forEach(({ h, gem }, i) => {
          h.visible = i < left.length;
          if (!h.visible) return;
          const a = ((i - g.selected) * 2 * Math.PI) / left.length;
          h.position.set(2.56 * Math.sin(a), 0, 1.85 * Math.cos(a));
          gem.material.emissive.setHex(i === g.selected ? 0x4b4562 : 0x08070d);
        });
      }
    }
    function paperBoard(g) {
      if (g.phase === 'echo') {
        const left = g.carousel.filter((o) => !g.sorted.includes(o.delivery));
        grid.innerHTML =
          '<div class="sky-carousel">' +
          left
            .map(
              (v, i) =>
                '<button data-act="lens:' +
                i +
                '" aria-pressed="' +
                (i === g.selected) +
                '">◈ Lens ' +
                (i + 1) +
                '<br>' +
                v.delivery +
                '</button>',
            )
            .join('') +
          '</div>';
        return;
      }
      const b = E.geometry(g, g.branch),
        path = g.beam
          ? g.beam.path.slice(0, g.beam.step + 1)
          : g.trial === g.branch
            ? E.trace(g, g.branch).path
            : [];
      let out = '';
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 9; x++) {
          const i = b.mirrors.findIndex((p) => p.x === x && p.y === y),
            f = b.fixed.find((p) => p.x === x && p.y === y),
            glow = path.some((p) => p[0] === x && p[1] === y) ? ' lit' : '';
          if (i >= 0) {
            out +=
              '<button data-act="turn:' +
              i +
              '" class="glass' +
              glow +
              '" ' +
              (!turnable ? 'disabled' : '') +
              ' aria-label="Rotate mirror ' +
              (i + 1) +
              '">' +
              (i + 1) +
              ' ' +
              g.mirrors[g.branch][i] +
              '</button>';
            continue;
          }
          const pos = x + ',' + y;
          out +=
            '<span class="sky-tile' +
            glow +
            '">' +
            (b.goals[pos] || (b.start[0] === x && b.start[1] === y ? '✧' : f ? f.face : '·')) +
            '</span>';
        }
      grid.innerHTML = '<div class="sky-cells">' + out + '</div>';
    }
    function draw(t) {
      if (!state || paper || !renderer) return;
      owl.position.x = state.phase === 'echo' ? 0 : 5.18;
      owl.position.z = state.phase === 'echo' ? -1.7 : -1.8;
      owl.position.y =
        (state.phase === 'echo' ? 1.65 : 1.16) + (reduced ? 0 : 0.07 * Math.sin(t / 600));
      owl.scale.setScalar(state.phase === 'echo' ? 2.15 : 1.63);
      renderer.render(scene, camera);
    }
    function frame(t) {
      if (dead) return;
      if (!reduced && document.visibilityState === 'visible') draw(t);
      raf = requestAnimationFrame(frame);
    }
    function resize() {
      if (!renderer) return;
      const w = host.clientWidth,
        h = host.clientHeight,
        a = w / h,
        half = Math.max(3.62, 6.1 / a);
      renderer.setSize(w, h, false);
      camera.top = half;
      camera.bottom = -half;
      camera.right = half * a;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      draw(performance.now());
    }
    function mode() {
      grid.hidden = !paper;
      if (renderer) renderer.domElement.hidden = paper;
    }
    function update(g) {
      state = g;
      turnable = ['clear', 'fog'].includes(g.phase) && g.hearts > 0;
      const k = JSON.stringify([
        g.phase,
        g.branch,
        g.mirrors,
        g.trial,
        g.beam?.step,
        g.selected,
        g.sorted,
        g.hearts,
      ]);
      if (k !== painted) {
        painted = k;
        if (paper) paperBoard(g);
        else drawBoard(g);
      }
      draw(performance.now());
    }
    mode();
    obs = new ResizeObserver(resize);
    obs.observe(host);
    resize();
    raf = requestAnimationFrame(frame);
    return {
      update,
      toggle() {
        paper = !paper || !renderer;
        painted = '';
        mode();
        update(state);
      },
      dispose() {
        dead = true;
        cancelAnimationFrame(raf);
        obs.disconnect();
        clearBeam();
        scene?.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
        textures.forEach((t) => t.dispose());
        renderer?.dispose();
        renderer?.forceContextLoss();
      },
    };
  }
  return { mount };
})();
