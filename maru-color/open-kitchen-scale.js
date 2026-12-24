'use strict';
// Millimetres in a sample living room. Both comparison panels use this camera.
window.MaruFloorScale = (canvas, photo, size, lighting, storyfloor, scene, plan=false, format, layout={}) => {
  const [width, length] = size.map(Number);
  if (!(width > 0 && length > 0)) return;
  const roomWidth = 8400, roomDepth = 7000;
  const surface = document.createElement('canvas');
  const pixels = .38;
  surface.width = Math.round(roomWidth * pixels);
  surface.height = Math.round(roomDepth * pixels);
  const ctx = surface.getContext('2d');
  const tile = format==='tile' || (format!=='wood' && length / width < 3);
  const longSide = length * pixels, shortSide = width * pixels;
  // Long edges run into the room. Sample separate strips from a multi-board catalogue panel.
  const plankWidth = shortSide, plankLength = longSide;
  const path=new URL(photo.src,document.baseURI).pathname;
  const swatch=/\/(?:catalog\/(?:storyfloor|duo)|film-patterns)\/([^/]+)$/.exec(path);
  const checked=layout.interiorCrops || (swatch && window.MaruCatalogInteriors?.[swatch[1]]);
  const strips=checked ? [...checked] : [];
  if (!checked) {
    // Prefer a continuous interior section, avoiding coherent horizontal and vertical joints.
    const probe=document.createElement('canvas');probe.width=128;probe.height=128;
    const probeCtx=probe.getContext('2d');probeCtx.drawImage(photo,0,0,128,128);
    let data;
    try{data=probeCtx.getImageData(0,0,128,128).data;}catch{/* Remote colour samples may restrict pixel reads. */}
    const vertical=photo.naturalHeight>=photo.naturalWidth;
    const cw=tile?40:vertical?14:35,ch=tile?40:vertical?35:14;
    const candidates=[];
    if(data){
      for(let top=5;top+ch<124;top+=7)for(let left=5;left+cw<124;left+=7){
        let score=0;
        for(let y=top+1;y<top+ch;y++){
          let sum=0;for(let x=left;x<left+cw;x++){const n=4*(128*y+x);sum+=data[n]-data[n-512];}
          score=Math.max(score,Math.abs(sum)/cw);
        }
        for(let x=left+1;x<left+cw;x++){
          let sum=0;for(let y=top;y<top+ch;y++){const n=4*(128*y+x);sum+=data[n]-data[n-4];}
          score=Math.max(score,Math.abs(sum)/ch);
        }
        candidates.push({score,rect:[left/128,top/128,cw/128,ch/128]});
      }
      candidates.sort((a,b)=>a.score-b.score);
      strips.push(...candidates.slice(0,12).map(c=>c.rect));
    }else strips.push([.28,.29,cw/128,ch/128]);
  }
  function piece(x,y,w,h,variant){
    ctx.save();
    const [u,v,sw,sh]=strips[variant % strips.length];
    const crop=[u*photo.naturalWidth,v*photo.naturalHeight,sw*photo.naturalWidth,sh*photo.naturalHeight];
    if(!checked && !tile && photo.naturalWidth>photo.naturalHeight){
      ctx.translate(x,y+h);ctx.rotate(-Math.PI/2);ctx.drawImage(photo,...crop,0,0,h,w);
    }else ctx.drawImage(photo,...crop,x,y,w,h);
    ctx.restore();
    if (layout.onPiece) {
      layout.onPiece(x / pixels, y / pixels, w / pixels, h / pixels);
      return;
    }
    ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y);ctx.lineTo(x+w,y);
    ctx.strokeStyle='rgba(60,48,39,.29)';ctx.lineWidth=Math.max(.5,pixels*1.5);ctx.stroke();
  }
  if(tile){
    // Square grid or horizontal running bond with a repeating one-third offset.
    const square=width===length;
    for(let row=0,y=-shortSide*.25;y<surface.height;y+=shortSide,row++){
      const shift=square?0:(row%3)*longSide/3;
      for(let col=0,x=-longSide*.25-shift;x<surface.width;x+=longSide,col++)
        piece(x,y,longSide,shortSide,row*17+col*7);
    }
  }else{
    for(let col=0,x=-plankWidth*.37;x<surface.width;x+=plankWidth,col++){
      const shift=((col*7)%13)/13*plankLength;
      for(let row=0,y=-shift;y<surface.height;y+=plankLength,row++)
        piece(x,y,plankWidth,plankLength,col*17+row*7);
    }
  }
  if(plan){
    canvas.width=1680;canvas.height=1400;
    canvas.getContext('2d').drawImage(surface,0,0,canvas.width,canvas.height);canvas.dataset.lit='true';return;
  }
  canvas.width = 1040;
  canvas.height = 828;
  const view = canvas.getContext('2d');
  // Inverse perspective maps each screen row to its real depth in the room.
  const rear = [.38,.67,.64,.62,.57,.58][scene-1], nearScale = 2.15;
  for (let y = 0; y < canvas.height; y++) {
    const v = Math.max(0, (y / canvas.height - rear) / (1 - rear));
    const magnification = 1 + (nearScale - 1) * v;
    const depth = v * nearScale / magnification;
    const w = surface.width / magnification;
    view.drawImage(surface, (surface.width-w)/2, Math.min(surface.height-1,depth*surface.height),
      w, 1, 0, y, canvas.width, 1);
  }

  // Transfer the room photograph's low-frequency light, including furniture contact shadows.
  if (!lighting) return;
  const map = document.createElement('canvas');
  map.width = 40; map.height = 32;
  const light = map.getContext('2d');
  light.imageSmoothingQuality='high';
  light.drawImage(lighting, 0, 0, map.width, map.height);
  const reference = light.getImageData(0,0,map.width,map.height);
  const luminance = new Float32Array(map.width*map.height);
  const samples = [];
  for(let i=0;i<luminance.length;i++){
    const j=i*4, d=reference.data;
    luminance[i]=.2126*d[j]+.7152*d[j+1]+.0722*d[j+2];
    if(i>luminance.length*.82) samples.push(luminance[i]);
  }
  samples.sort((a,b)=>a-b);
  const middle=Math.max(40,samples[Math.floor(samples.length*.55)]);
  // A separate lighting layer also works with externally hosted pattern photos.
  const field=light.createImageData(map.width,map.height);
  for(let i=0;i<luminance.length;i++){
    const gain=Math.min(1.42,Math.max(.40,(luminance[i]/middle)**.86));
    const j=i*4, value=gain<1?0:255;
    field.data[j]=field.data[j+1]=field.data[j+2]=value;
    field.data[j+3]=Math.round(255*(gain<1?1-gain:(gain-1)*.92));
  }
  light.putImageData(field,0,0);
  view.drawImage(map,0,0,canvas.width,canvas.height);
  canvas.dataset.lit='true';
};
