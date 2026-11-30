/* Room rules are deterministic so a curious player can repeat an experiment. */
window.Playhouse = (() => {
  const rooms = {
    bakery: {
      title: 'Bell Bakery', icon: '🥐', color: 'coral', level: 'Beginner',
      topic: 'The agent loop', subtitle: 'Ring the ticket bell, bake a bun, and get it to the right guest.',
      stamp: 'Golden croissant', guide: 'Koko', link: 'index.html#play/q01', next: 'Play the ferry observation quest',
      hint: 'Yesterday’s card says plum. Let’s ring the little ticket bell for today’s order!',
      doors: [[24,59],[50,59],[85,59]],
      spots: [['ticket','🔔','Ticket bell','Bell',17,58],['oven','♨','Brick oven','Oven',49,51],['guest','🛎','Serve guest','Serve',82,60]],
      stages: ['Observe','Bake','Verify'],
      rounds: [{guest:'Pippa',bun:'Honey',icon:'🍯'},{guest:'Fig',bun:'Berry',icon:'🍓'},{guest:'Nori',bun:'Plum',icon:'🟣'}],
      model: {example:'Pippa ordered honey today. Michi rings the bell, reads “Honey”, bakes a honey bun and waits for Pippa to accept it.', stages:[
        {label:'Read ticket',detail:'A tool call returns today’s ticket. Yesterday’s chalkboard is stale.'},
        {label:'Choose & bake',detail:'The cat uses the observed filling to choose a recipe and checks the oven color.'},
        {label:'Guest receipt',detail:'Only a matching bun and a guest receipt close the order. A rejected delivery sends the baker back to the ticket.'}],returnTo:0},
      source:['ReAct · Yao and colleagues','https://arxiv.org/abs/2210.03629']
    },
    tea: {
      title: 'Teacup Library', icon: '🍵', color: 'green', level: 'Intermediate',
      topic: 'Context and token budgets', subtitle: 'Pack a tiny tea tray with just enough evidence to answer a guest.',
      stamp: 'Mint teacup',guide:'Michi',link:'index.html#play/q03',next:'Play the context-packing quest',
      hint:'Our guest has a question. Read their little note before picking leaves from the shelf.',
      spots:[['guestnote','📜','Guest note','Note',18,56],['shelf','🍃','Leaf shelf','Shelf',50,51],['serve','🍵','Tea table','Serve',82,60]],
      stages:['Read request','Pack evidence','Leave space'],
      rounds:[
        {guest:'Pip',ask:'Which tea is caffeine-free, and what does today’s menu say?',cards:[['Pip’s question',1],['Current menu · mint is caffeine-free',2],['Old menu · oolong',2],['Teapot poem',1]],need:[0,1],capacity:4,answer:'Mint is caffeine-free, according to today’s menu.'},
        {guest:'Fern',ask:'Which tea can I buy for two shells today?',cards:[['Tea reviews',2],['Fern’s two-shell limit',1],['Today’s prices · rose costs 2',2],['Old prices · rose costs 4',2]],need:[1,2],capacity:4,answer:'Rose tea costs two shells on today’s price list.'},
        {guest:'Taro',ask:'Which tea meets my mint allergy AND my three-shell limit?',cards:[['Allergy · avoid mint',1],['Old tasting notes',2],['Budget · 3 shells',1],['Menu · mint-free barley 3, mint 2',2]],need:[0,2,3],capacity:5,answer:'The current menu lists barley at three shells and it contains no mint.'}
      ],
      model:{example:'Pip asks for a caffeine-free tea. In this four-space game window, the request takes one space, today’s menu takes two, and the reply needs one.',stages:[
        {label:'Keep the request',detail:'Pip’s question tells the agent which evidence matters.'},
        {label:'Add current menu',detail:'Today’s menu identifies mint as caffeine-free. An older menu could lead to the wrong answer.'},
        {label:'Reserve reply',detail:'One of four game spaces stays free for the answer. In an API the actual input and output limits depend on the model.'}]},
      source:['Anthropic · Effective context engineering','https://www.anthropic.com/research/effective-context-engineering-for-ai-agents']
    },
    post: {
      title:'Star Post',icon:'💌',color:'violet',level:'Advanced to expert',
      topic:'Agent crews and dependencies',subtitle:'Dispatch the cats, watch their routes, and stamp one verified delivery.',
      stamp:'Starlight envelope',guide:'Koko',link:'harbor.html#sail/three-piers',next:'Run the three-pier swarm',
      hint:'Two letters, two chutes, one closing bell. Dispatch the routes, then move the clock.',
      spots:[['west','☾','Moon chute','Moon',18,53],['desk','★','Stamp desk','Desk',49,62],['east','☀','Sun chute','Sun',82,53]],
      stages:['Dispatch','Scout routes','Join receipts'],
      rounds:[
        {title:'Twin deliveries',times:[3,2],deadline:3,dependent:false},
        {title:'Long moon route',times:[4,3],deadline:4,dependent:false},
        {title:'The address is missing',times:[2,2],deadline:4,dependent:true}
      ],
      model:{example:'Moon mail takes three beats. Sun mail takes two. Sending both at beat zero brings both receipts home by beat three. Sending them one after another takes five beats.',parallel:[1,2],stages:[
        {label:'Assign routes',detail:'The coordinator gives each worker a route, a return address and a receipt to bring back.'},
        {label:'Moon · 3 beats',detail:'The Moon worker travels independently in this example.'},
        {label:'Sun · 2 beats',detail:'The Sun worker returns first. Its receipt waits at the desk.'},
        {label:'Join receipts',detail:'The desk waits for both distinct receipts and stamps the batch once. A route that uses another worker’s address must wait for it.'}]},
      source:['Anthropic · How we built our multi-agent research system','https://www.anthropic.com/research/multi-agent-research-system']
    }
  };
  return {rooms,order:['bakery','tea','post']};
})();
