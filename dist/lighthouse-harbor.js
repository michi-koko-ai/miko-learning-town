(function () {
  const w = 720,
    h = 282,
    T = window.THREE,
    cam = T ? new T.OrthographicCamera(-10.3, 10.3, 4.05, -4.05, 0.1, 100) : null;
  if (cam) {
    cam.position.set(0, 13, 16);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
  }
  function point(x, y, z) {
    if (!cam) return [360 + 35 * x, 142 + 23 * z - 27 * y];
    const p = new T.Vector3(x, y, z).project(cam);
    return [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2];
  }
  const berths = Array.from({ length: 9 }, (_, i) =>
    point(
      -3.3 + (Math.floor(i / 3) % 2 ? 2 - (i % 3) : i % 3) * 4.1,
      0,
      -3.25 + Math.floor(i / 3) * 3.15,
    ),
  );
  const cats = ['michi', 'koko'].map((name) => {
    const pic = new Image();
    pic.src = 'assets/' + name + '-idle.webp';
    return pic;
  });
  class LighthouseHarbor extends HTMLElement {
    connectedCallback() {
      this.innerHTML =
        '<div class="harbor-water"><canvas aria-hidden="true"></canvas><div class="berth-buttons" role="group" aria-label="Sail to a scroll buoy"></div></div>';
      this.canvas = this.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.section = this.querySelector('.harbor-water');
      const buttons = this.querySelector('.berth-buttons');
      berths.forEach(([x, y], i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.berth = i;
        button.setAttribute('aria-label', 'Sail to buoy ' + (i + 1));
        button.textContent = i + 1;
        button.style.left = (x / w) * 100 + '%';
        button.style.top = ((y + 10) / h) * 100 + '%';
        button.addEventListener('click', () =>
          this.dispatchEvent(new CustomEvent('sail', { bubbles: true, detail: i })),
        );
        buttons.append(button);
      });
      this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.pos = [...berths[0]];
      this.active = 0;
      this.marked = [];
      this.width = 0;
      this.visible = true;
      this.observer = new IntersectionObserver(([obs]) => {
        this.visible = obs.isIntersecting;
        this.wake();
      });
      this.observer.observe(this);
      this.resizer = new ResizeObserver(() => this.wake());
      this.resizer.observe(this);
      cats.forEach((img) => {
        if (!img.complete) img.addEventListener('load', () => this.wake(), { once: true });
      });
      this.paint(0);
      this.wake();
    }
    disconnectedCallback() {
      this.observer?.disconnect();
      this.resizer?.disconnect();
      cancelAnimationFrame(this.frame);
    }
    wake() {
      if (!this.isConnected || this.frame || !this.visible) return;
      this.frame = requestAnimationFrame((t) => {
        this.frame = 0;
        this.paint(t);
        if (!this.motion.matches) this.wake();
      });
    }
    setState(index, marked = []) {
      this.active = index;
      this.marked = marked;
      this.querySelectorAll('[data-berth]').forEach((b, i) => {
        b.setAttribute('aria-pressed', String(i === index));
        b.classList.toggle('marked', marked.includes(i));
      });
      this.wake();
    }
    paint(t) {
      const c = this.ctx;
      if (!c) return;
      const time = this.motion.matches ? 0 : t / 1000,
        dpr = Math.min(window.devicePixelRatio || 1, 2),
        cw = Math.max(320, Math.round((this.clientWidth || 720) * dpr));
      if (this.width !== cw) {
        this.width = cw;
        this.canvas.width = cw;
        this.canvas.height = Math.round((cw * h) / w);
      }
      c.setTransform(this.canvas.width / w, 0, 0, this.canvas.height / h, 0, 0);
      const gradient = c.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, '#b7e6dc');
      gradient.addColorStop(0.36, '#77bbbb');
      gradient.addColorStop(1, '#488d9b');
      c.fillStyle = gradient;
      c.fillRect(0, 0, w, h);
      const line = (pts, col, thick, close = false) => {
        c.beginPath();
        pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        if (close) {
          c.closePath();
          c.fillStyle = col;
          c.fill();
        } else {
          c.strokeStyle = col;
          c.lineWidth = thick;
          c.stroke();
        }
      };
      const ellipse = (x, y, rx, ry, col) => {
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        c.fillStyle = col;
        c.fill();
      };
      for (let i = 0; i < 38; i++) {
        const x = ((i * 109 + ((time * 3) % 60)) % 740) - 15,
          y = 15 + ((i * 47) % 265);
        line(
          [
            [x, y],
            [x + 7, y + 1],
            [x + 14, y - 1],
            [x + 20, y],
          ],
          i % 3 ? '#c3e4d45e' : '#d3f2e4',
          1.5,
        );
      }
      // Twin hills, a tiny village and a striped tower rise above the water.
      line(
        [
          [0, 26],
          [40, 7],
          [61, 13],
          [89, 3],
          [124, 19],
          [155, 11],
          [197, 26],
        ],
        '#81b1a3',
        0,
        true,
      );
      for (let i = 0; i < 8; i++) {
        const x = 12 + i * 17,
          y = 11 + (i % 3) * 4;
        c.fillStyle = '#efe2ba';
        c.fillRect(x, y, 11, 11);
        line(
          [
            [x - 2, y],
            [x + 5, y - 6],
            [x + 12, y],
          ],
          '#c77c67',
          0,
          true,
        );
      }
      ellipse(80, 134, 61, 17, '#496f72');
      ellipse(80, 128, 58, 13, '#b9b18b');
      line(
        [
          [57, 127],
          [65, 63],
          [88, 63],
          [98, 127],
        ],
        '#f7e9ce',
        0,
        true,
      );
      line(
        [
          [61, 99],
          [63, 86],
          [91, 86],
          [93, 99],
        ],
        '#c77160',
        0,
        true,
      );
      line(
        [
          [66, 72],
          [67, 62],
          [87, 62],
          [89, 72],
        ],
        '#b85c51',
        0,
        true,
      );
      c.fillStyle = '#eac273';
      c.fillRect(65, 48, 23, 13);
      line(
        [
          [60, 48],
          [76, 36],
          [94, 48],
        ],
        '#526775',
        0,
        true,
      );
      line(
        [
          [64, 62],
          [90, 62],
        ],
        '#536b72',
        3,
      );
      const dest = berths[this.active] || berths[0],
        blend = this.motion.matches ? 1 : 0.105;
      this.pos[0] += (dest[0] - this.pos[0]) * blend;
      this.pos[1] += (dest[1] - this.pos[1]) * blend;
      line(
        [
          [76, 54],
          [dest[0] + 18, dest[1] - 2],
          [dest[0] - 18, dest[1] + 1],
        ],
        '#ffedab58',
        0,
        true,
      );
      c.save();
      c.setLineDash([3, 7]);
      line(berths, '#d3ecd9a0', 2);
      c.restore();
      berths.forEach(([x, y], i) => {
        ellipse(x, y + 4, 24, 5, '#37778270');
        c.fillStyle = '#e5c997';
        c.fillRect(x - 19, y - 5, 38, 6);
        c.fillStyle = '#8f7759';
        c.fillRect(x - 16, y + 1, 3, 6);
        c.fillRect(x + 11, y + 1, 3, 6);
        line(
          [
            [x - 9, y - 4],
            [x - 9, y - 24],
          ],
          '#7b6c50',
          2,
        );
        line(
          [
            [x - 8, y - 24],
            [x + 8, y - 22],
            [x + 1, y - 16],
            [x - 8, y - 16],
          ],
          this.marked.includes(i) ? '#eeb755' : '#e48f76',
          0,
          true,
        );
      });
      const x = this.pos[0] + 30,
        y = this.pos[1] + Math.sin(time * 2.6) * 1.8;
      ellipse(x, y + 7, 23, 4, '#e2edcba0');
      line(
        [
          [x - 22, y - 4],
          [x + 24, y - 5],
          [x + 15, y + 5],
          [x - 13, y + 6],
        ],
        '#6c534b',
        0,
        true,
      );
      line(
        [
          [x - 22, y - 5],
          [x + 24, y - 6],
          [x + 21, y - 2],
          [x - 19, y - 1],
        ],
        '#f6c67d',
        0,
        true,
      );
      cats.forEach((im, i) => {
        if (im.complete && im.naturalWidth)
          c.drawImage(
            im,
            0,
            0,
            im.naturalWidth / 4,
            im.naturalHeight,
            x - 19 + 16 * i,
            y - 31,
            29,
            29,
          );
      });
    }
  }
  customElements.define('lighthouse-harbor', LighthouseHarbor);
})();
