'use strict';
// Millimetres in a sample living room. Both comparison panels use this camera.
window.MaruFloorScale = (canvas, photo, size, lighting, storyfloor, scene) => {
  const [width, length] = size.map(Number);
  if (!(width > 0 && length > 0)) return;
  const roomWidth = 4800, roomDepth = 4000;
  const surface = document.createElement('canvas');
  const pixels = .38;
  surface.width = Math.round(roomWidth * pixels);
  surface.height = Math.round(roomDepth * pixels);
  const ctx = surface.getContext('2d');
  const tile = length / width < 3;
  const longSide = length * pixels, shortSide = width * pixels;
  const sample = document.createElement('canvas');
  // Align the long axis of the catalogue swatch with the board.
  const turn = !tile && photo.naturalHeight > photo.naturalWidth;
  sample.width = Math.min(640, turn ? photo.naturalHeight : photo.naturalWidth);
  sample.height = Math.min(640, turn ? photo.naturalWidth : photo.naturalHeight);
  const brush = sample.getContext('2d');
  if (turn) {
    brush.translate(sample.width, 0);
    brush.rotate(Math.PI / 2);
    brush.drawImage(photo, 0, 0, sample.height, sample.width);
  } else brush.drawImage(photo, 0, 0, sample.width, sample.height);
  // Long edges run into the room. Sample separate strips from a multi-board catalogue panel.
  const plankWidth = shortSide, plankLength = longSide;
  // The Storyfloor catalogue shows five laid strips. Avoid their existing end joints.
  const strips = [];
  if (storyfloor) {
    const probe=document.createElement('canvas');probe.width=100;probe.height=200;
    const pixels=probe.getContext('2d');pixels.drawImage(photo,0,0,100,200);
    const rgb=pixels.getImageData(0,0,100,200).data;
    for(let col=0;col<5;col++){
      const edges=[];
      for(let y=1;y<200;y++){
        let difference=0;
        for(let x=col*19+3;x<col*19+17;x++){
          const n=(y*100+x)*4;
          difference+=rgb[n]-rgb[n-400];
        }
        edges.push(Math.abs(difference/14));
      }
      const starts=[];
      for(let y=5;y<=128;y+=4)starts.push([Math.max(...edges.slice(y,y+66)),y/200]);
      starts.sort((a,b)=>a[0]-b[0]);
      strips.push(starts.slice(0,5).map(item=>item[1]));
    }
  }
  let column = 0;
  for (let x = -plankWidth * .37; x < surface.width; x += plankWidth, column++) {
    const stagger = tile ? 0 : ((column * 7) % 13) / 13 * plankLength;
    let row = 0;
    for (let y = -stagger; y < surface.height; y += plankLength, row++) {
      const variant = column * 17 + row * 7;
      ctx.save();
      if (storyfloor) {
        const u = .025 + (variant % 5) * .19;
        const v = strips[variant % 5][(column + row * 3) % 5];
        ctx.drawImage(photo, u * photo.naturalWidth, v * photo.naturalHeight,
          .145 * photo.naturalWidth, .33 * photo.naturalHeight, x, y, plankWidth, plankLength);
      } else {
        ctx.translate(x, y + plankLength);
        ctx.rotate(-Math.PI / 2);
        ctx.drawImage(sample, 0, 0, plankLength, plankWidth);
      }
      ctx.restore();
      ctx.beginPath();ctx.moveTo(x, y + plankLength);ctx.lineTo(x,y);ctx.lineTo(x+plankWidth,y);
      ctx.strokeStyle = 'rgba(52,39,29,.35)';ctx.lineWidth = 1.2;ctx.stroke();
    }
  }
  canvas.width = 1040;
  canvas.height = 828;
  const view = canvas.getContext('2d');
  // Inverse perspective maps each screen row to its real depth in the room.
  const rear = [.38,.67,.64,.62,.57,.58][scene-1], nearScale = 2.65;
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
  map.width = 260; map.height = 207;
  const light = map.getContext('2d');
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
