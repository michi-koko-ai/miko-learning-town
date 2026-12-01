const PrismStage = (function () {
  function net(colors) {
    const c = document.createElement('canvas');
    c.width = 1350;
    c.height = 710;
    const g = c.getContext('2d'),
      origin = 68,
      top = 170,
      side = 192;
    g.fillStyle = '#fcf2d6';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#29475a';
    g.font = 'bold 41px Georgia';
    g.fillText('Prism Glassworks', origin, 72);
    g.font = '22px Georgia';
    g.fillText('Michi & Koko’s six-sided paper lantern', origin, 115);
    for (let band = 0; band < 2; band++)
      for (let p = 0; p < 6; p++) {
        const x = origin + p * side,
          y = top + band * side,
          pts = [
            [x, y],
            [x + side, y],
            [x + side, y + side],
            [x, y + side],
          ];
        [
          [0, 1, 2],
          [0, 2, 3],
        ].forEach((tri, t) => {
          g.beginPath();
          tri.forEach((k, i) => (i ? g.lineTo(...pts[k]) : g.moveTo(...pts[k])));
          g.closePath();
          g.fillStyle = 'rgb(' + colors[band * 12 + p * 2 + t].join(',') + ')';
          g.fill();
          g.lineWidth = 3;
          g.strokeStyle = '#765e58';
          g.stroke();
        });
      }
    const right = origin + 6 * side,
      bottom = top + 2 * side;
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(right, top);
    g.lineTo(right + 44, top + 22);
    g.lineTo(right + 44, bottom - 22);
    g.lineTo(right, bottom);
    g.stroke();
    g.save();
    g.translate(right + 29, top + 210);
    g.rotate(-Math.PI / 2);
    g.font = '18px Georgia';
    g.fillStyle = '#503f49';
    g.fillText('Glue tab', 0, 0);
    g.restore();
    g.setLineDash([8, 7]);
    g.strokeStyle = '#fff0c4';
    g.lineWidth = 3;
    for (let p = 1; p <= 6; p++) {
      g.beginPath();
      g.moveTo(origin + p * side, top);
      g.lineTo(origin + p * side, bottom);
      g.stroke();
    }
    g.fillStyle = '#29475a';
    g.font = '19px Georgia';
    g.fillText(
      'Cut around the outline. Fold the six vertical creases and join the tab to the first panel.',
      origin,
      bottom + 63,
    );
    g.fillText(
      'The diagonal lines and the horizontal middle line are part of the glass pattern.',
      origin,
      bottom + 96,
    );
    return c;
  }
  function mount(host, colors, angle, turn) {
    const T = window.THREE;
    let r;
    try {
      if (T) r = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {}
    if (!r) {
      const c = net(colors);
      c.className = 'flat-net';
      host.replaceChildren(c);
      return {
        dispose() {},
        rotate() {},
        paint(v) {
          host.replaceChildren(net(v));
        },
      };
    }
    const canvas = r.domElement,
      scene = new T.Scene(),
      camera = new T.PerspectiveCamera(32, 1, 0.1, 30),
      body = new T.Group();
    scene.add(body);
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    host.replaceChildren(canvas);
    camera.position.set(0, 0.55, 6.7);
    camera.lookAt(0, 0.08, 0);
    scene.add(new T.AmbientLight(0xffeacf, 1.3));
    const light = new T.DirectionalLight(0xffe1aa, 1.2);
    light.position.set(-3, 4, 4);
    scene.add(light);
    const copper = new T.MeshStandardMaterial({
        color: 0x946c4c,
        metalness: 0.44,
        roughness: 0.43,
      }),
      rim = new T.MeshStandardMaterial({ color: 0xd4a661, metalness: 0.5, roughness: 0.35 }),
      faceMaterials = [];
    const pos = (p, y) =>
      new T.Vector3(1.03 * Math.sin((p * Math.PI) / 3), y, 1.03 * Math.cos((p * Math.PI) / 3));
    function rod(a, b, thick, mat) {
      const d = b.clone().sub(a),
        m = new T.Mesh(new T.CylinderGeometry(thick, thick, d.length(), 7), mat);
      m.position.copy(a).lerp(b, 0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      body.add(m);
    }
    for (let p = 0; p < 6; p++) {
      for (const y of [-0.87, 0, 0.87]) rod(pos(p, y), pos(p + 1, y), y === 0 ? 0.018 : 0.033, rim);
      rod(pos(p, -0.87), pos(p, 0.87), 0.029, copper);
      rod(pos(p, 0.87), new T.Vector3(0, 1.24, 0), 0.031, rim);
      rod(pos(p, -0.87), new T.Vector3(0, -1.05, 0), 0.022, copper);
      for (let band = 0; band < 2; band++) {
        const y = 0.87 - band * 0.87,
          pts = [pos(p, y), pos(p + 1, y), pos(p + 1, y - 0.87), pos(p, y - 0.87)];
        rod(pts[0], pts[2], 0.018, copper);
        [
          [0, 1, 2],
          [0, 2, 3],
        ].forEach((tri, k) => {
          const idx = band * 12 + p * 2 + k,
            geo = new T.BufferGeometry();
          geo.setAttribute(
            'position',
            new T.Float32BufferAttribute(
              tri.flatMap((i) => pts[i].toArray()),
              3,
            ),
          );
          const material = new T.MeshBasicMaterial({
            side: T.DoubleSide,
            color: new T.Color('rgb(' + colors[idx].join(',') + ')'),
          });
          const glass = new T.Mesh(geo, material);
          faceMaterials[idx] = material;
          body.add(glass);
        });
      }
    }
    const cap = new T.Mesh(new T.ConeGeometry(0.99, 0.36, 6), copper);
    cap.position.y = 1.045;
    cap.rotation.y = Math.PI / 6;
    body.add(cap);
    const hook = new T.Mesh(new T.TorusGeometry(0.15, 0.024, 8, 24), rim);
    hook.position.y = 1.35;
    body.add(hook);
    rod(new T.Vector3(0, 1.49, 0), new T.Vector3(0, 2.4, 0), 0.015, copper);
    function paint(v) {
      v.forEach((rgb, i) => faceMaterials[i].color.setStyle('rgb(' + rgb.join(',') + ')'));
      r.render(scene, camera);
    }
    function rotate(a) {
      body.rotation.y = (a * Math.PI) / 180;
      r.render(scene, camera);
    }
    const size = () => {
      const w = Math.max(1, host.clientWidth),
        h = Math.max(1, host.clientHeight);
      r.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      rotate(angle);
    };
    let press = null;
    const down = (e) => {
        press = { x: e.clientX, a: angle };
        canvas.setPointerCapture(e.pointerId);
      },
      move = (e) => {
        if (press) {
          angle = Math.round(press.a + (e.clientX - press.x) * 0.7);
          rotate(angle);
          turn(angle);
        }
      },
      up = () => {
        press = null;
      };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    const observer = new ResizeObserver(size);
    observer.observe(host);
    size();
    return {
      paint,
      rotate(a) {
        angle = a;
        rotate(a);
      },
      dispose() {
        observer.disconnect();
        const mats = new Set();
        body.traverse((o) => {
          o.geometry?.dispose();
          if (o.material) mats.add(o.material);
        });
        mats.forEach((m) => m.dispose());
        r.dispose();
        r.forceContextLoss();
      },
    };
  }
  return { net, mount };
})();
