'use strict';
window.MaruDiamant=(()=>{
  const products=[
    ['cream','회벽 · 크림 화이트','PR002-12',102540],['white','회벽 · 화이트','PR002-01',11441],
    ['matter','마띠에르 · 순백','PR043-01',102542],['natural','내추럴회벽 · 화이트','PR031-01',100690],
    ['modern','모던회벽 · 화이트','PR028-01',13396],['beige','회벽 · 베이지','PR002-02',11445],
    ['gray','회벽 · 라이트그레이','PR002-03',11446]
  ];
  const masks=[
    ['0,0 482,0 482,18 490,18 490,160 480,157 476,133 453,121 426,117 424,101 413,93 385,91 344,91 328,98 322,99 313,94 302,92 271,91 256,95 251,99 245,95 214,93 198,96 194,99 187,95 145,92 123,91 102,94 91,101 84,112 76,116 71,123 70,161 0,148'],
    ['49,109 139,109 139,239 82,242 49,249','344,115 404,110 404,294 344,294'],
    ['0,135 234,135 234,307 0,307','0,2 231,2 231,132 0,132'],
    ['80,122 141,122 141,244 127,244 127,290 80,290','474,140 514,140 514,272 474,272'],
    ['0,53 39,71 39,316 0,342','500,71 519,53 519,329 500,318'],
    ['0,36 124,107 124,261 0,332','389,107 519,35 519,338 389,262']
  ];
  const cache=new Map();
  function swatch(key){const p=products.find(x=>x[0]===key)||products[0];return 'diamant/'+p[3]+'.webp';}
  function controls(select,value){
    select.replaceChildren(...products.map(([key,name,code])=>new Option(name+' · '+code,key)));
    select.value=value;return select;
  }
  function apply(canvas,film,scene,key){
    const task=Symbol();canvas.wallTask=task;
    if(!cache.has(key)){const image=new Image();image.src=swatch(key);cache.set(key,image);}
    const image=cache.get(key);
    Promise.all([image.decode(),film.decode()]).then(()=>{
      if(canvas.wallTask!==task||!canvas.isConnected)return;
      canvas.width=520;canvas.height=414;
      const ctx=canvas.getContext('2d');ctx.save();ctx.beginPath();
      for(const polygon of masks[scene-1]){
        polygon.split(' ').forEach((p,i)=>{const [x,y]=p.split(',').map(Number);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();
      }
      if(scene===3)ctx.rect(28,174,128,87); // TV
      if(scene===1)ctx.rect(382,0,20,82); // wall light
      ctx.clip('evenodd');
      const patch=document.createElement('canvas');patch.width=patch.height=72;
      patch.getContext('2d').drawImage(image,0,0,72,72);
      ctx.fillStyle=ctx.createPattern(patch,'repeat');ctx.fillRect(0,0,520,414);
      ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.77;ctx.drawImage(film,0,0,520,414);
      ctx.restore();canvas.dataset.applied=key;
    }).catch(()=>{if(canvas.wallTask===task)canvas.dataset.applied='unavailable';});
  }
  return {controls,apply,swatch};
})();
