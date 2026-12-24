'use strict';
window.openMaruWipe = async (items, patternFor, wall='cream') => {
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
  window.MaruDiamant.controls(walls,wall);sofas.value='original';
  dialog.querySelector('.wipe-products').replaceChildren(...items.map(p=>{
    const box=document.createElement('div'),name=document.createElement('strong'),spec=document.createElement('small');
    name.textContent=p.name;spec.textContent=p.size.join(' × ')+' mm';
    box.append(name,spec);return box;
  }));
  stage.querySelector('.wipe-paper')?.remove();const images=[...stage.querySelectorAll('canvas')];
  images.forEach(c=>{c.width=1040;c.height=828;});
  status.textContent='공간을 불러오는 중…';dialog.showModal();
  const load=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});
  try {
    const patterns=await Promise.all(items.map(p=>load(patternFor(p))));
    if(!active())return;
    let scene,film,space='living',switchId=0;
    const board=dialog.querySelector('[data-board]');board.value='oak';
    const modeButtons=[...dialog.querySelectorAll('[data-view]')];
    function drawFloors(plan){
      items.forEach((p,i)=>window.MaruFloorScale(images[i],patterns[i],p.size,scene,/스토리플로어/.test(p.series),space==='living'?1:5,plan,p.floorFormat));
      stage.classList.toggle('in-plan',plan);dialog.querySelector('.wipe-options').hidden=plan;
      modeButtons.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.view==='plan')===plan)));
    }
    modeButtons.forEach(b=>b.onclick=()=>drawFloors(b.dataset.view==='plan'));
    const ctx=images[2].getContext('2d');
    ctx.scale(2,2);
    const wallpaper=document.createElement('canvas');wallpaper.className='wipe-paper';wallpaper.style.cssText='z-index:2;pointer-events:none';stage.querySelector('.wipe-paper')?.remove();images[2].after(wallpaper);
    const sofaOutline=[[72,164],[71,125],[75,117],[85,113],[89,105],[96,98],[109,93],[129,92],[144,95],[176,95],[191,97],[194,102],[199,97],[214,94],[242,94],[250,98],[258,94],[277,92],[303,93],[318,96],[324,101],[332,95],[351,92],[400,92],[415,94],[422,99],[426,108],[426,118],[452,123],[471,130],[477,141],[479,161],[475,170],[464,174],[352,174],[337,171],[332,165],[330,158],[319,155],[289,153],[278,150],[264,149],[248,154],[213,155],[195,158],[192,163],[185,167],[82,168]];
    const sofaColors={cream:[228,214,192],brown:[160,128,102],charcoal:[101,105,106]};
    function tint(points,rgb){
      ctx.save();ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
      ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.globalCompositeOperation='color';ctx.globalAlpha=.58;ctx.fillRect(0,0,520,414);
      const brightness=(rgb[0]*.213+rgb[1]*.715+rgb[2]*.072)/205;
      ctx.globalCompositeOperation=brightness<1?'multiply':'screen';
      ctx.fillStyle=brightness<1?'#000':'#fff';ctx.globalAlpha=brightness<1?(1-brightness)*.75:Math.min(.45,(brightness-1)*2);
      ctx.fillRect(0,0,520,414);ctx.restore();
    }
    function paint(){
      ctx.clearRect(0,0,520,414);ctx.drawImage(film,0,0,520,414);
      window.MaruDiamant.apply(wallpaper,film,space==='living'?1:5,walls.value);
      if(space==='living'){
        if(sofaColors[sofas.value])tint(sofaOutline,sofaColors[sofas.value]);
      }else if(board.value!=='oak'){
        // Tall door fronts. Keep the controls, metal hardware and surrounding wall photographic.
        const rgb=board.value==='cream'?[229,218,194]:[234,234,227];
        ctx.save();ctx.beginPath();ctx.moveTo(336,94);ctx.lineTo(498,94);ctx.lineTo(498,289);ctx.lineTo(336,289);ctx.closePath();
        ctx.rect(349,162,24,17);ctx.rect(349,187,22,10);ctx.rect(377,185,11,13);
        ctx.clip('evenodd');
        ctx.fillStyle='rgb('+rgb.join(',')+')';
        ctx.globalCompositeOperation='color';ctx.globalAlpha=.82;ctx.fillRect(0,0,520,414);
        ctx.globalCompositeOperation='screen';ctx.globalAlpha=board.value==='cream'?.49:.58;ctx.fillRect(0,0,520,414);ctx.restore();
      }
    }
    async function setSpace(next){
      const id=++switchId, living=next==='living';
      try{
        const loaded=await Promise.all([load('catalog/storyfloor/'+(living?'11':'01')+'-room.webp'),load('room-films/'+(living?'ivory':'oak')+'.webp')]);
        if(!active()||id!==switchId)return;
        [scene,film]=loaded;space=next;
        sofas.closest('label').hidden=!living;board.closest('label').hidden=living;
        for(const b of dialog.querySelectorAll('[data-space]'))b.setAttribute('aria-pressed',String(b.dataset.space===next));
        drawFloors(false);paint();stage.dataset.sceneReady=next;status.textContent='';
      }catch{if(active()&&id===switchId)status.textContent='공간 사진을 불러오지 못했습니다.';}
    }
    walls.onchange=sofas.onchange=board.onchange=paint;
    for(const b of dialog.querySelectorAll('[data-space]'))b.onclick=()=>setSpace(b.dataset.space);
    await setSpace('living');
  }catch{if(active())status.textContent='패턴 사진을 불러오지 못했습니다. 화면을 닫고 다시 열어 주세요.';}
};
