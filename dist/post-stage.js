const PostStage = (() => {
  const E = PostDuel,
    W = 456,
    H = 173,
    left = -22,
    bottom = -28,
    top = H + bottom,
    palette = ['#ef97ac', '#f9c975', '#b4a9ef'];
  function mount(host, aim) {
    let paper = new URLSearchParams(location.search).has('paper'),
      renderer,
      scene,
      camera,
      letter,
      arm,
      bunny,
      g,
      guide = false,
      dead = false,
      raf = 0,
      previous = -1,
      lastFrame = 0,
      smooth = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches,
      textures = [],
      pads = [];
    const backdrop = document.createElement('canvas');
    backdrop.className = 'air-paper';
    host.append(backdrop);
    const ctx = backdrop.getContext('2d');
    const overlay = document.createElement('canvas');
    overlay.className = 'air-overlay';
    host.append(overlay);
    const fx = overlay.getContext('2d');
    host.setAttribute('role', 'group');
    host.setAttribute(
      'aria-label',
      'Moonshot river. Tap the distance you want to aim for, then launch using the controls.',
    );
    function mesh(geo, color, x, y, z) {
      const obj = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true }),
      );
      obj.position.set(x, y, z);
      scene.add(obj);
      return obj;
    }
    const block = (w, h, d, color, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), color, x, y, z);
    function sprite(file, w, h, x, y, z, atlas = false) {
      const tex = new THREE.TextureLoader().load('assets/' + file);
      textures.push(tex);
      if (atlas) {
        tex.repeat.x = 0.25;
        tex.offset.x = 0;
      }
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
      );
      sp.scale.set(w, h, 1);
      sp.position.set(x, y, z);
      scene.add(sp);
      return sp;
    }
    try {
      if (paper) throw Error('Paper chart requested');
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.className = 'air-gl';
      host.insertBefore(renderer.domElement, overlay);
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(left, left + W, top, bottom, 0.1, 1000);
      camera.position.set(0, 0, 260);
      camera.lookAt(0, 0, 0);
      scene.add(new THREE.HemisphereLight(0xffefdb, 0x5963a1, 1.8));
      const sun = new THREE.DirectionalLight(0xffdab9, 1.6);
      sun.position.set(-20, 75, 95);
      scene.add(sun);
      const ground = (x, wide) => {
        const rock = mesh(new THREE.DodecahedronGeometry(1, 0), 0x6e6788, x, -19, -6);
        rock.scale.set(wide, 12, 11);
        block(wide * 1.75, 2.6, 16, 0x9d9a83, x, -9, -4);
      };
      ground(0, 25);
      block(20, 3.2, 7, 0xb78465, 0, -5, 1);
      block(3, 12, 4, 0xac6658, -5, 0, 3);
      arm = block(3.2, 17, 4, 0xdb9c71, -1, 4, 4);
      arm.rotation.z = -0.45;
      sprite('michi-idle.webp', 22, 22, -12, 3, 8, true);
      for (const [i, b] of E.bins.entries()) {
        const x = b.x,
          c = [0xb4637f, 0xd2a153, 0x8476ad][i];
        ground(x, 30);
        block(20, 12, 10, 0xeac7a0, x + 9, -1, -8);
        const roof = mesh(new THREE.ConeGeometry(18, 9, 4), c, x + 9, 9, -8);
        roof.rotation.y = Math.PI / 4;
        roof.scale.z = 0.68;
        block(5, 8, 1, 0x73516b, x + 9, -2, 0);
        for (const d of [-6, 6]) block(3.4, 4, 1, 0xffcb7c, x + 9 + d, 1, 0);
        const dish = mesh(new THREE.CylinderGeometry(b.r, b.r * 0.78, 5, 12), c, x, -1, 5);
        dish.scale.z = 0.38;
        pads.push(dish);
        for (const dx of [-b.r, b.r]) {
          block(1.2, 9, 1.2, 0xc8a281, x + dx, 0, 5);
          const lamp = mesh(new THREE.SphereGeometry(1.8, 8, 8), 0xffd892, x + dx, 4.7, 5);
          lamp.scale.y = 1.16;
        }
      }
      sprite('koko-wave.webp', 20, 20, 368, 3, 9, true);
      bunny = sprite('moon-postmaster.webp', 39, 39, 390, 84, -6);
      letter = block(9, 6, 1.6, 0xffe1af, 0, 0, 10);
      const seal = new THREE.Mesh(
        new THREE.SphereGeometry(1.25, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xb9536c }),
      );
      seal.position.z = 1;
      letter.add(seal);
    } catch {
      if (renderer) {
        renderer.domElement.remove();
        renderer.dispose();
      }
      renderer = null;
      paper = true;
    }
    function native(c) {
      const d = c.getBoundingClientRect(),
        scale = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.max(1, Math.round(d.width * scale));
      c.height = Math.max(1, Math.round(d.height * scale));
    }
    function resize() {
      native(backdrop);
      native(overlay);
      if (renderer) {
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        renderer.setSize(host.clientWidth, host.clientHeight, false);
      }
      draw(performance.now());
    }
    const toScreen = (p, c) => [((p.x - left) / W) * c.width, ((top - p.y) / H) * c.height];
    function chart() {
      ctx.clearRect(0, 0, backdrop.width, backdrop.height);
      const sx = backdrop.width / W,
        sy = backdrop.height / H;
      ctx.save();
      ctx.scale(sx, sy);
      ctx.translate(-left, top);
      const text = (s, x, y, size) => {
        ctx.font = size + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff5d5';
        ctx.fillText(s, x, -y);
      };
      for (const [i, b] of E.bins.entries()) {
        ctx.fillStyle = '#7e728e';
        ctx.beginPath();
        ctx.ellipse(b.x, 16, b.r + 5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette[i];
        ctx.fillRect(b.x - b.r, 0, b.r * 2, 7);
        text(['🏮', '🔔', '🏮'][i], b.x + 6, 7, 13);
      }
      text('🐈', 0, 0, 15);
      text('🐇', 390, 80, 21);
      ctx.restore();
    }
    function draw(t) {
      if (dead || !g) return;
      const f = g.flight,
        mail = E.mail(g),
        p = f || E.predict(g);
      let pos = f ? f.points[f.frame] : { x: 0, y: 0 };
      if (f && !f.awaitEcho && smooth && !reduced && f.frame + 1 < f.points.length) {
        const frac = Math.min(1, Math.max(0, (t - lastFrame) / 82));
        const next = f.points[f.frame + 1];
        pos = { x: pos.x + (next.x - pos.x) * frac, y: pos.y + (next.y - pos.y) * frac };
      }
      if (paper) chart();
      else if (renderer) {
        bunny.position.x = f?.awaitEcho ? pos.x + 26 : 390;
        bunny.position.y =
          (f?.awaitEcho ? pos.y + 17 : 83) + (reduced ? 0 : 2.5 * Math.sin(t / 950));
        bunny.material.rotation = reduced ? 0 : 0.065 * Math.sin(t / 800);
        letter.visible = !!f;
        letter.position.set(pos.x, pos.y + 2, 10);
        letter.rotation.z = f ? -0.14 * f.frame : 0;
        arm.rotation.z = f ? -0.9 : -0.4;
        pads.forEach((pad, i) => {
          pad.material.emissive.setHex(mail?.to === i ? 0x4d3028 : 0x130f18);
        });
        renderer.render(scene, camera);
      }
      fx.clearRect(0, 0, overlay.width, overlay.height);
      const scale = overlay.width / W;
      const dot = (pt, color, size) => {
        const [x, y] = toScreen(pt, overlay);
        fx.fillStyle = color;
        fx.beginPath();
        fx.arc(x, y, size * scale, 0, Math.PI * 2);
        fx.fill();
      };
      if (g.last && !f) {
        for (const pt of g.last.filter((_, i) => i % 2 === 0))
          dot(pt, 'rgba(206,226,251,.48)', 0.65);
      }
      if (mail && !g.bad && !g.won) {
        const trail = f
          ? f.points.slice(0, f.frame + 1)
          : p.points.slice(0, guide ? undefined : Math.ceil(p.points.length * 0.43));
        for (const pt of trail) dot(pt, f ? '#ffdf91' : '#ffedae', f ? 1.15 : 1);
      }
      if (f?.awaitEcho) {
        const [x, y] = toScreen({ x: pos.x + 10, y: pos.y + 4 }, overlay);
        fx.font = 'bold ' + Math.round(11 * scale) + 'px sans-serif';
        fx.textAlign = 'left';
        fx.fillStyle = '#ffb9dd';
        fx.fillText('✉', x, y);
      }
      if (f && paper) {
        const [x, y] = toScreen(pos, overlay);
        fx.font = 'bold ' + Math.round(9 * scale) + 'px sans-serif';
        fx.fillStyle = '#ffda9d';
        fx.fillText('✉', x - 3 * scale, y);
      }
      for (const [i, b] of E.bins.entries()) {
        const [x, y] = toScreen({ x: b.x, y: -17 }, overlay),
          font = Math.max(9 * (overlay.width / Math.max(1, host.clientWidth)), 5.3 * scale);
        fx.font = 'bold ' + font + 'px sans-serif';
        fx.textAlign = 'center';
        const name = E.desks[i],
          w = fx.measureText(name).width + 10 * scale;
        fx.fillStyle = mail?.to === i ? '#8a533f' : '#36334f';
        fx.fillRect(x - w / 2, y - font, w, font * 1.42);
        fx.fillStyle = '#fff2cb';
        fx.fillText(name, x, y);
      }
    }
    function frame(t) {
      draw(t);
      if (!dead) raf = requestAnimationFrame(frame);
    }
    function view() {
      backdrop.hidden = !paper;
      if (renderer) renderer.domElement.hidden = paper;
    }
    host.addEventListener('click', (e) => {
      if (!g || g.flight || !E.mail(g)) return;
      const r = host.getBoundingClientRect(),
        desired = left + ((e.clientX - r.left) / r.width) * W;
      let best = 0,
        err = Infinity;
      for (let pull = 0; pull < 12; pull++) {
        const x = E.trajectory(g.loft, pull, E.wind(g)).at(-1).x;
        if (Math.abs(x - desired) < err) {
          err = Math.abs(x - desired);
          best = pull;
        }
      }
      aim(best);
    });
    const obs = new ResizeObserver(resize);
    obs.observe(host);
    view();
    resize();
    raf = requestAnimationFrame(frame);
    return {
      update(s, show, auto) {
        g = s;
        guide = show;
        smooth = auto;
        const i = g.flight?.frame ?? -1;
        if (i !== previous) {
          previous = i;
          lastFrame = performance.now();
        }
        draw(performance.now());
      },
      toggle() {
        paper = !paper || !renderer;
        view();
      },
      mode: () => (paper ? 'paper' : '3D'),
      dispose() {
        dead = true;
        cancelAnimationFrame(raf);
        obs.disconnect();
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
