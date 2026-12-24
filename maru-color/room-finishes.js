'use strict';
window.setupRoomFinishes = (canvases, room, profile) => {
  const wall = document.querySelector('#wallFinish'), sofa = document.querySelector('#sofaFinish'), kitchen = document.querySelector('#kitchenFinish');
  MaruDiamant.controls(wall,'matter');
  wall.prepend(new Option('기본 벽지','original'));
  wall.value='original';
  const names={matter:'순백 · 입체 질감',cream:'크림 화이트',white:'회벽 화이트',natural:'내추럴 화이트',modern:'모던 화이트',clean:'클린 화이트',shin:'소프트 화이트',sand:'샌드',dove:'도브 화이트',beige:'베이지',gray:'그레이',warmgray:'웜 그레이'};
  for(const o of wall.options)if(names[o.value])o.textContent=names[o.value];
  const saved=window.frameElement?.roomChoices;
  if(saved)[wall,sofa,kitchen].forEach((control,i)=>{control.value=saved[i]});
  const base = canvases.map(canvas=>{const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;copy.getContext('2d').drawImage(canvas,0,0);return copy});
  // Paths follow the photographed surfaces. Holes keep the light, cushions, throw and hardware in their original finish.
  const paths = profile ? {wall:profile.wall,sofa:profile.sofa,kitchen:profile.kitchen} : {
    wall:'M0 0 H63 L131 61 L132 246 Q112 247 92 257 L42 276 L0 291 Z M81 113 Q99 112 118 118 Q117 137 93 144 Q86 144 84 133 Z M695 0 H724 V51 L713 56 V407 L694 393 Z',
    sofa:'M0 291 Q45 271 95 255 L129 246 Q136 245 143 247 Q163 251 182 249 L209 244 L217 262 Q239 258 241 271 L241 308 Q236 328 220 348 L169 423 Q165 442 151 443 L0 444 Z M0 319 Q9 301 27 297 Q37 294 49 296 Q55 282 66 282 Q92 280 112 307 L114 310 Q85 304 63 319 Q54 337 51 378 L45 412 Q39 415 26 408 L0 396 Z',
    kitchen:'M520 122 L694 109 L694 161 L521 167 Z M623 219 L693 220 L693 312 L623 302 Z M550 211 L621 214 L621 261 L550 254 Z'
  };
  const W=room.naturalWidth,H=room.naturalHeight;
  const surface=document.createElement('canvas');surface.width=W;surface.height=H;
  const ctx=surface.getContext('2d',{willReadFrequently:true});ctx.drawImage(room,0,0);
  const original=ctx.getImageData(0,0,W,H);
  const masks={};
  for(const [key,path] of Object.entries(paths)){
    ctx.clearRect(0,0,W,H);ctx.save();ctx.scale(W/320,H/180);ctx.filter='blur(0.65px)';ctx.fillStyle='#fff';
    ctx.fill(new Path2D(path),'evenodd');ctx.restore();masks[key]=ctx.getImageData(0,0,W,H).data;
  }
  const wallImages=new Map();
  const tones={brown:[124,84,60],ivory:[196,181,160],charcoal:[78,77,74],oak:[174,145,106],whitewood:[210,199,179],walnut:[104,74,54],cream:[209,198,179],graphite:[98,98,94]};
  let revision=0;
  async function refresh(){
    const token=++revision;window.frameElement.roomChoices=[wall.value,sofa.value,kitchen.value];
    let swatch=null;
    if(wall.value!=='original'){
      if(!wallImages.has(wall.value)){const img=new Image();img.src=MaruDiamant.swatch(wall.value);wallImages.set(wall.value,img)}
      const img=wallImages.get(wall.value);await img.decode();if(token!==revision)return;
      const sample=document.createElement('canvas');sample.width=sample.height=64;const sc=sample.getContext('2d');
      sc.drawImage(img,0,0,64,64);swatch=sc.getImageData(0,0,64,64).data;
    }
    const result=ctx.createImageData(W,H),out=result.data,src=original.data;
    const wallColor=[0,0,0];
    if(swatch)for(let j=0;j<swatch.length;j+=4)for(let ch=0;ch<3;ch++)wallColor[ch]+=swatch[j+ch]/4096;
    for(const [key,choice,reference,target] of [['wall',wall.value,[170,148,122],wallColor],['sofa',sofa.value,[108,78,55],tones[sofa.value]],['kitchen',kitchen.value,[175,154,130],tones[kitchen.value]]]){
      if(choice==='original'||!paths[key])continue;
      const mask=masks[key];
      for(let j=0;j<src.length;j+=4){
        if(!mask[j+3])continue;
        const lum=.24*src[j]+.62*src[j+1]+.14*src[j+2];
        const ref=.24*reference[0]+.62*reference[1]+.14*reference[2];
        const lighting=Math.pow(Math.max(.002,lum/(profile?({wall:181,sofa:119,kitchen:174}[key]):ref)),.92);
        const pixel=j/4,texture=key==='wall'?(swatch[4*(64*(Math.floor(pixel/W)%64)+(pixel%W)%64)]-wallColor[0])*.12:0;
        for(let c=0;c<3;c++)out[j+c]=Math.min(255,.22*src[j+c]+.78*(target[c]*lighting+texture));
        out[j+3]=mask[j+3];
      }
    }
    ctx.putImageData(result,0,0);
    canvases.forEach((canvas,i)=>{const c=canvas.getContext('2d');c.save();c.resetTransform();c.drawImage(base[i],0,0);c.drawImage(surface,0,0,canvas.width,canvas.height);c.restore()});
    document.body.dataset.finishes=[wall.value,sofa.value,kitchen.value].join('/');
  }
  for(const select of [wall,sofa,kitchen])select.addEventListener('change',()=>refresh().catch(()=>{document.querySelector('#finishStatus').textContent='벽지 견본을 불러오지 못했습니다. 다시 선택해 주세요.'}));
  return refresh();
};
