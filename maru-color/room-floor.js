(() => {
  'use strict';

  // Coordinates of the photographed floor at 600 × 338, including the floor
  // beneath the sofas. The small subpaths preserve the actual furniture feet.
  const floorOutlines = [
    'M0 250 H277 Q281 250 282 244 H303 V220 H318 V219 H327 V228 L345 242.5 H569 V220.5 H600 V338 H0Z ' +
      'M12.5 249.5 H16.5 V260 H12.5Z M267 249.5 H271 V260 H267Z',
    'M0 263 H6 L15 260 V256 H199 L204 255 H246 L259 231 L263 226.5 H293 L304 238 L319 254.5 H330 V245.5 H364 V260 L379 270.5 H520 V253 L583 270.5 H600 V338 H0Z ' +
      'M21.5 255 H25 V265 H21.5Z M189.5 255 H193 V264.5 H189.5Z',
    'M0 265 H7 L15 263.5 V258.5 H200 L207 257.5 H247 L260 231 L264 227 H293 L305 239 L320 257.5 H331 V246 H365 V264 L382 276 H524 V257 L584 276 H600 V338 H0Z ' +
      'M22 258 H25.5 V268 H22Z M191 258 H195.5 V268 H191Z'
  ];
  const roomWidth = 8400;
  const roomDepth = 7000;
  const focalLength = 545;
  const horizon = 129;
  const depthAt = y => 555000 / (y - horizon);
  // Both manufacturer panels contain several upright boards, even though
  // Nordic White's image is wider than tall. Rectangles stay inside a board.
  const boardInteriors = {
    'JE5019-pattern.jpg': [
      [.025, .04, .114, .92], [.193, .06, .11, .8],
      [.53, .035, .116, .92], [.696, .045, .105, .825]
    ],
    'n183-pattern.jpg': [
      [.35, .51, .026, .28], [.59, .41, .027, .34],
      [.685, .52, .027, .31], [.063, .22, .029, .28], [.813, .28, .027, .32]
    ]
  };

  function canvas(width, height) {
    const result = document.createElement('canvas');
    result.width = width;
    result.height = height;
    return result;
  }

  function projectedJoints() {
    const path = new Path2D();
    const far = roomDepth - depthAt(218);
    const near = roomDepth - depthAt(338);
    const projectX = (x, z) => 300 + (x - roomWidth / 2) * focalLength / (roomDepth - z);
    const projectY = z => horizon + 555000 / (roomDepth - z);
    // A shared edge is emitted once by the board on its right or below it.
    function add(x, z, w, h) {
      if (z + h <= far || z >= near) return;
      const start = Math.max(far, z);
      const end = Math.min(near, z + h);
      path.moveTo(projectX(x, end), projectY(end));
      path.lineTo(projectX(x, start), projectY(start));
      if (z >= far) path.lineTo(projectX(x + w, z), projectY(z));
    }
    return {path, add};
  }

  function floorLighting(source, floor) {
    // Average only the photographic floor. Downsampling drops the original
    // grouting and wood grain while keeping daylight and contact shadows.
    const field = canvas(136, 77);
    const ctx = field.getContext('2d', {willReadFrequently: true});
    ctx.save();
    ctx.scale(field.width / 600, field.height / 338);
    ctx.clip(floor, 'evenodd');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, 600, 338);
    ctx.restore();
    const pixels = ctx.getImageData(0, 0, field.width, field.height);
    const rgba = pixels.data;
    const luminance = i => .2126 * rgba[i] + .7152 * rgba[i + 1] + .0722 * rgba[i + 2];
    const foreground = [];
    for (let i = 4 * field.width * 66; i < rgba.length; i += 4) {
      if (rgba[i + 3] > 245) foreground.push(luminance(i));
    }
    foreground.sort((a, b) => a - b);
    const reference = foreground[Math.floor(foreground.length / 2)] || 170;
    for (let i = 0; i < rgba.length; i += 4) {
      const gain = Math.max(.16, Math.min(1.22, (luminance(i) / reference) ** .92));
      const shade = gain > 1 ? 255 : 0;
      const opacity = gain > 1 ? (gain - 1) * .54 : 1 - gain;
      rgba[i] = rgba[i + 1] = rgba[i + 2] = shade;
      rgba[i + 3] = rgba[i + 3] * opacity;
    }
    ctx.putImageData(pixels, 0, 0);
    return field;
  }

  function create({source, scene, loadImage}) {
    const width = source.naturalWidth || source.width;
    const height = source.naturalHeight || source.height;
    const outline = new Path2D(floorOutlines[scene] || floorOutlines[0]);
    const lighting = floorLighting(source, outline);
    const cache = new Map();

    async function render(product) {
      const material = await loadImage(product.pattern);
      const size = [Number(product.width), Number(product.length)];
      if (!size.every(dimension => Number.isFinite(dimension) && dimension > 0)) {
        throw new Error('제품 폭과 길이를 확인해 주세요.');
      }

      // The catalogue helper cuts joint-free material, lays boards in
      // millimetres and uses the same plan extents for every product.
      const plan = canvas(1, 1);
      const path = new URL(product.pattern, document.baseURI).pathname;
      const crops = boardInteriors[path.slice(path.lastIndexOf('/') + 1)];
      const joints = projectedJoints();
      window.MaruFloorScale(plan, material, size, null, false, 1, true, product.format,
        {interiorCrops: crops, onPiece: joints.add});
      // Fractional board edges are antialiased. Back those pixels with the
      // selected material so the photographed floor cannot show in the joints.
      const planContext = plan.getContext('2d');
      planContext.globalCompositeOperation = 'destination-over';
      planContext.drawImage(material, 0, 0, plan.width, plan.height);
      const layer = canvas(width, height);
      const ctx = layer.getContext('2d');
      ctx.scale(width / 600, height / 338);
      ctx.clip(outline, 'evenodd');
      const rowHeight = 338 / height;

      // Each destination row integrates its full footprint in plan space.
      // Sampling a single source row loses transverse joints in the distance.
      for (let row = Math.floor(218 / rowHeight); row < height; row++) {
        const top = row * rowHeight;
        const back = depthAt(top);
        const front = depthAt(top + rowHeight);
        const scale = focalLength / depthAt(top + rowHeight / 2);
        const projectedWidth = roomWidth * scale;
        ctx.drawImage(plan, 0, (1 - back / roomDepth) * plan.height,
          plan.width, (back - front) * plan.height / roomDepth,
          300 - projectedWidth / 2, top, projectedWidth, rowHeight);
      }
      // Subpixel end joints can vanish if rasterised on the plan first.
      // Draw each physical board boundary once on the finished camera plane.
      ctx.strokeStyle = 'rgba(51, 43, 34, .27)';
      ctx.lineWidth = product.format === 'tile' ? .53 : .40;
      ctx.stroke(joints.path);
      ctx.drawImage(lighting, 0, 0, 600, 338);
      // Immediately release the large temporary plan on mobile WebKit.
      plan.width = plan.height = 1;
      return layer;
    }

    function plane(product) {
      const key = JSON.stringify([product.pattern, product.width, product.length, product.format]);
      let pending = cache.get(key);
      if (pending) {
        cache.delete(key);
      } else {
        pending = render(product);
        pending.catch(() => {
          if (cache.get(key) === pending) cache.delete(key);
        });
      }
      cache.set(key, pending);
      if (cache.size > 4) cache.delete(cache.keys().next().value);
      return pending;
    }
    return {plane};
  }

  window.MaruRoomFloor = {create};
})();
