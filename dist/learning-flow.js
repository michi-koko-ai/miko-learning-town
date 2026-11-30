/* Shared, keyboard-operable worked examples for town quests and the Harbor. */
(() => {
  const clean = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let serial = 0;
  function splitLabel(label) {
    const words = label.split(' '), lines = [''];
    for (const word of words) {
      const last = lines.length - 1;
      if (lines[last] && (lines[last] + ' ' + word).length > 15) lines.push(word);
      else lines[last] += (lines[last] ? ' ' : '') + word;
    }
    return lines;
  }
  class TownFlow extends HTMLElement {
    connectedCallback() {
      if (!this.model) {
        try { this.model = JSON.parse(decodeURIComponent(this.dataset.model)); } catch { return; }
      }
      this.selection = 0;
      this.uid = 'flow-' + (++serial);
      this.setAttribute('class','worked-flow');
      this.innerHTML = '<div class="flow-caption"><b>Worked example</b><p>'+clean(this.model.example)+'</p></div><div class="flow-canvas"></div><p class="flow-detail" aria-live="polite"></p>';
      this.observer = new ResizeObserver(() => {
        const width = this.clientWidth;
        if (width && this.narrow !== (width < 485)) { this.narrow = width < 485; this.paint(); }
      });
      this.observer.observe(this);
      this.narrow = this.clientWidth < 485;
      this.paint();
    }
    disconnectedCallback() { this.observer?.disconnect(); }
    paint() {
      const nodes=this.model.stages;
      if(!nodes?.length) return;
      const branches=this.model.parallel||[];
      const parallel=branches.length>=2 && branches.length<=3 && branches.every((v,i)=>v===i+1) && nodes.length>branches.length+1;
      const levels=[];
      for(let i=0;i<nodes.length;i++) {
        if(parallel&&i===1){levels.push(branches);i+=branches.length-1;} else levels.push([i]);
      }
      const compact=this.narrow, snake=compact&&!parallel, nodeW=compact?(branches.length===3?102:130):119, nodeH=48;
      const dx=compact?0:150, dy=compact?68:0;
      const width=compact?(parallel?(branches.length===3?348:334):328):(levels.length-1)*dx+nodeW+28;
      const hasReturn=Number.isInteger(this.model.returnTo);
      const height=compact?(snake?Math.ceil(nodes.length/2)*71+7:(levels.length-1)*dy+nodeH+24):(parallel?(branches.length===3?204:142):82)+(hasReturn?20:0);
      const points={};
      levels.forEach((row,r)=>row.forEach((n,side)=>{
        const x=compact?(row.length===1?width/2:(side+.5)*width/row.length):14+nodeW/2+r*dx;
        const y=compact?12+nodeH/2+r*dy:(row.length===1?(parallel?(branches.length===3?101:69):35):36+side*65);
        points[n]=snake?{x:((r%4===0||r%4===3)?79:width-79),y:34+Math.floor(r/2)*71}:{x,y};
      }));
      const marker=this.uid+'-tip';
      let edges='';
      function line(d, dashed=false) {return '<path class="flow-edge'+(dashed?' loop':'')+'" d="'+d+'" marker-end="url(#'+marker+')"/>';}
      for(let i=1;i<levels.length;i++) for(const a of levels[i-1]) for(const b of levels[i]) {
        const p=points[a],q=points[b];
        if(snake && p.y===q.y){
          const direction=Math.sign(q.x-p.x);
          edges+=line('M '+(p.x+direction*nodeW/2)+' '+p.y+' H '+(q.x-direction*(nodeW/2+3)));
        }else if(compact){
          const sy=p.y+nodeH/2,ey=q.y-nodeH/2-3,mid=(sy+ey)/2;
          edges+=line('M '+p.x+' '+sy+' V '+mid+' H '+q.x+' V '+ey);
        } else {
          const sx=p.x+nodeW/2,ex=q.x-nodeW/2-3,mid=(sx+ex)/2;
          edges+=line('M '+sx+' '+p.y+' H '+mid+' V '+q.y+' H '+ex);
        }
      }
      if(hasReturn && points[this.model.returnTo]){
        const a=points[this.model.returnFrom??nodes.length-1],b=points[this.model.returnTo];
        if(compact)edges+=line('M '+(a.x+nodeW/2)+' '+a.y+' H '+(width-6)+' V '+b.y+' H '+(b.x+nodeW/2+3),true);
        else edges+=line('M '+a.x+' '+(a.y+nodeH/2)+' V '+(height-5)+' H '+b.x+' V '+(b.y+nodeH/2+3),true);
      }
      const rects=nodes.map((node,i)=>{
        const {x,y}=points[i],label=splitLabel(node.label);
        return '<g role="button" tabindex="0" aria-label="Step '+(i+1)+'. '+clean(node.label)+'" data-step="'+i+'"><rect x="'+(x-nodeW/2)+'" y="'+(y-nodeH/2)+'" width="'+nodeW+'" height="'+nodeH+'" rx="8"/><text class="step-num" x="'+(x-nodeW/2+9)+'" y="'+(y-nodeH/2+12)+'">'+(i+1)+'</text><text x="'+x+'" y="'+(y-(label.length-1)*6+4)+'">'+label.map((l,k)=>'<tspan x="'+x+'" dy="'+(k?13:0)+'">'+clean(l)+'</tspan>').join('')+'</text><title>Step '+(i+1)+': '+clean(node.label)+'</title></g>';
      }).join('');
      const scene='<svg style="max-width:'+(width+30)+'px;max-height:none;height:auto;margin:auto" role="group" aria-label="Interactive flow diagram. Select a step to hear what happens." viewBox="0 0 '+width+' '+height+'"><defs><marker id="'+marker+'" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="#435867"/></marker></defs>'+edges+rects+'</svg>';
      this.querySelector('.flow-canvas').innerHTML=scene;
      this.querySelectorAll('[data-step]').forEach(g=>{
        g.onclick=()=>this.select(Number(g.dataset.step));
        g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.select(Number(g.dataset.step));}};
      });
      this.select(this.selection);
    }
    select(index) {
      const node=this.model.stages[index];
      if(!node)return;
      this.selection=index;
      this.querySelectorAll('[data-step]').forEach((g,i)=>g.setAttribute('aria-pressed',String(i===index)));
      this.querySelector('.flow-detail').textContent='Step '+(index+1)+' · '+node.detail;
    }
  }
  customElements.define('town-flow',TownFlow);
  window.MikoFlow = {
    html(model) {return model?'<town-flow data-model="'+encodeURIComponent(JSON.stringify(model))+'"></town-flow>':'';},
    clean
  };
})();
