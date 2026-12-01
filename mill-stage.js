const MillStage = (function () {
  function draw(canvas, pair, progress) {
    const g = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height;
    g.fillStyle = '#f1e3c9';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#aa8a69';
    g.lineWidth = 4;
    for (let e = 0; e < 4; e++) {
      const x = 72 + e * 136;
      g.beginPath();
      g.moveTo(w / 2, 18);
      g.lineTo(x, 98);
      g.stroke();
      g.fillStyle = 'rgb(' + MillEngine.rgb[e].join(',') + ')';
      g.fillRect(x - 42, 95, 84, 30);
      if (pair.includes(e)) {
        g.fillStyle = '#fff7cd';
        g.beginPath();
        g.arc(w / 2 + (x - w / 2) * progress, 18 + 76 * progress, 9, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  function animate(container, pair) {
    const T = window.THREE,
      canvas = document.createElement('canvas');
    canvas.width = 552;
    canvas.height = 145;
    container.replaceChildren(canvas);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let render;
    try {
      render = T && new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {}
    if (!render) {
      const fallback = document.createElement('canvas');
      fallback.width = 552;
      fallback.height = 145;
      container.replaceChildren(fallback);
      draw(fallback, pair, 1);
      return () => {};
    }
    render.setSize(552, 145, false);
    const scene = new T.Scene(),
      cam = new T.OrthographicCamera(-5.15, 5.15, 1.8, -1.8, 0.1, 50);
    cam.position.set(0, 7.7, 6.7);
    cam.lookAt(0, 0, 0);
    scene.add(new T.AmbientLight(0xffefd9, 1));
    const sun = new T.DirectionalLight(0xffffff, 0.95);
    sun.position.set(-3, 8, 4);
    scene.add(sun);
    const start = new T.Vector3(0, 0.47, -1.9),
      ends = [],
      beads = [];
    function mesh(geo, color) {
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.7 }));
      scene.add(m);
      return m;
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 2.4,
        end = new T.Vector3(x, 0.47, 0.82);
      ends.push(end);
      const dish = mesh(
        new T.CylinderGeometry(0.63, 0.45, 0.24, 8),
        new T.Color('rgb(' + MillEngine.rgb[i].join(',') + ')'),
      );
      dish.position.set(x, 0.08, 0.9);
      for (const off of [-0.1, 0.1]) {
        const a = start.clone(),
          b = end.clone();
        a.x += off;
        b.x += off;
        a.y = b.y = 0.23;
        const direction = b.clone().sub(a),
          rail = mesh(new T.CylinderGeometry(0.045, 0.045, direction.length(), 8), 0x95532c);
        rail.position.copy(a.clone().lerp(b, 0.5));
        rail.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
      }
      if (pair.includes(i)) {
        const m = mesh(new T.BoxGeometry(0.32, 0.14, 0.32), 0xffdf87);
        beads.push({ m, i });
      }
    }
    let raf = 0;
    const begin = performance.now();
    function frame(now) {
      const t = still ? 1 : Math.min(1, (now - begin) / 780);
      for (const { m, i } of beads) {
        m.position.copy(start).lerp(ends[i], t);
        m.rotation.y = t * Math.PI;
      }
      render.render(scene, cam);
      if (t < 1) raf = requestAnimationFrame(frame);
    }
    frame(begin);
    return () => {
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      render.dispose();
      render.forceContextLoss();
    };
  }
  function picture(s) {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 800;
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff0d5';
    g.fillRect(0, 0, 720, 800);
    g.strokeStyle = '#965f42';
    g.lineWidth = 3;
    g.strokeRect(21, 21, 678, 758);
    g.fillStyle = '#493a31';
    g.font = 'bold 36px Georgia';
    g.fillText('The Mosaic Mill', 56, 75);
    g.font = '18px Georgia';
    g.fillText('A fired tile panel from Michi and Koko', 57, 109);
    for (const t of MillEngine.ledger(s).tiles) {
      const j = t.position - 1,
        x = 59 + (j % 6) * 101,
        y = 139 + Math.floor(j / 6) * 101;
      g.fillStyle = 'rgb(' + t.color.join(',') + ')';
      g.fillRect(x, y, 96, 96);
      g.strokeStyle = '#f9edd4';
      g.lineWidth = 2;
      g.strokeRect(x + 6, y + 6, 84, 84);
      const glyph = ['✦', '❋', '◇', '☾'][t.motif];
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff0ce';
      g.font = '48px Georgia';
      g.fillText(glyph, x + 48, y + 48);
    }
    g.textAlign = 'left';
    g.font = '16px Georgia';
    g.fillStyle = '#503e33';
    g.fillText('36 tile tokens · two expert colors per tile', 59, 760);
    return canvas;
  }
  return { animate, picture };
})();
