(() => {
  const get = id => document.getElementById(id);
  const entries = [
    ...inventory.map(p => ({...p, brand:lines[p.line][0], series:lines[p.line][1]})),
    ...window.MaruTileCatalog, ...window.MaruHardwood
  ];
  const changes = {...window.MaruProductNames};
  const list = get('nameProduct'), input = get('nameValue'), status = get('nameStatus');
  function fill() {
    const term = get('nameQuery').value.trim().toLowerCase();
    list.replaceChildren(...entries.flatMap(p => {
      const label = [p.brand, p.series, changes[p.id] || p.name, p.id].join(' · ');
      return label.toLowerCase().includes(term) ? [new Option(label, p.id)] : [];
    }));
    select();
  }
  function select() {
    const product = entries.find(p => String(p.id) === list.value);
    input.value = product ? changes[product.id] || product.name : '';
    get('nameStage').disabled = !product;
  }
  get('nameQuery').oninput = fill;
  list.onchange = select;
  get('nameStage').onclick = () => {
    const value = input.value.trim();
    if (/[<>&"']/.test(value)) { status.textContent = '따옴표와 < > & 기호는 제외해 주세요.'; return; }
    if (value) changes[list.value] = value; else delete changes[list.value];
    get('nameCode').value = 'window.MaruProductNames = ' + JSON.stringify(changes, null, 2) + ';\n';
    status.textContent = '수정 내용을 담았습니다. 설정을 복사해 관리자 저장을 진행하세요.';
  };
  get('nameCopy').onclick = async () => {
    const code = get('nameCode');
    if (!code.value) { status.textContent = '먼저 수정 내용을 담아 주세요.'; return; }
    try { await navigator.clipboard.writeText(code.value); status.textContent = '복사했습니다. GitHub 관리자 저장을 열어 주세요.'; }
    catch { code.select(); status.textContent = '선택된 설정을 복사해 주세요.'; }
  };
  fill();
})();
