const BentoStage = (() => {
  function mount(host, send) {
    const paper = document.createElement('div');
    paper.className = 'paperbelt';
    host.append(paper);
    const flat = new URLSearchParams(location.search).has('paper');
    let renderer,
      scene,
      camera,
      observer,
      raf,
      state,
      disposed = false,
      angle = 0,
      targetAngle = 0,
      previous = 0,
      ready = false;
    const trays = [],
      targets = [],
      lamps = [],
      meals = [],
      seals = [],
      petals = [],
      textures = [],
      reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
    function mesh(group, geo, color, x, y, z) {
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.67 }));
      m.position.set(x, y, z);
      group.add(m);
      return m;
    }
    const box = (p, w, h, d, c, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
    const disc = (p, r, h, c, x, y, z, n = 32) =>
      mesh(p, new THREE.CylinderGeometry(r, r, h, n), c, x, y, z);
    function sprite(file, w, h, x, y, z, atlas = false) {
      const t = new THREE.TextureLoader().load('assets/' + file);
      textures.push(t);
      t.colorSpace = THREE.SRGBColorSpace;
      if (atlas) t.repeat.x = 0.25;
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }),
      );
      s.position.set(x, y, z);
      s.scale.set(w, h, 1);
      scene.add(s);
      return s;
    }
    function label(p, text, x, y, z) {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 72;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#582e3d';
      ctx.fillRect(0, 0, 160, 72);
      ctx.fillStyle = '#fff0cb';
      ctx.font = 'bold 43px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText(text, 80, 51);
      const t = new THREE.CanvasTexture(c);
      textures.push(t);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
      s.renderOrder = 4;
      s.position.set(x, y, z);
      s.scale.set(0.77, 0.35, 1);
      p.add(s);
    }
    function lunch(p, i) {
      box(p, 1.27, 0.2, 0.92, 0x674349, 0, 0.02, 0);
      box(p, 1.15, 0.21, 0.8, [0xc45758, 0x699788, 0xeaba7e, 0xa581ac][i], 0, 0.08, 0);
      box(p, 0.52, 0.12, 0.64, 0xf9e4bc, -0.28, 0.23, 0);
      for (let n = 0; n < 3; n++) {
        const roll = disc(
          p,
          0.17,
          0.17,
          [0xe8af50, 0x96ab70, 0xeb947e][(i + n) % 3],
          0.29,
          0.27,
          (n - 1) * 0.18,
          12,
        );
        roll.scale.x = 1.22;
      }
      const ume = mesh(p, new THREE.SphereGeometry(0.095, 10, 8), 0xc25161, -0.28, 0.34, 0);
      ume.scale.y = 0.6;
    }
    function draw(t) {
      if (disposed || !renderer) return;
      const dt = Math.min(100, t - previous || 16);
      previous = t;
      angle += (targetAngle - angle) * (reduced ? 1 : 1 - Math.exp(-dt / 90));
      trays.forEach((p, i) => {
        const a = ((i - angle) * Math.PI) / 2;
        p.position.set(Math.sin(a) * 3.12, 0.77, Math.cos(a) * 1.58 + 0.25);
      });
      petals.forEach((m, i) => {
        if (!reduced) {
          m.position.y = 4.3 - ((t / 2400 + i * 0.43) % 3.9);
          m.rotation.z = t / 1850 + i;
        }
      });
      renderer.render(scene, camera);
      raf = requestAnimationFrame(draw);
    }
    if (!flat)
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'low-power',
        });
        renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
        host.prepend(renderer.domElement);
        renderer.domElement.setAttribute(
          'aria-label',
          'Three-dimensional lunch conveyor. Tap a labeled bento to rotate it into the tongs.',
        );
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0xf6cfbf);
        camera = new THREE.OrthographicCamera(-6, 6, 3.3, -3.3, 0.1, 90);
        camera.position.set(0, 7, 10);
        camera.lookAt(0, 1.1, 0);
        scene.add(new THREE.HemisphereLight(0xfff1db, 0xb88688, 1.45));
        const sun = new THREE.DirectionalLight(0xfff0ca, 1.2);
        sun.position.set(-4, 8, 5);
        scene.add(sun);
        box(scene, 15, 0.3, 9, 0xe2b397, 0, -0.45, 0);
        for (let i = -8; i < 9; i++) box(scene, 0.035, 0.02, 9, 0xc49b86, i, -0.286, 0);
        for (const x of [-4.6, 4.6]) box(scene, 0.18, 4.9, 0.22, 0x89565a, x, 2, -2.3);
        for (let i = 0; i < 13; i++) {
          box(scene, 0.77, 0.15, 1.15, i % 2 ? 0xf7d5b7 : 0xcf777a, (i - 6) * 0.75, 3.36, -2.05);
          box(scene, 0.72, 0.34, 0.14, i % 2 ? 0xf7d5b7 : 0xcf777a, (i - 6) * 0.75, 3.19, -1.54);
        }
        const base = disc(scene, 1, 0.52, 0x895b58, 0, 0.05, 0.25, 64);
        base.scale.set(4.13, 1, 2.12);
        const belt = disc(scene, 1, 0.18, 0x596d64, 0, 0.39, 0.25, 64);
        belt.scale.set(4.0, 1, 2.02);
        const core = disc(scene, 1, 0.2, 0xf4c495, 0, 0.48, 0.25, 64);
        core.scale.set(2.25, 1, 0.91);
        for (let i = 0; i < 52; i++) {
          const a = (i * Math.PI) / 26;
          const tick = box(
            scene,
            0.065,
            0.035,
            0.3,
            0x849589,
            Math.sin(a) * 3.5,
            0.495,
            Math.cos(a) * 1.72 + 0.25,
          );
          tick.rotation.y = a;
        }
        for (let i = 0; i < 4; i++) {
          const p = new THREE.Group();
          scene.add(p);
          const meal = new THREE.Group();
          p.add(meal);
          lunch(meal, i);
          meals.push(meal);
          label(p, ['A1', 'B1', 'A2', 'B2'][i], 0, 0.67, 0);
          trays.push(p);
          const hit = box(p, 1.46, 0.9, 1.03, 0xffffff, 0, 0.24, 0);
          hit.material.visible = false;
          hit.userData.i = i;
          targets.push(hit);
        }
        for (const x of [-0.67, 0.67]) {
          const stand = disc(scene, 0.43, 0.15, 0x9b6352, x, 0.68, -0.1);
          box(scene, 0.055, 0.73, 0.06, 0xa46c4a, x, 0.99, -0.41);
          const s = mesh(scene, new THREE.ConeGeometry(0.36, 0.27, 24), 0xc18954, x, 1.47, -0.12);
          const b = disc(scene, 0.29, 0.04, 0xffcd87, x, 1.32, -0.12);
          const delivery = new THREE.Group();
          lunch(delivery, 1);
          delivery.scale.setScalar(0.49);
          delivery.position.set(x, 0.84, -0.08);
          scene.add(delivery);
          lamps.push({ stand, s, b, delivery });
        }
        for (const x of [-0.54, 0.54]) {
          const tong = box(scene, 0.08, 0.09, 0.94, 0xffda76, x, 0.75, 2.4);
          tong.rotation.y = x > 0 ? -0.2 : 0.2;
        }
        sprite('bento-chef.webp', 2.38, 2.38, 0, 2, -1.62);
        sprite('michi-idle.webp', 1.42, 1.42, -4, 1.1, 1.19, true);
        sprite('koko-idle.webp', 1.42, 1.42, 4, 1.1, 1.19, true);
        for (let i = 0; i < 3; i++) {
          const seal = mesh(
            scene,
            new THREE.TorusGeometry(0.16, 0.046, 8, 24),
            [0xffb94f, 0xde909f, 0x6ba589][i],
            (i - 1) * 0.54,
            2.92,
            -1.37,
          );
          seal.rotation.x = -0.14;
          seals.push(seal);
        }
        for (const x of [-3.65, 3.65]) {
          const lamp = mesh(scene, new THREE.SphereGeometry(0.28, 20, 14), 0xf3a080, x, 2.62, -1.9);
          lamp.scale.y = 1.32;
          disc(scene, 0.15, 0.07, 0x77484a, x, 2.27, -1.9);
          box(scene, 0.035, 0.45, 0.035, 0x72454a, x, 3.01, -1.9);
          for (const y of [2.48, 2.62, 2.76]) {
            const band = mesh(
              scene,
              new THREE.TorusGeometry(0.26, 0.011, 5, 20),
              0xffe5b7,
              x,
              y,
              -1.9,
            );
            band.rotation.x = Math.PI / 2;
          }
        }
        for (let i = 0; i < 16; i++) {
          const m = mesh(
            scene,
            new THREE.OctahedronGeometry(0.048),
            0xf39dae,
            ((i * 3.71) % 9) - 4.5,
            3.12,
            ((i * 0.91) % 4) - 2,
          );
          m.scale.x = 1.7;
          petals.push(m);
        }
        const ray = new THREE.Raycaster();
        renderer.domElement.addEventListener('click', (e) => {
          if (state?.phase !== 'cook') return;
          const r = renderer.domElement.getBoundingClientRect();
          ray.setFromCamera(
            {
              x: ((e.clientX - r.left) / r.width) * 2 - 1,
              y: 1 - ((e.clientY - r.top) / r.height) * 2,
            },
            camera,
          );
          const hit = ray.intersectObjects(targets)[0];
          if (hit) send('align:' + hit.object.userData.i);
        });
        observer = new ResizeObserver(() => {
          const w = host.clientWidth,
            h = Math.max(215, Math.min(420, w * 0.51));
          renderer.setSize(w, h);
          const ar = w / h,
            half = Math.max(2.75, 5.22 / ar);
          camera.left = -ar * half;
          camera.right = ar * half;
          camera.top = half;
          camera.bottom = -half;
          camera.updateProjectionMatrix();
        });
        observer.observe(host);
        ready = true;
        raf = requestAnimationFrame(draw);
      } catch {
        renderer?.domElement.remove();
      }
    function update(g) {
      state = g;
      let diff = (g.selected - targetAngle) % 4;
      if (diff > 2) diff -= 4;
      if (diff < -2) diff += 4;
      targetAngle += diff;
      seals.forEach((s, i) => {
        s.visible = i >= g.wards.length;
      });
      meals.forEach((m, i) => {
        m.visible = g.phase === 'compare' || g.jobs[i].state === 'ready';
      });
      lamps.forEach((v, i) => {
        v.delivery.visible = !!g.running[i];
        v.b.material.color.setHex(g.running[i] ? 0xffcf39 : 0x947e64);
      });
      paper.innerHTML =
        (!ready
          ? '<div class="flat-art" role="img" aria-label="Michi, Koko and their sakura bento kitchen"></div>'
          : '') +
        '<div class="trayline">' +
        g.jobs
          .map(
            (j, i) =>
              '<button data-act="align:' +
              i +
              '" aria-pressed="' +
              (g.selected === i) +
              '" ' +
              (g.phase === 'cook' ? '' : 'disabled') +
              '><span>' +
              ['🍙', '🍱', '🍘', '🍡'][i] +
              '</span><b>' +
              j.id +
              '</b><small>' +
              j.state +
              '</small></button>',
          )
          .join('') +
        '</div>';
    }
    function dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      if (scene)
        scene.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
        });
      textures.forEach((t) => t.dispose());
      renderer?.dispose();
    }
    return { update, dispose };
  }
  return { mount };
})();
