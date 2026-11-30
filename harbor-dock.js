/* A sprite-board rendering the same ticks and actors as the decision trace. */
(() => {
  const canvas=document.getElementById('courier-stage');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const palette=[
    ['#47404e','#e7dfd4','#789878'],['#f2dfc0','#bd8060','#c87372'],['#dfb57d','#ab7953','#8b83bd']
  ];
  const sprite=[
    '....1.....1.....','...121...121....','...122111221....','...111111111....',
    '..11121112111...','..11311111311...','..11222222211...','...122322221....',
    '....4444444.....','...111441111..1.','...111144111.11.','...12211121111..',
    '...1221122111...','....111.111.....'
  ];
  const starts=[32,32,32],positions=starts.slice(),ends=starts.slice();
  let frame=0,lastUpdate=0,moving=false,blocked=false,completed=false,avatars=1,active=-1;
  function cat(x,y,actor,carrying){
    const [fur,patch,scarf]=palette[actor],colors={'1':fur,'2':patch,'3':'#352b3a','4':scarf};
    sprite.forEach((row,py)=>[...row].forEach((p,px)=>{if(colors[p]){ctx.fillStyle=colors[p];ctx.fillRect(Math.round(x)+px,y+py,1,1);}}));
    if(carrying){ctx.fillStyle='#694c48';ctx.fillRect(Math.round(x)+12,y+7,7,6);ctx.fillStyle='#ffe4a5';ctx.fillRect(Math.round(x)+13,y+8,5,4);}
  }
  function draw(now){
    frame=0;ctx.clearRect(0,0,320,83);
    ctx.fillStyle='#233750';ctx.fillRect(0,0,320,83);
    for(let i=0;i<44;i++){
      const x=(i*43+11)%320,y=(i*17+4)%83;ctx.fillStyle=i%3?'#345571':'#61878e';ctx.fillRect(x,y,3+(i%3),1);
    }
    const t=reduce.matches?1:Math.min(1,(now-lastUpdate)/300);
    for(let i=0;i<avatars;i++){
      const y=avatars===1?36:7+i*24;
      ctx.fillStyle='#70505a';ctx.fillRect(6,y+11,305,8);ctx.fillStyle='#bd8e72';ctx.fillRect(6,y+10,305,3);
      ctx.fillStyle='#805d58';for(let x=8;x<308;x+=9)ctx.fillRect(x,y+10,1,7);
      ctx.fillStyle='#403e50';ctx.fillRect(296,y-4,2,14);ctx.fillStyle=completed?'#ffe088':'#b69886';ctx.fillRect(293,y-7,8,6);
      const x=starts[i]+(ends[i]-starts[i])*t;positions[i]=x;
      cat(x,y-4-(moving&&active===i&&t<1?Math.round(Math.sin(t*Math.PI)*3):0),i,ends[i]>40);
      if(blocked&&active===i){ctx.fillStyle='#ffad99';ctx.fillRect(Math.round(x)+8,y-9,2,3);ctx.fillRect(Math.round(x)+8,y-5,2,1);}
    }
    if(t<1&&!reduce.matches)frame=requestAnimationFrame(draw);
  }
  function set(points,actor,number,error,win){
    cancelAnimationFrame(frame);avatars=number;active=actor;blocked=error;completed=win;
    for(let i=0;i<3;i++){starts[i]=positions[i];ends[i]=32+Math.max(0,Math.min(1,points[i]||0))*240;}
    moving=true;lastUpdate=performance.now();draw(lastUpdate);
  }
  window.harborDock={idle(){positions.fill(32);set([0,0,0],-1,1,false,false);},set};
  window.harborDock.idle();
})();
