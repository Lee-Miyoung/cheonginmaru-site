'use strict';
// Millimetres in a sample living room. Both comparison panels use this camera.
window.MaruFloorScale = (canvas, photo, size) => {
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
  let row = 0;
  for (let y = 0; y < surface.height; y += shortSide, row++) {
    const stagger = tile ? 0 : (row % 3) * longSide / 3;
    for (let x = -stagger; x < surface.width; x += longSide) {
      ctx.drawImage(sample, x, y, longSide, shortSide);
      ctx.beginPath();
      ctx.moveTo(x, y + shortSide);
      ctx.lineTo(x, y);
      ctx.lineTo(x + longSide, y);
      ctx.strokeStyle = 'rgba(48,38,31,.42)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  canvas.width = 1040;
  canvas.height = 828;
  const view = canvas.getContext('2d');
  // Inverse perspective maps each screen row to its real depth in the room.
  const rear = .17, nearScale = 1.9;
  for (let y = 0; y < canvas.height; y++) {
    const v = Math.max(0, (y / canvas.height - rear) / (1 - rear));
    const magnification = 1 + (nearScale - 1) * v;
    const depth = v * nearScale / magnification;
    const w = surface.width / magnification;
    view.drawImage(surface, (surface.width-w)/2, Math.min(surface.height-1,depth*surface.height),
      w, 1, 0, y, canvas.width, 1);
  }
};
