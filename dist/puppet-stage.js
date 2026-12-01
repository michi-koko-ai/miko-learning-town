const PuppetStage = (function () {
  const E = PuppetEngine,
    T = window.THREE;
  const theme = {
    lagoon: ['#f6cb93', '#bacaae', '#8eb2ac', '#498b90', '#315c6c'],
    dusk: ['#fac29b', '#d3a6ad', '#a0829a', '#767397', '#4d567e'],
  };
  const cats = ['michi', 'koko'].map((k) => {
    const i = new Image();
    i.src = 'assets/' + k + '-idle.webp';
    return i;
  });
  const ready = () => Promise.all(cats.map((im) => im.decode().catch(() => {})));
  function path(c, pts, fill, stroke, width = 2) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function oval(c, x, y, rx, ry, color) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function rect(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function curve(c, coords, stroke, width = 2) {
    c.beginPath();
    c.moveTo(coords[0], coords[1]);
    c.bezierCurveTo(...coords.slice(2));
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
  function theater(c, back = 'lagoon', curtain = 'open', bulb = 0) {
    const pal = theme[back] || theme.lagoon;
    rect(c, 0, 0, 640, 360, '#4c302e');
    const sky = c.createLinearGradient(0, 0, 0, 270);
    sky.addColorStop(0, pal[0]);
    sky.addColorStop(1, pal[1]);
    rect(c, 28, 24, 584, 270, sky);
    oval(c, 430, 85, 25, 25, '#ffe7af');
    for (let i = 0; i < 5; i++) {
      const x = 75 + i * 104,
        y = 64 + (i % 3) * 21;
      oval(c, x, y, 24, 6, '#fff1d680');
      oval(c, x + 9, y - 3, 13, 7, '#fff1d680');
    }
    path(
      c,
      [
        [29, 182],
        [86, 141],
        [140, 161],
        [224, 111],
        [297, 158],
        [347, 140],
        [411, 165],
        [478, 126],
        [554, 152],
        [612, 116],
        [612, 258],
        [29, 258],
      ],
      pal[2],
    );
    path(
      c,
      [
        [29, 220],
        [102, 171],
        [174, 198],
        [238, 161],
        [314, 217],
        [385, 175],
        [443, 196],
        [533, 161],
        [611, 187],
        [611, 278],
        [29, 278],
      ],
      pal[3],
    );
    rect(c, 28, 224, 584, 51, pal[4]);
    for (let i = 0; i < 25; i++) {
      const x = 37 + ((i * 109) % 540),
        y = 230 + ((i * 21) % 36);
      path(
        c,
        [
          [x, y],
          [x + 5, y + 1],
          [x + 17, y - 1],
        ],
        null,
        '#e4ddbc70',
        1.6,
      );
    }
    c.fillStyle = '#75503f';
    c.beginPath();
    c.arc(515, 239, 55, Math.PI, 2 * Math.PI);
    c.arc(515, 239, 44, 0, Math.PI, true);
    c.fill();
    path(
      c,
      [
        [461, 223],
        [487, 211],
        [533, 211],
        [569, 223],
      ],
      null,
      '#e1bb84',
      4,
    );
    for (const right of [false, true]) {
      c.save();
      if (right) {
        c.translate(640, 0);
        c.scale(-1, 1);
      }
      const wide = curtain === 'closed' ? 265 : curtain === 'moving' ? 137 : 74;
      c.beginPath();
      c.moveTo(24, 14);
      c.lineTo(27 + wide, 14);
      c.bezierCurveTo(28 + wide, 95, 52 + wide * 0.4, 143, 51, 158);
      c.bezierCurveTo(62, 215, 73, 238, 83, 269);
      c.lineTo(24, 271);
      c.closePath();
      c.fillStyle = '#ac5348';
      c.fill();
      for (let i = 1; i < 5; i++)
        curve(
          c,
          [26 + (wide * i) / 5, 18, 32 + (wide * i) / 5, 91, 46 + i * 1.6, 144, 47, 159],
          i % 2 ? '#8d443f' : '#c26b58',
          3,
        );
      path(
        c,
        [
          [30, 150],
          [54, 156],
          [45, 164],
          [31, 160],
        ],
        '#d2ac69',
      );
      c.restore();
    }
    rect(c, 0, 0, 640, 15, '#79513d');
    rect(c, 0, 14, 640, 5, '#d8b071');
    for (let i = 0; i < 11; i++) {
      c.beginPath();
      c.moveTo(i * 62 - 7, 18);
      c.quadraticCurveTo(i * 62 + 24, 54, i * 62 + 55, 18);
      c.fillStyle = i % 2 ? '#934e46' : '#aa5d50';
      c.fill();
    }
    for (const x of [12, 612]) {
      rect(c, x, 0, 14, 282, '#805442');
      rect(c, x + 3, 0, 3, 280, '#bd915e');
    }
    rect(c, 0, 267, 640, 27, '#bb895e');
    for (let i = 0; i < 15; i++)
      path(
        c,
        [
          [i * 46, 267],
          [i * 46 - 10, 293],
        ],
        null,
        '#9d734e',
        1,
      );
    rect(c, 0, 292, 640, 9, '#735244');
    rect(c, 0, 301, 640, 59, '#5d423b');
    for (let i = 0; i < 13; i++) {
      const x = 16 + i * 52;
      oval(c, x, 343, 17, 5, '#432e30');
      path(
        c,
        [
          [x - 13, 338],
          [x - 9, 313],
          [x + 9, 313],
          [x + 14, 338],
        ],
        i % 3 === 0 ? '#9e7972' : i % 3 === 1 ? '#ab906d' : '#738b80',
      );
      oval(c, x, 313, 9, 3, '#dcc298');
    }
    for (let i = 0; i < 15; i++)
      oval(c, 22 + i * 42, 8, 2.3, 2.3, i % 2 === bulb ? '#fff0a7' : '#b48e5d');
  }
  function actor(c, kind, x, y, w, h, turn = 0, top = 28) {
    c.save();
    // The slacked puppet string is sampled as a Three.js quadratic Bézier in stage space.
    if (T) {
      const rope = new T.QuadraticBezierCurve(
        new T.Vector2(x - turn * 8, top),
        new T.Vector2(x + turn * 22, (top + y) / 2),
        new T.Vector2(x, y - h * 0.32),
      );
      path(
        c,
        rope.getPoints(10).map((p) => [p.x, p.y]),
        null,
        '#755f42',
        1.6,
      );
    } else
      path(
        c,
        [
          [x, top],
          [x, y - h * 0.32],
        ],
        null,
        '#755f42',
        1.6,
      );
    c.translate(x, y);
    c.rotate(turn);
    c.scale(w / 65, h / 65);
    if (kind === 'moon') {
      c.beginPath();
      c.moveTo(9, -30);
      c.bezierCurveTo(-38, -32, -35, 28, -2, 30);
      c.bezierCurveTo(11, 30, 24, 19, 27, 12);
      c.bezierCurveTo(-1, 19, -14, -11, 9, -30);
      c.fillStyle = '#efd084';
      c.fill();
      c.strokeStyle = '#927a52';
      c.lineWidth = 1.5;
      c.stroke();
      oval(c, -12, 4, 1.7, 2.4, '#493f37');
      oval(c, -14, 9, 3.5, 2, '#de9e77');
    } else if (kind === 'koi') {
      path(
        c,
        [
          [13, 0],
          [32, -20],
          [27, 0],
          [32, 18],
          [10, 12],
        ],
        '#bb737c',
        '#754957',
        1.5,
      );
      oval(c, -3, 0, 23, 15, '#f6dbaf');
      c.beginPath();
      c.ellipse(-8, -2, 11, 12, -0.4, 0, Math.PI * 2);
      c.fillStyle = '#b2799a';
      c.fill();
      path(
        c,
        [
          [-2, 4],
          [6, 15],
          [11, 8],
        ],
        '#c77e8c',
      );
      oval(c, -16, -4, 2, 2.3, '#413d3b');
      oval(c, -19, 3, 3.5, 2, '#e1a385');
    } else if (kind === 'star') {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const t = -Math.PI / 2 + (i * Math.PI) / 5,
          r = i % 2 ? 13 : 28;
        return [Math.cos(t) * r, Math.sin(t) * r];
      });
      path(c, pts, '#ecaf78', '#a57651');
      oval(c, -5, 2, 1.6, 2, '#4d4440');
      oval(c, 5, 2, 1.6, 2, '#4d4440');
    } else if (kind === 'bell') {
      c.beginPath();
      c.moveTo(-23, 14);
      c.bezierCurveTo(-16, 7, -20, -20, -3, -23);
      c.bezierCurveTo(16, -26, 19, 5, 24, 14);
      c.closePath();
      c.fillStyle = '#6ba4ba';
      c.fill();
      c.strokeStyle = '#477e91';
      c.lineWidth = 2;
      c.stroke();
      oval(c, 0, 15, 26, 5, '#426e86');
      oval(c, 0, 18, 5, 5, '#d8a75a');
      oval(c, 0, -22, 4, 4, '#e5bd7b');
    } else {
      rect(c, -12, -17, 24, 35, '#c8904a');
      rect(c, -8, -12, 16, 22, '#f7d37e');
      path(
        c,
        [
          [-17, -16],
          [0, -26],
          [17, -16],
        ],
        '#82715a',
      );
    }
    c.restore();
  }
  function actorAt(c, kind, b, angle = 0, dy = 0) {
    actor(c, kind, b.x + b.w / 2, b.y + b.h / 2 + dy, b.w, b.h, angle);
  }
  function sign(c, b, text, locked) {
    rect(c, b.x, b.y, b.w, b.h, locked ? '#a29b83' : '#3e6967');
    rect(c, b.x + 3, b.y + 3, b.w - 6, b.h - 6, locked ? '#b4ae98' : '#608b80');
    c.fillStyle = locked ? '#514f44' : '#fff4d9';
    c.textAlign = 'center';
    c.font = 'bold 13px Nunito, sans-serif';
    c.fillText(text, b.x + b.w / 2, b.y + b.h / 2 + 5);
  }
  function performance(c, show, time) {
    const p = (((time % 2400) + 2400) % 2400) / 600,
      k = Math.floor(p),
      u = p - k,
      beat = show.beats[k];
    theater(c, show.backdrop, 'open', k % 2);
    const positions = [190, 320, 443];
    E.roles.forEach((who, i) => {
      const act = beat[who],
        v = Math.sin(Math.PI * u),
        center = positions[i],
        x = center + (act === 'swing' ? Math.sin(2 * Math.PI * u) * 34 : 0),
        y = 173 + (act === 'bow' ? v * 23 : act === 'hop' ? -v * 46 : 0),
        tilt = act === 'bow' ? v * 0.52 : act === 'swing' ? Math.sin(2 * Math.PI * u) * 0.24 : 0;
      oval(c, center, 261, 22 - Math.abs(y - 173) * 0.13, 4, '#5d6d6380');
      actor(c, who, x, y, 74, 77, tilt);
    });
    cats.forEach((im, i) => {
      if (im.complete && im.naturalWidth)
        c.drawImage(im, 0, 0, im.naturalWidth / 4, im.naturalHeight, i ? 520 : 45, 222, 52, 52);
    });
  }
  function stage(model) {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 360;
    const g = c.getContext('2d');
    if (model.kind === 'show') {
      performance(g, model.show, model.time || 0);
      return c;
    }
    const st = model.scene || {};
    theater(
      g,
      'lagoon',
      model.kind === 'cue' ? st.curtain : model.kind === 'wings' && !model.gate ? 'moving' : 'open',
      st.bulb || 0,
    );
    if (model.kind === 'pin') {
      const f = E.shots[model.round];
      for (const [k, box] of [
        ['star', { x: 119, y: 170, w: 53, h: 52 }],
        ['lamp', { x: 473, y: 122, w: 40, h: 46 }],
        [f.actor, f.box],
      ])
        actorAt(
          g,
          k,
          box,
          model.pulled && k === f.actor ? 0.35 : 0,
          model.pulled && k === f.actor ? -22 : 0,
        );
    }
    if (model.kind === 'pin' && model.latched) {
      const f = E.shots[model.round],
        x = f.box.x + f.box.w / 2;
      rect(g, x - 10, 49, 20, 8, '#a65346');
      rect(g, x - 4, 47, 8, 12, '#deb781');
    }
    if (model.kind === 'wings') {
      for (const p of E.props.filter((v) => v.visible)) {
        if (p.shape === 'button')
          sign(
            g,
            p.box,
            p.id === 'gate' ? (model.gate ? 'Curtain up' : 'Raise curtain') : 'Locked hoist',
            !p.enabled,
          );
        else actorAt(g, p.id, p.box, p.id === 'koi' && model.swim ? 0.35 : 0);
      }
    }
    if (model.kind === 'cue') {
      const spot = st.spot;
      actor(g, 'moon', 245, 175, 69, 74, 0);
      if (st.curtain === 'open')
        actor(
          g,
          'koi',
          spot.x,
          spot.y + (st.pose === 'bow' ? 11 : 0),
          76,
          60,
          st.pose === 'bow' ? 0.5 : 0,
        );
      else {
        g.save();
        g.strokeStyle = '#dbc5a0';
        g.setLineDash([4, 4]);
        g.strokeRect(spot.x - 25, spot.y - 19, 50, 38);
        g.restore();
      }
      sign(
        g,
        { x: 64, y: 244, w: 110, h: 37 },
        st.curtain === 'closed'
          ? 'Raise curtain'
          : st.curtain === 'moving'
            ? 'In motion'
            : 'Curtain open',
        st.curtain !== 'closed',
      );
    }
    return c;
  }
  function shot(model) {
    const source = stage(model);
    if (model.kind !== 'pin') return source;
    const f = E.shots[model.round],
      out = document.createElement('canvas');
    out.width = f.image.w;
    out.height = f.image.h;
    const c = out.getContext('2d');
    rect(c, 0, 0, out.width, out.height, '#33303a');
    c.drawImage(source, f.crop.x, f.crop.y, f.crop.w, f.crop.h, f.ink.x, f.ink.y, f.ink.w, f.ink.h);
    return out;
  }
  function draw(target, model, pin, tip) {
    const a = shot(model);
    target.width = a.width;
    target.height = a.height;
    const c = target.getContext('2d');
    c.drawImage(a, 0, 0);
    if (pin) {
      const d = a.width / 100;
      c.strokeStyle = '#fff8d3';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(pin.x, pin.y, d, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = '#633c55';
      c.lineWidth = 2;
      path(
        c,
        [
          [pin.x - d * 1.5, pin.y],
          [pin.x + d * 1.5, pin.y],
        ],
        null,
        c.strokeStyle,
        2,
      );
      path(
        c,
        [
          [pin.x, pin.y - d * 1.5],
          [pin.x, pin.y + d * 1.5],
        ],
        null,
        c.strokeStyle,
        2,
      );
    }
    if (tip && pin) {
      path(
        c,
        [
          [pin.x, pin.y],
          [tip.x, tip.y],
        ],
        null,
        '#a63d4d',
        3,
      );
      oval(c, tip.x, tip.y, 5, 5, '#d43f48');
    }
  }
  return { ready, stage, shot, draw, performance };
})();
