/* A small orthographic tabletop. Three.js owns the camera, world transforms and picking.
   A 2D canvas paints the flat illustrated faces so a GPU context is optional. */
(() => {
  let loading;
  function loadThree() {
    if (window.THREE) return Promise.resolve(THREE);
    if (!loading)
      loading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'assets/three.min.js';
        script.onload = () => resolve(window.THREE);
        script.onerror = () => {
          loading = null;
          reject(new Error('Rack artwork unavailable'));
        };
        document.head.append(script);
      });
    return loading;
  }
  let angle = 0;
  const fillings = ['#fff1cb', '#edb7a0', '#b1d19c', '#d1adbf'];
  class MochiRack extends HTMLElement {
    async connectedCallback() {
      this.data = JSON.parse(this.dataset.board);
      this.innerHTML =
        '<div class="rack-caption"><b>Physical mochi rack</b><button type="button" data-turn>Turn the rack ↻</button></div><div class="rack-stage"><canvas aria-label="Mochi trays viewed in three dimensions"></canvas><div class="rack-pins"></div></div><p class="rack-readout" aria-live="polite">Each tray is one page. Pick a tray to read its owners.</p>';
      this.canvas = this.querySelector('canvas');
      this.readout = this.querySelector('.rack-readout');
      this.pins = this.querySelector('.rack-pins');
      try {
        this.T = await loadThree();
      } catch {
        this.hidden = true;
        return;
      }
      if (!this.isConnected) return;
      const T = this.T,
        cols = Math.min(3, this.data.pages.length),
        rows = Math.ceil(this.data.pages.length / cols);
      this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
      this.picker = new T.Raycaster();
      this.box = new T.BoxGeometry(2.35, 0.85, 1.75);
      this.material = new T.MeshBasicMaterial();
      this.trays = this.data.pages.map((_, id) => {
        const m = new T.Mesh(this.box, this.material);
        m.position.set(
          ((id % cols) - (cols - 1) / 2) * 2.75,
          0.35,
          (Math.floor(id / cols) - (rows - 1) / 2) * 2.2,
        );
        m.userData.id = id;
        m.updateMatrixWorld();
        return m;
      });
      this.querySelector('[data-turn]').onclick = () => {
        angle = (angle + 1) % 4;
        this.draw();
      };
      this.pins.onclick = (e) => {
        const b = e.target.closest('[data-page]');
        if (b) this.inspect(Number(b.dataset.page));
      };
      this.canvas.onclick = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const p = new T.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((e.clientY - rect.top) / rect.height) * 2,
        );
        this.picker.setFromCamera(p, this.camera);
        const hit = this.picker.intersectObjects(this.trays, false)[0];
        if (hit) this.inspect(hit.object.userData.id);
      };
      this.observer = new ResizeObserver(() => this.draw());
      this.observer.observe(this.canvas);
      this.draw();
    }
    disconnectedCallback() {
      this.observer?.disconnect();
      this.box?.dispose();
      this.material?.dispose();
    }
    inspect(id) {
      if (this.hasAttribute('data-split')) {
        this.closest('.page-board')
          .querySelector('[data-do="split"][data-value="' + id + '"]')
          .click();
        return;
      }
      const owners = Object.keys(this.data.tables).filter((owner) =>
        this.data.tables[owner].includes(id),
      );
      this.readout.textContent =
        'P' + id + ' · ' + owners.join(' + ') + ' · ' + this.data.pages[id].join(' · ');
      this.active = id;
      this.draw();
    }
    draw() {
      if (!this.isConnected) return;
      const T = this.T,
        cam = this.camera,
        c = this.canvas,
        w = c.clientWidth,
        height = c.clientHeight;
      if (!w || !height) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.round(w * dpr);
      c.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const turn = [0.42, -0.42, Math.PI + 0.42, Math.PI - 0.42][angle];
      cam.position.set(10 * Math.sin(turn), 11, 10 * Math.cos(turn));
      cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld();
      const plane = [];
      for (const tray of this.trays)
        for (const x of [-1.3, 1.3])
          for (const z of [-1.05, 1.05])
            for (const y of [-0.2, 1]) {
              plane.push(
                new T.Vector3(tray.position.x + x, y, tray.position.z + z).applyMatrix4(
                  cam.matrixWorldInverse,
                ),
              );
            }
      const xs = plane.map((p) => p.x),
        ys = plane.map((p) => p.y);
      const lx = Math.min(...xs),
        rx = Math.max(...xs),
        by = Math.min(...ys),
        ty = Math.max(...ys);
      const zoom = Math.min((w - 20) / (rx - lx), (height - 18) / (ty - by)),
        cx = (lx + rx) / 2,
        cy = (by + ty) / 2;
      cam.left = cx - w / (2 * zoom);
      cam.right = cx + w / (2 * zoom);
      cam.top = cy + height / (2 * zoom);
      cam.bottom = cy - height / (2 * zoom);
      cam.updateProjectionMatrix();
      function project(x, y, z) {
        const p = new T.Vector3(x, y, z).project(cam);
        return [((p.x + 1) * w) / 2, ((1 - p.y) * height) / 2, p.z];
      }
      function polygon(points, fill) {
        ctx.beginPath();
        points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = '#593f38';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const pos = (mesh) => project(mesh.position.x, 0, mesh.position.z)[2];
      const sorted = [...this.trays].sort((a, b) => pos(b) - pos(a));
      const pins = [];
      for (const tray of sorted) {
        const id = tray.userData.id,
          x = tray.position.x,
          z = tray.position.z;
        const corners = [
          [-1.17, -0.87],
          [1.17, -0.87],
          [1.17, 0.87],
          [-1.17, 0.87],
        ];
        const top = corners.map(([u, v]) => project(x + u, 0.17, z + v)),
          low = corners.map(([u, v]) => project(x + u, -0.05, z + v));
        const sides = top
          .map((_, i) => [i, (i + 1) % 4])
          .sort(([a, b], [u, v]) => top[u][2] + top[v][2] - (top[a][2] + top[b][2]));
        for (const [a, b] of sides) polygon([top[a], top[b], low[b], low[a]], '#b6795e');
        polygon(top, id === this.active ? '#eac084' : '#d39f72');
        const buns = this.data.pages[id]
          .map((word, i) => ({
            word,
            i,
            p: project(x + ((i % 2) - 0.5) * 0.83, 0.36, z + (Math.floor(i / 2) - 0.5) * 0.68),
          }))
          .sort((a, b) => b.p[2] - a.p[2]);
        for (const { i, p, word } of buns) {
          const rad = zoom * 0.39;
          ctx.beginPath();
          ctx.ellipse(p[0], p[1], rad, rad * 0.76, 0, 0, Math.PI * 2);
          ctx.fillStyle = { mint: '#90c59b', plum: '#cd8aaa' }[word] || fillings[i];
          ctx.fill();
          ctx.strokeStyle = '#947a65';
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(
            p[0] - rad * 0.25,
            p[1] - rad * 0.29,
            rad * 0.25,
            rad * 0.1,
            -0.42,
            0,
            Math.PI * 2,
          );
          ctx.fillStyle = '#fff8dc';
          ctx.fill();
        }
        const [px, py] = project(x, 0.12, z);
        pins.push({ id, px, py });
      }
      for (const { id, px, py } of pins) {
        let pin = this.pins.querySelector('[data-page="' + id + '"]');
        if (!pin) {
          pin = document.createElement('button');
          pin.type = 'button';
          pin.dataset.page = String(id);
          pin.textContent = 'P' + id;
          pin.setAttribute('aria-label', 'Pick physical tray P' + id);
          this.pins.append(pin);
        }
        pin.style.left = (100 * px) / w + '%';
        pin.style.top = (100 * py) / height + '%';
      }
    }
  }
  customElements.define('mochi-rack', MochiRack);
})();
