(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const stage = $('stage'), view = $('view'), split = $('split'), status = $('status');
  const tabs = [...document.querySelectorAll('nav button')];
  const frame = window.frameElement;
  const stateKey = 'maru-selected-room-v2';
  let saved = frame?.roomState || {};
  if (!frame) {
    try { saved = JSON.parse(sessionStorage.getItem(stateKey)) || {}; } catch {}
    const link = document.createElement('a');
    link.href = './';
    link.textContent = $('catalogLink').textContent;
    $('catalogLink').replaceChildren(link);
  }

  const products = [
    {name:'조슈아베이지 165', width:165, length:1205, pattern:'catalog/storyfloor/06-pattern.webp', format:'wood'},
    {name:'조슈아베이지 190', width:190, length:1700, pattern:'catalog/storyfloor/06-pattern.webp', format:'wood'},
    {name:'아로하베이지', width:395, length:790, pattern:'film-patterns/terrace-12.webp', format:'tile'},
    {name:'테살로화이트 정사각', width:675, length:675, pattern:'film-patterns/grande-24.webp', format:'tile'},
    {name:'테살로화이트 직사각', width:675, length:1210, pattern:'film-patterns/grande-24.webp', format:'tile'}
  ];
  const picks = [];
  for (const p of frame?.roomProducts || []) {
    const width = Number(p.size?.[0]), length = Number(p.size?.[1]);
    if (!(width > 0 && length > 0 && p.pattern)) continue;
    const familyName = name => String(name).replace(/(?:정사각|직사각|\s+\d{2,4})$/, '').replace(/\s/g, '');
    let i = products.findIndex(q => q.pattern === p.pattern && q.width === width && q.length === length
      && (!p.format || q.format === p.format) && familyName(q.name) === familyName(p.name));
    if (i < 0) {
      i = products.length;
      products.push({name:p.name, width, length, pattern:p.pattern, format:p.format, series:p.series});
    }
    picks.push(i);
  }

  const stateFields = ['scene', 'wall', 'sofa', 'kitchen', 'left', 'right', 'split'];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let zoom = clamp(Math.trunc(Number(saved.zoom) || 0), 0, 3);
  let room, sceneGeneration = 0, renderGeneration = 0, ready, pendingFrame = 0;
  const images = new Map();

  function loadImage(path) {
    if (images.has(path)) return images.get(path);
    const img = new Image();
    img.src = path;
    const task = img.decode().then(() => img).catch(error => {
      if (images.get(path) === task) images.delete(path);
      throw error;
    });
    images.set(path, task);
    if (images.size > 16) images.delete(images.keys().next().value);
    return task;
  }

  function currentState() {
    return {...Object.fromEntries(stateFields.map(id => [id, $(id).value])), zoom};
  }

  function remember() {
    if (frame) frame.roomState = currentState();
  }

  function fillControls() {
    const {sofas, kitchens, wallpapers} = window.MaruRoomFinishes;
    for (const [brand, samples] of wallpapers) {
      const group = document.createElement('optgroup');
      group.label = brand;
      for (const [name, code, key] of samples) {
        const option = new Option(brand + ' · ' + name, key);
        option.dataset.code = code;
        group.append(option);
      }
      $('wall').append(group);
    }
    for (const [id, choices] of [['sofa', sofas], ['kitchen', kitchens]]) {
      for (const choice of choices) $(id).add(new Option(choice.label, choice.id));
    }
    for (const id of ['left', 'right']) {
      products.forEach((p, i) => {
        const label = products.some(q => q !== p && q.name === p.name) ? p.name + ' · ' + p.width + ' × ' + p.length : p.name;
        $(id).add(new Option(label, String(i)));
      });
    }
    $('left').value = String(picks[0] ?? 0);
    $('right').value = String(picks[1] ?? picks[0] ?? 2);
    const sceneParam = new URLSearchParams(location.search).get('scene');
    if (['0','1','2'].includes(sceneParam)) $('scene').value = sceneParam;
    for (const id of stateFields) {
      if (saved[id] == null) continue;
      if (id === 'split') {
        if (Number.isFinite(Number(saved[id]))) split.value = String(clamp(Math.round(Number(saved[id])), 0, 100));
      } else if ([...$(id).options].some(option => option.value === String(saved[id]))) {
        $(id).value = saved[id];
      }
    }
  }

  function refreshLabels() {
    const {sofas, kitchens} = window.MaruRoomFinishes;
    for (const [id, choices] of [['sofa', sofas], ['kitchen', kitchens]]) {
      $(id + 'Chip').style.backgroundColor = choices.find(choice => choice.id === $(id).value)?.color || '';
    }
    $('wallCode').textContent = $('wall').selectedOptions[0].dataset.code;
    $('wallChip').style.backgroundImage = 'url("diamant/' + encodeURIComponent($('wall').value) + '.webp")';
    for (const id of ['left', 'right']) {
      const product = products[$(id).value];
      $(id + 'Size').textContent = product.width + ' × ' + product.length + ' mm';
    }
    refreshZoom();
  }

  function isComparison() { return zoom === 0 || zoom === 3; }

  function refreshZoom() {
    const compare = isComparison();
    stage.dataset.kind = zoom === 0 ? 'full' : zoom === 3 ? 'floor' : 'detail';
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === zoom));
    $('divider').hidden = split.hidden = $('ratio').hidden = !compare;
    $('gesture').textContent = !compare ? tabs[zoom].textContent + ' 확대 보기'
      : $('left').value === $('right').value ? '같은 마루입니다. 다른 제품을 선택해 비교하세요.'
      : '사진을 좌우로 밀어 마루를 비교하세요.';
    updateIndicator();
  }

  function updateIndicator() {
    $('divider').style.setProperty('--split', split.value + '%');
    $('ratio').textContent = split.value + ' : ' + (100 - Number(split.value));
    split.setAttribute('aria-valuetext', '왼쪽 ' + split.value + '%, 오른쪽 ' + (100 - Number(split.value)) + '%');
  }

  const full = [0, 0, 600, 338];
  const cropSets = [
    [full, [197,142,122,122], [309,130,159,159], [90,233,340,105]],
    [full, [136,178,125,125], [332,163,155,155], [90,235,340,102]]
  ];
  function draw() {
    pendingFrame = 0;
    if (!ready) return;
    const [x, y, w, h] = cropSets[ready.scene === 0 ? 0 : 1][zoom];
    const sx = x * ready.base.width / 600, sy = y * ready.base.height / 338;
    const sw = w * ready.base.width / 600, sh = h * ready.base.height / 338;
    const dw = Math.max(1, Math.round(sw)), dh = Math.max(1, Math.round(sh));
    stage.style.aspectRatio = w + '/' + h;
    if (view.width !== dw) view.width = dw;
    if (view.height !== dh) view.height = dh;
    // Prepare each photographic crop once per view or material change. Dragging
    // only copies pixels, so it cannot resample the two halves differently.
    if (ready.zoom !== zoom) {
      for (const panel of ready.panels || []) panel.width = panel.height = 1;
      ready.panels = ready.layers.map(layer => {
        const panel = document.createElement('canvas');
        panel.width = dw;
        panel.height = dh;
        const ctx = panel.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(ready.base, sx, sy, sw, sh, 0, 0, dw, dh);
        ctx.drawImage(layer, sx, sy, sw, sh, 0, 0, dw, dh);
        return panel;
      });
      ready.zoom = zoom;
    }
    // Split after projecting the crop. The handle, pointer and split use
    // the visible viewport, for example 90 + 340 × 0.5 = 260.
    const cut = Math.round(dw * Number(split.value) / 100);
    const ctx = view.getContext('2d');
    for (const [image, left, width] of [[ready.panels[0], 0, cut], [ready.panels[1], cut, dw - cut]]) {
      if (width) ctx.drawImage(image, left, 0, width, dh, left, 0, width, dh);
    }
  }
  function requestDraw() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(draw);
  }

  function loading() {
    stage.setAttribute('aria-busy', 'true');
    status.hidden = false;
    status.textContent = ready ? '선택한 마감을 적용하는 중…' : '공간을 불러오는 중…';
  }
  function loadError(retry) {
    stage.setAttribute('aria-busy', 'false');
    status.hidden = false;
    status.textContent = '선택한 이미지를 불러오지 못했습니다. ';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '다시 불러오기';
    button.onclick = retry;
    status.append(button);
  }

  async function updateRoom() {
    remember();
    refreshLabels();
    if (!room) return;
    const generation = ++renderGeneration;
    const {scene, floor, finishes} = room;
    loading();
    const materials = {wall:$('wall').value, sofa:$('sofa').value, kitchen:$('kitchen').value};
    const key = JSON.stringify(materials);
    if (key !== room.finishKey) {
      room.finishKey = key;
      room.base = Promise.resolve().then(() => finishes.render(materials));
    }
    try {
      const [base, layers] = await Promise.all([
        room.base, Promise.all(['left','right'].map(id => floor.plane(products[$(id).value])))
      ]);
      if (generation !== renderGeneration) return;
      for (const panel of ready?.panels || []) panel.width = panel.height = 1;
      ready = {scene, base, layers};
      draw();
      stage.setAttribute('aria-busy', 'false');
      status.hidden = true;
      document.body.dataset.ready = String(generation);
    } catch {
      if (generation !== renderGeneration) return;
      room.finishKey = null;
      loadError(updateRoom);
    }
  }

  async function changeScene() {
    remember();
    const generation = ++sceneGeneration;
    ++renderGeneration;
    const scene = Number($('scene').value);
    room = null;
    loading();
    try {
      const source = await loadImage(scene === 0 ? 'approved-room.webp' : 'rooms-v4/' + scene + '.webp');
      if (generation !== sceneGeneration) return;
      const params = {scene, source, loadImage};
      room = {scene, finishes:window.MaruRoomFinishes.create(params), floor:window.MaruRoomFloor.create(params)};
      await updateRoom();
    } catch {
      if (generation === sceneGeneration) loadError(changeScene);
    }
  }

  function setSplit(value) {
    split.value = String(clamp(Math.round(value), 0, 100));
    updateIndicator();
    remember();
    requestDraw();
  }

  function bindGestures() {
    let drag = null;
    const rect = () => stage.getBoundingClientRect();
    const setAt = x => {
      const box = rect();
      setSplit(100 * (x - box.left) / box.width);
    };
    stage.addEventListener('pointerdown', event => {
      if (!isComparison() || !event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
      drag = {id:event.pointerId, x:event.clientX, y:event.clientY, axis:null};
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = Math.abs(event.clientX - drag.x), dy = Math.abs(event.clientY - drag.y);
      if (!drag.axis && Math.max(dx, dy) >= 4) drag.axis = dx >= dy ? 'x' : 'y';
      if (drag.axis === 'x') setAt(event.clientX);
    });
    stage.addEventListener('pointerup', event => {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.axis !== 'y') setAt(event.clientX);
      drag = null;
    });
    const cancel = event => { if (drag?.id === event.pointerId) drag = null; };
    stage.addEventListener('pointercancel', cancel);
    stage.addEventListener('lostpointercapture', cancel);
    let wheelRemainder = 0;
    stage.addEventListener('wheel', event => {
      if (!isComparison() || event.ctrlKey) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!horizontal && !event.shiftKey) return;
      event.preventDefault();
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect().width : 1;
      wheelRemainder += (horizontal ? event.deltaX : event.deltaY) * scale * 100 / rect().width;
      const step = Math.trunc(wheelRemainder);
      if (step) { wheelRemainder -= step; setSplit(Number(split.value) + step); }
    }, {passive:false});
    split.addEventListener('input', () => setSplit(Number(split.value)));
  }

  function init() {
    fillControls();
    refreshLabels();
    bindGestures();
    tabs.forEach((tab, i) => tab.addEventListener('click', () => {
      zoom = i;
      refreshZoom();
      remember();
      draw();
    }));
    for (const id of ['sofa','kitchen','wall','left','right']) $(id).addEventListener('change', updateRoom);
    $('scene').addEventListener('change', changeScene);
    if (!frame) window.addEventListener('pagehide', () => {
      try { sessionStorage.setItem(stateKey, JSON.stringify(currentState())); } catch {}
    });
    changeScene();
  }
  try { init(); } catch { loadError(() => location.reload()); }
})();
