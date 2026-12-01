/* A side-on flight diorama. All steering controls also work with the illustrated fallback. */
const PortStage = (() => {
  let dispose = () => {};
  function mount(host, signs, initial, effect) {
    dispose();
    host.classList.add('wind-' + effect);
    host.innerHTML =
      '<div class="sky-signs">' +
      signs.map((s, i) => '<span style="top:' + [18, 50, 82][i] + '%">' + s + '</span>').join('') +
      '</div><div class="flight-alt"></div><img src="assets/cloudberry-nimbus.webp" class="stormcat" alt="Nimbus the storm kitten">';
    const alt = host.querySelector('.flight-alt');
    let target = initial,
      raf,
      ro,
      renderer,
      scene,
      craft,
      cleanTextures = [];
    function steer(i) {
      target = i;
      alt.style.top = [18, 50, 82][i] + '%';
    }
    alt.innerHTML = '<span>🎈</span><b>Michi &amp; Koko</b>';
    steer(initial);
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setClearColor(0x000000, 0);
      host.prepend(renderer.domElement);
      scene = new THREE.Scene();
      const cam = new THREE.OrthographicCamera(-6, 6, 3.2, -3.2, 0.1, 40);
      cam.position.set(0, 0, 12);
      scene.add(new THREE.HemisphereLight(0xfff6d6, 0xbecde2, 1.85));
      const sun = new THREE.DirectionalLight(0xffecd2, 1.1);
      sun.position.set(-3, 6, 5);
      scene.add(sun);
      function solid(parent, geo, color, x, y, z) {
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.77 }));
        m.position.set(x, y, z);
        parent.add(m);
        return m;
      }
      const rings = [0, 1, 2].map((n) => {
        const ring = solid(
          scene,
          new THREE.TorusGeometry(0.46, 0.055, 8, 36),
          [0xffdf7e, 0x89e3dc, 0xffac8c][n],
          0,
          [2, 0, -2][n],
          0,
        );
        ring.rotation.y = 0.7;
        return ring;
      });
      craft = new THREE.Group();
      scene.add(craft);
      const canopy = solid(craft, new THREE.SphereGeometry(0.55, 24, 20), 0xff985d, 0, 0.34, 0);
      canopy.scale.set(1, 1.14, 1);
      const stripe = solid(
        craft,
        new THREE.TorusGeometry(0.533, 0.035, 8, 36),
        0xffdb81,
        0,
        0.34,
        0,
      );
      stripe.rotation.x = Math.PI / 2;
      solid(craft, new THREE.CylinderGeometry(0.27, 0.21, 0.29, 12), 0x975234, 0, -0.62, 0);
      for (const x of [-0.23, 0.23])
        solid(craft, new THREE.CylinderGeometry(0.014, 0.014, 0.76, 6), 0x755745, x, -0.16, 0.06);
      for (const [i, cat] of ['michi', 'koko'].entries()) {
        const tex = new THREE.TextureLoader().load('assets/' + cat + '-idle.webp');
        tex.repeat.set(0.25, 1);
        cleanTextures.push(tex);
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
        );
        sp.scale.set(0.43, 0.43, 1);
        sp.position.set(-0.14 + i * 0.28, -0.37, 0.24);
        craft.add(sp);
      }
      function fit() {
        const { width: w, height: h } = host.getBoundingClientRect();
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        cam.left = (-3.2 * w) / h;
        cam.right = -cam.left;
        cam.updateProjectionMatrix();
      }
      ro = new ResizeObserver(fit);
      ro.observe(host);
      fit();
      craft.position.set(cam.left * 0.38, [2, 0, -2][target], 0);
      alt.hidden = true;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const born = performance.now();
      function frame(t) {
        const age = Math.max(0, t - born);
        const gust = reduced ? 0 : Math.max(0, 1 - age / 620);
        for (let i = 0; i < rings.length; i++) {
          rings[i].position.x = cam.right * (0.46 + (reduced ? 0 : 0.055 * Math.cos(t / 540 + i)));
          rings[i].scale.setScalar(i === target ? 1.17 : 0.88);
        }
        const y = [2, 0, -2][target];
        craft.position.x =
          cam.left * 0.38 + (effect === 'hit' ? 1.08 * gust : effect === 'miss' ? -0.43 * gust : 0);
        craft.position.y = reduced ? y : craft.position.y + (y - craft.position.y) * 0.14;
        craft.rotation.z = reduced
          ? 0
          : 0.045 * Math.sin(t / 420) + (effect === 'miss' ? 0.28 * gust * Math.sin(age / 42) : 0);
        renderer.render(scene, cam);
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    } catch {
      alt.hidden = false;
    }
    dispose = () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      scene?.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
      cleanTextures.forEach((t) => t.dispose());
      renderer?.dispose();
      renderer?.forceContextLoss();
      host.replaceChildren();
      dispose = () => {};
    };
    return steer;
  }
  return { mount, close: () => dispose() };
})();
