/* Material previews for the three approved room photographs. */
(() => {
  'use strict';

  const sofas = [
    {id: 'brown', label: '브라운 패브릭', color: '#654B3B'},
    {id: 'ivory', label: '아이보리 패브릭', color: '#F0E7D6'},
    {id: 'oatmeal', label: '오트밀 베이지', color: '#D2BFA3'},
    {id: 'taupe', label: '토프 브라운', color: '#A99483'},
    {id: 'greige', label: '웜 그레이지', color: '#B6B0A3'},
    {id: 'olive', label: '올리브 그린', color: '#858872'},
    {id: 'bluegray', label: '블루 그레이', color: '#899BA3'},
    {id: 'charcoal', label: '차콜 패브릭', color: '#494B49'}
  ];
  const kitchens = [
    {id: 'walnut', label: '월넛', color: '#704F39'},
    {id: 'oak', label: '내추럴 오크', color: '#C2A37B'},
    {id: 'whitewood', label: '화이트 우드', color: '#EBE5D8'},
    {id: 'smoked', label: '스모크 오크', color: '#89745E'},
    {id: 'cream', label: '버터 크림', color: '#EBDEC2'},
    {id: 'shell', label: '셸 화이트', color: '#F0EDE6'},
    {id: 'sand', label: '샌드 베이지', color: '#C8B69F'},
    {id: 'sage', label: '세이지 그린', color: '#9FAB99'},
    {id: 'graphite', label: '그라파이트', color: '#545957'}
  ];
  const wallpapers = [
    ['LX하우시스', [
      ['디아망 · 마띠에르 · 순백', 'PR043-01', '102542'],
      ['디아망 · 회벽 · 크림 화이트', 'PR002-12', '102540'],
      ['디아망 · 내추럴회벽 · 화이트', 'PR031-01', '100690'],
      ['디아망 · 모던회벽 · 화이트', 'PR028-01', '13396'],
      ['디아망 · 회벽 · 화이트', 'PR002-01', '11441'],
      ['디아망 · 회벽 · 베이지', 'PR002-02', '11445'],
      ['디아망 · 회벽 · 라이트그레이', 'PR002-03', '11446']
    ]],
    ['KCC신한벽지', [['스케치 · 조용한 사색 · 화이트', '15053-1', 'shin15053']]],
    ['개나리벽지', [
      ['프리모 · 클린 화이트', '87476-1', 'gni87476-1'],
      ['프리모 · 화이트 도브', '87476-2', 'gni87476-2'],
      ['프리모 · 라이트 웜그레이', '87476-4', 'gni87476-4']
    ]]
  ];

  // Contours use the aspect and coordinates of each reference photograph. Keep the
  // island countertop, stone waterfall, backsplash, fittings and sofa legs photographic.
  const sofaContours = [
    'M0 239.5 Q53 246 104 240 Q117 238 120 237.9 Q123 238 123 242 Q124 238.3 128 239 Q180 244.7 238 239 Q248 236 249.7 239 L251 243 Q251 237.1 256 238 Q309 242.5 371 238 Q381 235 382.8 240 Q384.2 246 384.2 265.5 Q394 263.5 403 267 Q415 271 420.5 277.6 Q424.6 283 424.1 317 Q424.2 353 422.7 371.5 Q422.2 375.4 419.2 375.4 H0Z',
    'M24.3 357 Q24.4 352 29.6 351.4 L71.9 346.5 L75.4 347 L76.8 334 Q77.3 329.5 82 329.6 H147 Q152.5 329.4 154 332.6 Q155.5 329.5 160.5 329.5 H226 Q230 329.6 231.6 332.2 Q234 329.6 238 329.6 H302 Q309 329.5 310 336.9 L309.6 346.7 Q319 343.6 324.4 345.9 Q329 348 329.1 354.7 V394 Q326.8 402.5 322.1 405.3 L319.6 408.4 H25.8 Q24 407.6 24.3 403.5Z',
    'M25 361.7 Q24.5 355 29.8 354 L73 348.8 L76.2 349.4 L77.5 335.9 Q78.6 330.8 83 331.2 H150.4 Q155.6 331.1 157.4 334.3 Q159.5 331.3 164.4 331.4 H231 Q235.3 331 237 333.9 Q238.6 331.1 243.7 331.3 H309 Q315 331.1 315.5 337.7 L315.3 348.7 Q325 346.8 330.3 349 Q335 350.9 335 356.3 V398.4 Q334 405.2 329.1 407.6 L325.8 412.4 H26.5 Q24.8 411.5 25 407Z'
  ];
  // Reference levels are local photographic midtones, including the room's light.
  const rooms = [
    {
      width: 900, height: 507, paperRef: 218, sofaRef: 66, originalSofa: 'brown', originalDoors: 'walnut',
      ceiling: 'M0 0 H900 V86 H795 L766 102.3 H476.5 V88.2 H453.8 V29.4 H0Z',
      walls: 'M0 29.2 H453.7 V88 H476.1 V329 H454 V365 H0Z',
      lights: [[574,55,5.5,1.6],[661,55,5.5,1.6],[735,55,5.5,1.6],[536,95,3.2,1.5],[624,95,3.2,1.5],[715,95,3.2,1.5]],
      doors: [
        [76, 'M476.5 103 H766.5 V178.7 L476.5 179.7Z M767 103 L795.8 86.9 H900 V329 H855.4 V242.5 H853.2 V236.6 H756.7 V179.5 H767Z M476.5 244 H489.1 V327 H476.5Z'],
        [76, 'M519.7 242.7 H850.6 V361.7 H519.7Z'],
        [149, 'M490.2 240.6 L516.5 240.3 V361.6 L490.2 342.1Z']
      ]
    },
    {
      width: 960, height: 540, paperRef: 204, sofaRef: 182,
      ceiling: 'M0 0 H960 V135.1 H934.2 L831.8 177.2 V190.7 L772.1 210.9 H653.8 V206.3 H527.3 V186.2 H508.4 L471.2 241.1 H422.8 L394.1 185.6 H39.8 L0 173.3Z',
      walls: 'M0 173.3 L39.8 185.4 H393.8 V407.7 H39.8 L9.1 417.7 H0Z M393.9 185.7 L400.8 200.1 V392.4 L394 407.5Z M403.8 207.5 L409.3 217.4 V381.2 L404 390.6Z M413.7 227.4 L421.3 239.3 V364.4 L414.2 376.4Z M467.8 241 L473.4 232.6 V369.8 L467.8 361.7Z M500.5 198 L508.5 186.1 H527.6 V405.5 H509.1 L500.5 393.3Z',
      lights: [[48.5,85,5.5,2.1],[424,85,5.5,2.1],[681,85,5.5,2.1],[885,85,5.5,2.1],[117.5,135.5],[426.5,135.5],[627.5,135.5],[801,135.5],[684.5,166,2.6,1.2],[428.5,182,2.6,1.2],[616,182,2.6,1.4],[740,182.5,3,1.4],[716,194,2.6,1.3]],
      doors: [
        [143, 'M606.7 334.5 H831.8 V430.2 H606.7Z'],
        [182, 'M583.1 331.2 L605.5 334.6 V429.6 L583.1 414.6Z'],
        [170, 'M832.1 177.6 L934.6 135.8 H960 V431 H935 L832.7 401.3Z'],
        [181, 'M527.8 206.7 H653.2 V267.3 H527.8Z'],
        [204, 'M773.8 209.8 L831 191.9 V263.9 L773.8 270.4Z'],
        [161, 'M528 321.4 H582.2 V384.5 H528Z']
      ]
    },
    {
      width: 960, height: 540, paperRef: 185, sofaRef: 156,
      ceiling: 'M0 0 H960 V138.4 H935.1 L839.4 179 V192.4 L783.9 211.6 H659 V207 H529.8 V186.7 H512.7 L474.5 242.9 H423.6 L396.2 185.7 H38 L0 173Z',
      walls: 'M0 173 L38 185.6 H396.1 V410.4 H38.6 L4.2 422.7 H0Z M396.2 186.2 L401.7 199.6 V393.3 L396.3 410Z M408.1 213.4 L414.4 225.1 V381.9 L408.1 391.4Z M417.3 232.7 L423.4 242.7 V363.3 L417.3 375.1Z M473.5 241.8 L480.4 231.4 V371 L473.5 361.4Z M503.3 198.8 L512.5 186.6 H529.7 V409.6 H512 L503.3 399Z',
      lights: [[49,83.5,6.5,2.5],[425,83.5,5.5,2.5],[682,84,5.2,2.3],[888,85,6,2.1],[118.5,135.5,5.2,1.7],[428,136.5],[628.5,136.5],[803.5,137.5],[686,169,2.6,1.2],[430,182,2.5,1.2],[617,183,2.5,1.2],[747,184,2.5,1.2],[723,196,2.5,1.2]],
      doors: [
        [77, 'M530.1 208.1 H657.9 V270.9 H530.1Z'],
        [141, 'M783.9 211.8 L839 194.1 V269.5 L783.9 274.1Z'],
        [148, 'M840.5 179.8 L935.3 139.2 H960 V439 H936.4 L839.9 407.1Z'],
        [126, 'M530.4 324.4 H584.3 V389.9 H530.4Z']
      ]
    }
  ];

  function canvas(width, height) {
    const surface = document.createElement('canvas');
    surface.width = width;
    surface.height = height;
    return surface;
  }

  const colors = new Map([...sofas, ...kitchens].map(({id, color}) =>
    [id, color.slice(1).match(/../g).map(pair => parseInt(pair, 16))]));
  function luminance(r, g, b) { return .2126 * r + .7152 * g + .0722 * b; }

  // A photographic tone curve anchored at a representative lit patch. Fade to
  // black at the seams and roll off into the highlights to retain weave and grain.
  function tones(reference, rgb, exposure) {
    const level = luminance(...rgb) * exposure;
    const contrast = Math.min(1.4, Math.sqrt(level / reference));
    const lowSlope = contrast * reference / level;
    const table = new Float32Array(256 * 3);
    for (let light = 0; light < 256; light++) {
      const f = light / reference;
      const dark = level * f * (1 + (1 - lowSlope) * (1 - f));
      const headroom = 255 - level;
      const bright = level - headroom * Math.expm1(-contrast * (light - reference) / headroom);
      const value = light < reference ? dark : bright;
      const chroma = value < level ? value / level : (255 - value) / headroom;
      for (let ch = 0; ch < 3; ch++) table[3 * light + ch] = value + (rgb[ch] * exposure - level) * chroma;
    }
    return table;
  }

  function swatchData(image) {
    const size = 96;
    const ctx = canvas(size, size).getContext('2d', {willReadFrequently: true});
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, size, size);
    const pixels = ctx.getImageData(0, 0, size, size).data;
    const color = [0, 0, 0];
    for (let i = 0; i < pixels.length; i += 4) {
      for (let ch = 0; ch < 3; ch++) color[ch] += pixels[i + ch] / (size * size);
    }
    const mean = luminance(...color);
    const tile = new Float32Array(size * size);
    for (let i = 0; i < tile.length; i++) {
      const j = i * 4;
      tile[i] = luminance(pixels[j], pixels[j + 1], pixels[j + 2]) - mean;
    }
    return {color, size, tile};
  }

  function mirroredIndex(position, size) {
    const i = Math.floor(position) % (2 * size);
    return i < size ? i : 2 * size - 1 - i;
  }

  function create({source, scene, loadImage}) {
    const room = rooms[scene];
    const width = source.naturalWidth || source.width;
    const height = source.naturalHeight || source.height;
    const scaleX = width / room.width, scaleY = height / room.height;
    const scratch = canvas(width, height);
    const ctx = scratch.getContext('2d', {willReadFrequently: true});
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const sofa = sofaContours[scene];

    // Read back the drawn mask once. Retain just coverage for the cropped region.
    function readMask(path, exclusions = [], lights = []) {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.scale(scaleX, scaleY);
      ctx.fill(new Path2D(path));
      ctx.globalCompositeOperation = 'destination-out';
      for (const cutout of exclusions) ctx.fill(new Path2D(cutout));
      for (const [x, y, rx = 4.1, ry = 1.6] of lights) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const data = ctx.getImageData(0, 0, width, height).data;
      let left = width, top = height, right = 0, bottom = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0, j = (y * width) * 4 + 3; x < width; x++, j += 4) {
          if (!data[j]) continue;
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = y;
        }
      }
      const w = right - left + 1, h = bottom - top + 1;
      const alpha = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0, j = ((y + top) * width + left) * 4 + 3; x < w; x++, j += 4) {
          alpha[y * w + x] = data[j];
        }
      }
      return {left, top, w, h, alpha};
    }

    // Separate the lighting on the cushions from the darker flecks in the photographed
    // yarn. Mask-weighted averages avoid carrying the bright wall across a cushion edge.
    function diffuseLight({left, top, w, h, alpha}) {
      const stride = w + 1;
      const sums = new Float64Array(stride * (h + 1));
      const weights = new Float64Array(sums.length);
      for (let y = 0; y < h; y++) {
        let rowLight = 0, rowWeight = 0;
        for (let x = 0; x < w; x++) {
          const pixel = ((y + top) * width + x + left) * 4;
          const weight = alpha[y * w + x] / 255;
          rowLight += weight * luminance(pixels[pixel], pixels[pixel + 1], pixels[pixel + 2]);
          rowWeight += weight;
          const pos = (y + 1) * stride + x + 1;
          sums[pos] = sums[pos - stride] + rowLight;
          weights[pos] = weights[pos - stride] + rowWeight;
        }
      }
      const diffuse = new Uint8Array(w * h);
      const radius = Math.max(1, Math.round(scaleX * 1.35));
      for (let y = 0; y < h; y++) {
        const upper = Math.max(0, y - radius) * stride;
        const lower = Math.min(h, y + radius + 1) * stride;
        for (let x = 0; x < w; x++) {
          if (!alpha[y * w + x]) continue;
          const lo = Math.max(0, x - radius), hi = Math.min(w, x + radius + 1);
          const light = sums[lower + hi] - sums[upper + hi] - sums[lower + lo] + sums[upper + lo];
          const weight = weights[lower + hi] - weights[upper + hi] - weights[lower + lo] + weights[upper + lo];
          diffuse[y * w + x] = Math.round(light / weight);
        }
      }
      return diffuse;
    }

    const walls = [
      {mask: readMask(room.walls, [sofa]), ref: room.paperRef},
      {mask: readMask(room.ceiling, [], room.lights), ref: room.paperRef, ceiling: true}
    ];
    const sofaMask = readMask(sofa);
    const fabric = [{mask: sofaMask, ref: room.sofaRef, diffuse: diffuseLight(sofaMask)}];
    const doors = room.doors.map(([ref, path]) => ({mask: readMask(path), ref}));
    scratch.width = scratch.height = 1;
    const papers = new Map();
    const cached = new Map();

    function getPaper(key) {
      if (!papers.has(key)) {
        const task = loadImage('diamant/' + key + '.webp').then(swatchData).catch(error => {
          papers.delete(key);
          throw error;
        });
        papers.set(key, task);
      }
      return papers.get(key);
    }

    // Only the most recent layer for each surface is retained. Slider movement
    // uses the already composed photograph and never runs the material pass.
    function layer(surface, id, shapes, target, exposure, paper) {
      const previous = cached.get(surface);
      if (previous?.id === id) return previous.image;
      const image = canvas(width, height);
      const paint = image.getContext('2d');
      for (const {mask, ref, ceiling, diffuse} of shapes) {
        const {left, top, w, h, alpha} = mask;
        const table = tones(ref, target, exposure);
        const patch = canvas(w, h);
        const pc = patch.getContext('2d');
        const data = pc.createImageData(w, h), dest = data.data;
        // The sampled emboss follows the wall plane. On the ceiling its depth
        // compresses toward the back of the room along the camera's line of sight.
        const ceilingEdge = scene ? 212 : 102;
        for (let y = 0; y < h; y++) {
          const photoY = (y + top + .5) / scaleY;
          const depth = ceiling ? 1 + 1.4 * Math.min(1, photoY / ceilingEdge) : 1;
          const texel = paper ? paper.size / (83 * scaleX) * depth : 0;
          const row = paper ? mirroredIndex(photoY * paper.size / 83 * (ceiling ? 2.3 * depth : 1), paper.size) * paper.size : 0;
          for (let x = 0; x < w; x++) {
            const pos = y * w + x;
            if (!alpha[pos]) continue;
            const j = ((top + y) * width + left + x) * 4;
            const light = Math.round(luminance(pixels[j], pixels[j + 1], pixels[j + 2]));
            const base = diffuse ? diffuse[pos] : light;
            const detail = diffuse ? (light - base) * .63 : 0;
            const grain = paper ? paper.tile[row + mirroredIndex((x + left) * texel, paper.size)] * (ceiling ? .23 : .37) : detail;
            const k = pos * 4;
            for (let ch = 0; ch < 3; ch++) dest[k + ch] = table[base * 3 + ch] + grain;
            dest[k + 3] = alpha[pos];
          }
        }
        pc.putImageData(data, 0, 0);
        paint.drawImage(patch, left, top);
        patch.width = patch.height = 1;
      }
      if (previous) previous.image.width = previous.image.height = 1;
      cached.set(surface, {id, image});
      return image;
    }

    let last;
    async function render({wall, sofa: upholstery, kitchen}) {
      const key = [wall, upholstery, kitchen].join('/');
      if (last?.key === key) return last.image;
      const paper = await getPaper(wall);
      const image = canvas(width, height);
      const result = image.getContext('2d');
      result.drawImage(source, 0, 0);
      // A small, warm illuminant component keeps the swatch in the room's natural light.
      const litPaper = [paper.color[0], paper.color[1] * .99, paper.color[2] * .972];
      result.drawImage(layer('paper', wall, walls, litPaper, .93, paper), 0, 0);
      if (upholstery !== room.originalSofa) {
        result.drawImage(layer('sofa', upholstery, fabric, colors.get(upholstery), .94), 0, 0);
      }
      if (kitchen !== room.originalDoors) {
        result.drawImage(layer('door', kitchen, doors, colors.get(kitchen), .92), 0, 0);
      }
      last = {key, image};
      return image;
    }
    return {render};
  }

  window.MaruRoomFinishes = {sofas, kitchens, wallpapers, create};
})();
