/* Project a little tabletop with Three.js. The SVG cats share one coordinate
   system with the buildings and keep native pointer and keyboard hit targets. */
const PicnicSquare = (() => {
  const T = window.THREE,
    camera = T ? new T.OrthographicCamera(-10, 10, 5.2, -5.2, 0.1, 100) : null;
  if (camera) {
    camera.position.set(0, 12, 15);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }
  function xy(x, y, z) {
    if (!camera) return [360 + x * 36, 176 + z * 22 - y * 28];
    const p = new T.Vector3(x, y, z).project(camera);
    return [(p.x + 1) * 360, (1 - p.y) * 176];
  }
  function poly(coords, fill, stroke = '#8d775b') {
    return (
      '<polygon points="' +
      coords
        .map((c) =>
          xy(...c)
            .map(Math.round)
            .join(','),
        )
        .join(' ') +
      '" fill="' +
      fill +
      '" stroke="' +
      stroke +
      '" stroke-width="1.3" stroke-linejoin="round"/>'
    );
  }
  function pad(x, z, w, d, color) {
    return poly(
      [
        [x - w, 0, z - d],
        [x + w, 0, z - d],
        [x + w, 0, z + d],
        [x - w, 0, z + d],
      ],
      color,
    );
  }
  const buildings = { Bakery: [-5.9, -3.4], Footbridge: [0, -3.0], Gazebo: [6, -3.2] };
  function landmark(name, x, z) {
    const corner = (dx, y, dz) => [x + dx, y, z + dz],
      front = 1.05,
      back = -0.9,
      w = 1.7;
    let ink = pad(x, z, 2.1, 1.6, '#c8b98b');
    if (name === 'Footbridge') {
      ink += poly(
        [
          corner(-w, 0.35, back),
          corner(w, 0.35, back),
          corner(w, 0.35, front),
          corner(-w, 0.35, front),
        ],
        '#ddba84',
      );
      for (const side of [-1, 1]) {
        const [a, b] = xy(x + side * w, 0, z + front),
          [c, d] = xy(x + side * w, 1, z + front);
        ink +=
          '<path d="M' + a + ' ' + b + 'L' + c + ' ' + d + '" stroke="#69564a" stroke-width="5"/>';
      }
      const [a, b] = xy(x - w, 0.85, z + front),
        [c, d] = xy(x + w, 0.85, z + front);
      ink +=
        '<path d="M' +
        a +
        ' ' +
        b +
        ' Q360 ' +
        (b + 10) +
        ' ' +
        c +
        ' ' +
        d +
        '" stroke="#957256" stroke-width="4" fill="none"/>';
    } else {
      ink += poly(
        [
          corner(-w, 0, front),
          corner(w, 0, front),
          corner(w, 1.65, front),
          corner(-w, 1.65, front),
        ],
        name === 'Bakery' ? '#f7d2a4' : '#e6ddb3',
      );
      ink += poly(
        [
          corner(-w - 0.18, 1.65, front + 0.12),
          corner(w + 0.18, 1.65, front + 0.12),
          corner(0, 2.8, back + 0.5),
        ],
        name === 'Bakery' ? '#d46e61' : '#6c8f83',
      );
      const [a, b] = xy(x, 0, z + front);
      ink +=
        '<path d="M' +
        (a - 11) +
        ' ' +
        b +
        'v-16a11 11 0 0 1 22 0v16" fill="' +
        (name === 'Bakery' ? '#8a5b4a' : '#68796c') +
        '"/>';
    }
    if (name === 'Gazebo') {
      const [px, py] = xy(x, 0, z + front);
      ink +=
        '<g transform="translate(' +
        px +
        ',' +
        py +
        ')"><path d="M-53 -42v42m106-42v42" stroke="#9b7552" stroke-width="5"/><path d="M-49 -5h98v-13q-16 6-33 0t-32 0-33 0z" fill="#e0a18e" stroke="#a17663"/><path d="M-42 -10h83m-69-7v12m17-12v13m17-12v12m17-11v10" stroke="#f8d0b1" stroke-width="2"/></g>';
    } else if (name === 'Bakery') {
      const [px, py] = xy(x, 0, z + front);
      ink +=
        '<g transform="translate(' +
        px +
        ',' +
        py +
        ')"><path d="M-49 -29h33l-2 12h-32zM17 -29h33l1 12H18z" fill="#e7b176" stroke="#ac7a5d"/><path d="M-47 -31h30m35 0h30" stroke="#a46457" stroke-width="5"/></g>';
    }
    const [lx, ly] = xy(x, 0, z + front + 0.4);
    return ink + '<text class="place-label" x="' + lx + '" y="' + ly + '">' + name + '</text>';
  }
  const colors = [
    '#dc986c',
    '#3f4750',
    '#dbb47a',
    '#aaa6c3',
    '#d98f83',
    '#99aa86',
    '#e7c49c',
    '#a9bac1',
  ];
  const homes = [
    [-8, 2.2],
    [-5.7, 3.9],
    [-3.5, 2.1],
    [-1, 3.8],
    [1.2, 2.1],
    [3.4, 3.9],
    [5.7, 2.2],
    [8, 3.8],
  ];
  function positions(index, at, world) {
    const points = homes.map((x) => x.slice());
    if (at === 'morning' && index < 5) {
      const m = PicnicEngine.meetings[index],
        actors = [m.speaker, ...m.listeners],
        anchor = buildings[m.at];
      actors.forEach((name, i) => {
        points[PicnicEngine.cats.indexOf(name)] = [
          anchor[0] + (i - (actors.length - 1) / 2) * 1.72,
          anchor[1] + 3.08,
        ];
      });
    }
    if (at === 'gates')
      world.arrived.forEach((name, i) => {
        points[PicnicEngine.cats.indexOf(name)] = [6 + (i - 1) * 1.8, 0.0];
      });
    return points;
  }
  function build() {
    const meadow = pad(0, 0, 9.6, 5.8, '#aabd91'),
      river = poly(
        [
          [-1.2, 0.01, -5.8],
          [0.2, 0.01, -5.8],
          [-0.4, 0.01, 5.8],
          [-1.9, 0.01, 5.8],
        ],
        '#88b7b4',
      );
    let flowers = '';
    for (let i = 0; i < 48; i++) {
      const [x, y] = xy(((i * 47) % 183) / 10 - 9.2, 0.025, ((i * 29) % 107) / 10 - 5.1);
      flowers +=
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        (1.4 + (i % 2)) +
        '" fill="' +
        ['#f5d295', '#ead0ac', '#709b76'][i % 3] +
        '"/>';
    }
    const scenery =
      meadow +
      river +
      flowers +
      pad(0, -0.56, 9.5, 0.5, '#dcc69b') +
      Object.entries(buildings)
        .map(([n, p]) => landmark(n, ...p))
        .join('');
    const cats = PicnicEngine.cats
      .map(
        (n, i) =>
          '<g class="map-cat" data-cat="' +
          n +
          '" role="button" tabindex="0" aria-label="Read ' +
          n +
          '’s memory"><ellipse cy="8" rx="13" ry="4" fill="#587366" opacity=".4"/><path d="M-11 3q-5-3-5-10l2-9 8 5q5-2 10 0l8-5 1 10q3 13-12 14-8 0-12-5z" fill="' +
          colors[i] +
          '" stroke="#594f51" stroke-width="1.6"/><path d="M-8-5h2m9 0h2m-8 4 2 2 2-2" stroke="' +
          (i === 1 ? '#fff1c8' : '#483c45') +
          '" fill="none" stroke-width="1.9" stroke-linecap="round"/><rect class="cat-tag" x="-23" y="11" width="46" height="15" rx="6"/><text y="22">' +
          n +
          '</text></g>',
      )
      .join('');
    return (
      '<svg class="town-square" viewBox="0 0 720 352" role="group" aria-label="Interactive picnic square with eight cats"><defs><linearGradient id="p-sky" x2="0" y2="1"><stop stop-color="#566786"/><stop offset="1" stop-color="#eac5a0"/></linearGradient></defs><rect width="720" height="352" rx="12" fill="url(#p-sky)"/><path d="M0 80Q140 28 240 68T480 60T720 50v160H0" fill="#7a968d"/>' +
      scenery +
      '<path d="M0 6 Q170 45 350 15 T720 7" fill="none" stroke="#675752" stroke-width="2.5"/>' +
      [
        [40, 14],
        [120, 22],
        [198, 24],
        [270, 23],
        [350, 16],
        [430, 7],
        [510, 2],
        [600, 2],
        [675, 5],
      ]
        .map(
          ([x, y], i) =>
            '<g transform="translate(' +
            x +
            ',' +
            y +
            ')"><path d="M0 0v4" stroke="#705048"/><ellipse cy="9" rx="5" ry="7" fill="' +
            (i % 2 ? '#ffdb94' : '#edb18c') +
            '" stroke="#bb825f"/></g>',
        )
        .join('') +
      cats +
      '</svg>'
    );
  }
  function update(svg, index, at, world, selected) {
    const pts = positions(index, at, world);
    svg.querySelectorAll('[data-cat]').forEach((el, i) => {
      const name = el.dataset.cat,
        [x, y] = xy(pts[i][0], 0.1, pts[i][1]);
      el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      el.classList.toggle('knows', world.heard.includes(name));
      el.setAttribute('aria-pressed', String(name === selected));
    });
  }
  function ribbonGraph(w, selected) {
    const locations = {
      Michi: [35, 78],
      Koko: [125, 38],
      Nori: [125, 117],
      Sora: [215, 38],
      Pippa: [215, 117],
      Taro: [308, 38],
      Chai: [308, 117],
      Yuzu: [35, 162],
    };
    const ancestry = PicnicEngine.chain(w, selected);
    const edges = w.ribbons
      .map((e) => {
        const [ax, ay] = locations[e.from],
          [bx, by] = locations[e.to],
          dx = bx - ax,
          dy = by - ay;
        const scale = Math.max(Math.abs(dx) / 27, Math.abs(dy) / 13);
        const active = ancestry.includes(e);
        const x1 = ax + dx / scale,
          y1 = ay + dy / scale,
          x2 = bx - dx / scale,
          y2 = by - dy / scale;
        return `<g class="r-edge ${active ? 'active' : ''} ${e.first ? '' : 'repeat'}" data-dialogue="${e.id}"><path d="M${x1} ${y1} L${x2} ${y2}" marker-end="url(#r-tip)"/><text x="${(x1 + x2) / 2 + (dx === 0 ? 10 : 0)}" y="${(y1 + y2) / 2 - 3}">${e.id}</text></g>`;
      })
      .join('');
    const nodes = PicnicEngine.cats
      .map((name) => {
        const [x, y] = locations[name];
        return `<g transform="translate(${x},${y})" class="r-node ${w.heard.includes(name) ? 'heard' : ''} ${name === selected ? 'picked' : ''}"><rect x="-23" y="-11" width="46" height="22" rx="6"/><text y="4">${name}</text></g>`;
      })
      .join('');
    return `<h3>Invitation ribbons</h3><svg viewBox="0 0 348 180" role="img" aria-label="Invitation graph with ${w.ribbons.length} transmissions. Selected resident ${selected}."><defs><marker id="r-tip" markerWidth="4" markerHeight="4" refX="3.5" refY="2" orient="auto"><path d="M0 0L4 2 0 4" fill="#dfa783"/></marker></defs>${edges}${nodes}</svg><p>Each arrow is an invitation. Dashed ribbons mark a repeat. Select a resident on the square to light their first path.</p>`;
  }
  return { build, update, ribbonGraph };
})();
