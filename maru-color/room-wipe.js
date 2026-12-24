'use strict';
window.openMaruWipe = async (items, patternFor) => {
  const dialog=document.getElementById('roomWipe');
  const stage=dialog.querySelector('.wipe-stage'), slider=dialog.querySelector('input');
  const walls=dialog.querySelector('[data-wall]'), sofas=dialog.querySelector('[data-sofa]');
  const status=dialog.querySelector('[role=status]');
  const token=Symbol();dialog.renderToken=token;
  const active=()=>dialog.open&&dialog.renderToken===token;
  function split(){
    stage.style.setProperty('--split',slider.value+'%');
    slider.setAttribute('aria-valuetext','왼쪽 제품 '+slider.value+'%');
  }
  slider.oninput=split;slider.value=50;split();
  const move=e=>{
    const bounds=stage.getBoundingClientRect();
    slider.value=Math.round(100*Math.min(1,Math.max(0,(e.clientX-bounds.left)/bounds.width)));split();
  };
  slider.onpointerdown=e=>{e.preventDefault();slider.focus({preventScroll:true});slider.setPointerCapture(e.pointerId);move(e);};
  slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))move(e);};
  slider.onpointerup=e=>{if(slider.hasPointerCapture(e.pointerId)){move(e);slider.releasePointerCapture(e.pointerId);}};
  walls.value='cream';sofas.value='original';
  dialog.querySelector('.wipe-products').replaceChildren(...items.map(p=>{
    const box=document.createElement('div'),name=document.createElement('strong'),spec=document.createElement('small');
    name.textContent=p.name;spec.textContent=p.size.join(' × ')+' mm';
    box.append(name,spec);return box;
  }));
  const images=[...stage.querySelectorAll('canvas')];
  images.forEach(c=>{c.width=1040;c.height=828;});
  status.textContent='공간을 불러오는 중…';dialog.showModal();
  const load=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});
  try {
    const [scene,film,...patterns]=await Promise.all([load('catalog/storyfloor/11-room.webp'),load('room-films/ivory.webp'),...items.map(p=>load(patternFor(p)))]);
    if(!active())return;
    items.forEach((p,i)=>window.MaruFloorScale(images[i],patterns[i],p.size,scene,/스토리플로어/.test(p.series),1));
    const ctx=images[2].getContext('2d');
    ctx.scale(2,2);
    const wallOutline=[[0,0],[483,0],[483,17],[492,17],[492,163],[477,162],[476,139],[471,129],[452,123],[426,118],[425,104],[420,96],[408,92],[344,91],[330,95],[323,101],[314,95],[301,92],[271,91],[257,95],[251,100],[246,95],[216,93],[198,96],[194,100],[188,96],[177,95],[144,93],[125,91],[105,93],[94,98],[85,110],[83,113],[76,115],[71,122],[71,162],[0,148]];
    const sofaOutline=[[72,164],[71,125],[75,117],[85,113],[89,105],[96,98],[109,93],[129,92],[144,95],[176,95],[191,97],[194,102],[199,97],[214,94],[242,94],[250,98],[258,94],[277,92],[303,93],[318,96],[324,101],[332,95],[351,92],[400,92],[415,94],[422,99],[426,108],[426,118],[452,123],[471,130],[477,141],[479,161],[475,170],[464,174],[352,174],[337,171],[332,165],[330,158],[319,155],[289,153],[278,150],[264,149],[248,154],[213,155],[195,158],[192,163],[185,167],[82,168]];
    const wallColors={white:[236,233,226],cream:[232,221,201],beige:[199,178,151],gray:[201,202,199]};
    const sofaColors={cream:[228,214,192],brown:[141,104,78],charcoal:[90,92,91]};
    function tint(points,rgb){
      ctx.save();ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
      ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.globalCompositeOperation='color';ctx.globalAlpha=.85;ctx.fillRect(0,0,520,414);
      const brightness=(rgb[0]*.213+rgb[1]*.715+rgb[2]*.072)/205;
      ctx.globalCompositeOperation=brightness<1?'multiply':'screen';
      ctx.fillStyle=brightness<1?'#000':'#fff';ctx.globalAlpha=brightness<1?1-brightness:Math.min(.45,(brightness-1)*2);
      ctx.fillRect(0,0,520,414);ctx.restore();
    }
    function paint(){
      ctx.clearRect(0,0,520,414);ctx.drawImage(film,0,0,520,414);
      tint(wallOutline,wallColors[walls.value]);
      if(sofaColors[sofas.value])tint(sofaOutline,sofaColors[sofas.value]);
      // Keep the metal wall light in its original finish.
      ctx.save();ctx.beginPath();ctx.moveTo(393,0);ctx.lineTo(401,0);ctx.lineTo(400,82);ctx.lineTo(394,82);ctx.lineTo(394,72);ctx.lineTo(379,64);ctx.lineTo(382,59);ctx.lineTo(394,66);ctx.closePath();ctx.clip();ctx.drawImage(film,0,0,520,414);ctx.restore();
    }
    walls.onchange=sofas.onchange=paint;paint();status.textContent='';
  }catch{if(active())status.textContent='패턴 사진을 불러오지 못했습니다. 화면을 닫고 다시 열어 주세요.';}
};
