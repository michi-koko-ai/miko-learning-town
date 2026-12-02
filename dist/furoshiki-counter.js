/* The public shelf builds the packet. The folded view displays only what was sent. */
window.FuroshikiCounter = {
  mount(root, orderId, grade) {
    const shop = window.BentoSatchel, order = shop.orders[orderId];
    const picks = new Set();
    const el = (tag, text, cls) => {
      const item = document.createElement(tag);
      if (text !== undefined) item.textContent = text;
      if (cls) item.className = cls;
      return item;
    };
    function button(text, id, action) {
      const b = el('button',text);
      b.type='button'; b.dataset.satchel=id; b.onclick=action; return b;
    }
    const scene = el('div',undefined,'bento-window'), sign = el('div');
    sign.append(el('strong','Furoshiki Bento Counter'),el('span',order.guest+'’s '+order.day+' order'));
    scene.append(sign);
    const track = el('ol',undefined,'bento-route');
    track.setAttribute('aria-label','How the context reaches the model');
    for (const part of ['Michi’s shelf','Wrapped input','Koko’s reply']) track.append(el('li',part));
    const bench = el('div'), note = el('p',undefined,'bento-note');
    note.setAttribute('role','status');
    root.append(scene,track,bench,note);
    function phase(i) {
      [...track.children].forEach((node,n)=>{
        if (i===n) node.setAttribute('aria-current','step'); else node.removeAttribute('aria-current');
      });
      note.textContent='';
    }
    function pack() {
      phase(0);
      const heading = el('h4','Choose the message Michi will send');
      const question = el('p',order.guest+' asks, “Which filling was in the festival bento on '+order.day+'?”');
      const pieces = el('div',undefined,'bento-slips');
      const meter = el('p',undefined,'bento-meter');
      meter.setAttribute('aria-live','polite');
      const figure = el('meter');
      figure.min=0;figure.max=shop.capacity;figure.setAttribute('aria-label','Satchel use');
      const update = () => {
        const {used} = shop.wrap(order,picks);
        figure.value=Math.min(used,shop.capacity);
        meter.classList.toggle('bento-over',used>shop.capacity);
        meter.textContent=shop.requestCost+' request + '+shop.slipCost*picks.size+' notes + '+shop.replyReserve+
          ' reply = '+used+' / '+shop.capacity+' game tokens'+(used>shop.capacity?' · over by '+(used-shop.capacity):'');
        for (const b of pieces.children) b.setAttribute('aria-pressed',String(picks.has(b.dataset.satchel)));
      };
      for (const slip of shop.shelf) {
        pieces.append(button(slip.day+' menu · '+slip.filling+' rice · '+shop.slipCost,slip.id,()=>{
          if (picks.has(slip.id)) picks.delete(slip.id); else picks.add(slip.id);
          note.textContent=''; update();
        }));
      }
      const send = button('Tie the cloth and send','send',()=>{
        const {used,packet}=shop.wrap(order,picks);
        if (!packet) {note.textContent='The knot won’t close. '+used+' exceeds '+shop.capacity+'. Return one slip to the shelf.';return;}
        unwrap(packet);
      });
      bench.replaceChildren(heading,question,pieces,figure,meter,send); update();
    }
    function unwrap(packet) {
      phase(1);
      const heading=el('h4','Open Koko’s packet');
      heading.tabIndex=-1;
      const paper=el('div',undefined,'bento-packet');
      paper.append(el('p',packet.question),el('p',packet.slips.length?
        packet.slips.map(s=>s.day+' menu · '+s.filling+' rice').join(' / '):'No menu slips inside.'),
        el('small',packet.replyReserve+' game tokens reserved for the reply.'));
      const answers=el('div',undefined,'bento-slips'), repack=button('Untie and repack','repack',()=>{
        pack(); bench.querySelector('button').focus();
      });
      for (const [key,label] of [['Plum','Serve plum rice'],['Corn','Serve corn rice'],['ask','Ask the cook']]) {
        answers.append(button(label,key,()=>{
          const result=shop.judge(order,packet,key);
          phase(2);
          if (!result.ok) {note.textContent=result.text;return;}
          for (const b of bench.querySelectorAll('button')) b.disabled=true;
          grade(true,result.text);
        }));
      }
      bench.replaceChildren(heading,paper,el('p','You supply Koko’s answer. Use only the message inside the cloth.'),answers,repack);
      heading.focus({preventScroll:true});
    }
    pack();
  }
};
