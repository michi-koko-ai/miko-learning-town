/* Run with node furoshiki.js. All costs are supplied teaching units. */
(function () {
  'use strict';
  const capacity = 28, requestCost = 6, replyReserve = 12, slipCost = 8;
  const shelf = [
    {id:'mon', day:'Monday', filling:'Plum'},
    {id:'tue', day:'Tuesday', filling:'Corn'}
  ];
  const orders = {
    today:{day:'Tuesday', guest:'Suzu'},
    yesterday:{day:'Monday', guest:'Fig'},
    missing:{day:'Wednesday', guest:'Nori'}
  };
  function wrap(order, ids) {
    const slips = [...new Set(ids)].map(id => {
      const note = shelf.find(s => s.id === id);
      if (!note) throw new Error('Unknown menu slip');
      return {...note};
    });
    const used = requestCost + slips.length * slipCost + replyReserve;
    if (used > capacity) return {used, packet:null};
    return {used, packet:{day:order.day, question:'Which filling was in the festival bento on '+order.day+'?',
      slips, replyReserve}};
  }
  // The reader receives only the sealed packet. It cannot look on the stall shelf.
  function read(packet) {
    const slip = packet.slips.find(s => s.day === packet.day);
    return slip ? {answer:slip.filling, evidence:slip.id} : {answer:'ask', evidence:null};
  }
  function judge(order, packet, proposal) {
    if (packet.day !== order.day) return {ok:false, tag:'wrong-order', text:'This packet answers a different day. Wrap a message for '+order.guest+'’s order.'};
    const supported = read(packet);
    if (proposal !== supported.answer) return {ok:false, tag:'unsupported', text:
      supported.evidence ? 'Open the included slip again. The filling beside '+order.day+' supports a different reply.' :
      'Koko’s packet has no menu for '+order.day+'. A filling would be a guess.'};
    const available = shelf.find(s => s.day === order.day);
    if (available && !supported.evidence) return {ok:false, tag:'repack',
      text:'Asking is honest with this packet. Michi still has a '+order.day+' menu on the shelf. Repack and try the delivery again.'};
    return {ok:true, tag:supported.evidence?'served':'ask-cook', text:supported.evidence ?
      order.guest+' stamps the order. The '+order.day+' slip supports '+supported.answer.toLowerCase()+'.' :
      order.guest+' accepts a question for the cook. Neither shelf slip establishes the '+order.day+' filling.'};
  }
  const api = {capacity,requestCost,replyReserve,slipCost,shelf,orders,wrap,read,judge};
  if (typeof window !== 'undefined') window.BentoSatchel = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    if (require.main === module) {
      for (const order of Object.values(orders)) {
        for (const ids of [[],['mon'],['tue'],['mon','tue']]) {
          const {used,packet} = wrap(order,ids);
          const verdict = packet ? judge(order,packet,read(packet).answer) : {tag:'too-full'};
          console.log(order.day, ids.join('+') || 'empty', used+'/'+capacity, verdict.tag);
        }
      }
    }
  }
})();
