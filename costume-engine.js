const CostumeEngine = (() => {
  const sizeAt =
    typeof TownCapeFit === 'function'
      ? TownCapeFit
      : require('./examples/cape-fit/scripts/check-fit.cjs');
  const catalog = {
    hue: {
      name: 'parade-palette',
      desc: 'Choose a seasonal trim for parade cloaks.',
      body: 'Read the palette for the season on the order, then sew the approved trim.',
      drawers: {
        spring: {
          path: 'references/spring.md',
          verb: 'read',
          cost: 110,
          text: 'Spring trim pairs mint fabric with lilac piping.',
        },
        autumn: {
          path: 'references/autumn.md',
          verb: 'read',
          cost: 110,
          text: 'Autumn trim pairs plum fabric with amber piping.',
        },
      },
    },
    fit: {
      name: 'cape-fit',
      desc: 'Size a cape from a length in centimetres.',
      body: 'Run scripts/check-fit.cjs with the whole-centimetre measurement. Read the returned size and range.',
      drawers: {
        tape: { path: 'scripts/check-fit.cjs', verb: 'run', cost: 24 },
        guide: {
          path: 'references/measure.md',
          verb: 'read',
          cost: 100,
          text: 'Measure from the neck seam to the hem. Use a whole number of centimetres.',
        },
      },
    },
    crest: {
      name: 'conductor-crest',
      desc: 'Apply a reusable stencil to a conductor’s pocket.',
      body: 'Copy the conductor stencil onto the garment, then match its punched silhouette.',
      drawers: {
        badge: {
          path: 'assets/conductor-stencil.txt',
          verb: 'copy',
          cost: 12,
          text: 'The stencil leaves a five-point star on the pocket.',
        },
        guide: {
          path: 'references/patch-history.md',
          verb: 'read',
          cost: 105,
          text: 'The first town conductor stitched a different patch for each season.',
        },
      },
    },
  };
  const jobs = [
    {
      guest: 'Michi',
      request: 'A spring cloak for the Moonberry Parade. Please use this season’s trim.',
      skill: 'hue',
      resource: 'spring',
      answer: 'Mint and lilac',
      choices: ['Plum and amber', 'Mint and lilac', 'Teal and silver'],
    },
    {
      guest: 'Koko',
      request: 'My cape measures 42 centimetres from neck seam to hem. Which standard size fits?',
      skill: 'fit',
      resource: 'tape',
      measure: 42,
      answer: 'M · 40–46 cm',
      choices: ['S · 30–39 cm', 'M · 40–46 cm', 'L · 47–55 cm'],
    },
    {
      guest: 'Michi',
      request:
        'A new conductor’s pocket! Use the workshop stencil and match the badge to its shape.',
      skill: 'crest',
      resource: 'badge',
      answer: 'Star',
      choices: ['Bell', 'Leaf', 'Star'],
    },
  ];
  const limit = 500;
  const blankFitting = () => ({
    selected: '',
    opened: [],
    material: [],
    pick: '',
    complete: false,
  });
  function tokens(s) {
    return (
      120 +
      220 * s.opened.length +
      s.material.reduce((n, key) => {
        const [skill, id, op] = key.split('/');
        return n + (op === 'source' ? 270 : catalog[skill].drawers[id].cost);
      }, 0)
    );
  }
  function use(s, job, action, value) {
    if (s.complete) return 'This fitting is stitched. Pick another order or replay this one.';
    if (action === 'select') {
      if (catalog[value]) s.selected = value;
      return 'The tag is on the workbench. Open its booklet to see the procedure.';
    }
    const skill = catalog[s.selected];
    if (!skill) return 'Pick a catalog tag first.';
    if (action === 'open') {
      if (s.opened.includes(s.selected)) return 'This booklet is already in context.';
      if (tokens(s) + 220 > limit)
        return 'The booklet would overfill the context spool. Restart this fitting and use the tag descriptions to choose.';
      s.opened.push(s.selected);
      return 'Loaded ' + skill.name + '/SKILL.md.';
    }
    if (!s.opened.includes(s.selected)) return 'Open SKILL.md before using its drawers.';
    if (action === 'use') {
      const [id, op] = value.split('/'),
        item = skill.drawers[id];
      if (!item) return 'That drawer is outside this booklet.';
      if (op !== item.verb && !(item.verb === 'run' && op === 'source'))
        return 'This drawer calls for a different operation.';
      const key = [s.selected, id, op].join('/');
      if (s.material.includes(key)) return 'The result is already on the workbench.';
      if (tokens(s) + (op === 'source' ? 270 : item.cost) > limit)
        return 'That material would overfill the context spool. The script can run locally and return just its result.';
      s.material.push(key);
      if (item.verb === 'run') {
        const result = sizeAt(job.measure);
        return op === 'source'
          ? 'Read the helper source.'
          : result
            ? 'Helper returned ' + result.size + ' · ' + result.min + '–' + result.max + ' cm.'
            : 'Helper received no valid measurement for this order.';
      }
      return item.text;
    }
    if (action === 'pick') {
      s.pick = value;
      return 'The fitting now shows ' + value + '.';
    }
    if (action === 'sew') {
      const evidence = [
        job.skill,
        job.resource,
        catalog[job.skill].drawers[job.resource].verb,
      ].join('/');
      if (s.selected !== job.skill || !s.material.includes(evidence))
        return 'The order needs evidence from the matching skill drawer.';
      if (s.pick !== job.answer)
        return 'This seam does not match the result on the workbench. Compare the trim, size or shape.';
      s.complete = true;
      return 'Fitting complete for ' + job.guest + ' · ' + job.answer + '.';
    }
    return '';
  }
  const pieces = {
    method: 'Fitting procedure',
    notes: 'How to measure',
    card: 'Blank order card',
    helper: 'Working size checker',
  };
  const paths = {
    method: 'SKILL.md',
    notes: 'references/measure.md',
    card: 'assets/order-card.md',
    helper: 'scripts/check-fit.cjs',
  };
  const tags = {
    vague: 'Help with workshop tasks.',
    fit: 'Size a cape from its length in centimetres and fill a fitting card.',
    broad: 'Size a cape, book a train, or choose a parade palette.',
  };
  const routeWords = ['cape', 'train', 'palette'];
  function pattern(s) {
    const desc = s.description || '';
    const routed = routeWords.map((word) =>
      desc
        .toLowerCase()
        .split(/[^a-z]+/)
        .includes(word),
    );
    const nameOK = s.name === 'cape-fit';
    const routedOK =
      Boolean(desc.trim()) && desc.length <= 1024 && routed[0] && !routed[1] && !routed[2];
    const misplaced = Object.keys(paths).filter((k) => paths[k] !== s.places[k]);
    return { nameOK, routed, routedOK, misplaced, pass: nameOK && routedOK && !misplaced.length };
  }
  const hosts = {
    claude: {
      name: 'Claude Code',
      paths: ['.claude/skills'],
      invoke: '/cape-fit',
      control: 'disable-model-invocation: true',
      location: 'SKILL.md frontmatter',
    },
    codex: {
      name: 'OpenAI Codex',
      paths: ['.agents/skills'],
      invoke: '$cape-fit',
      control: 'allow_implicit_invocation: false',
      location: 'agents/openai.yaml · policy',
    },
    pi: {
      name: 'Pi',
      paths: ['.pi/skills', '.agents/skills'],
      invoke: '/skill:cape-fit',
      control: 'disable-model-invocation: true',
      location: 'SKILL.md frontmatter',
    },
  };
  function visit(host, setup, request) {
    const card = hosts[host],
      found = card.paths.includes(setup.path),
      explicit = request === 'explicit';
    const manual = setup.control === card.control;
    const active = found && (explicit ? setup.invoke === card.invoke : !manual);
    const receipt = { found, active, explicit, manual, read: [], effect: 'order unchanged' };
    if (!active) return receipt;
    receipt.read = ['cape-fit/SKILL.md'];
    receipt.preview = sizeAt(42);
    return receipt;
  }
  function tourCheck(pair) {
    return Boolean(
      pair.auto?.found &&
      !pair.auto.active &&
      pair.auto.manual &&
      pair.explicit?.active &&
      pair.explicit.manual &&
      pair.explicit.effect === 'order unchanged',
    );
  }
  return {
    catalog,
    jobs,
    limit,
    blankFitting,
    tokens,
    use,
    pieces,
    paths,
    tags,
    pattern,
    hosts,
    visit,
    tourCheck,
    sizeAt,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = CostumeEngine;
