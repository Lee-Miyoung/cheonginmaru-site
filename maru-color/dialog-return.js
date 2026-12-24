let openingControl;
document.addEventListener('click', event => {
  openingControl = event.target.closest?.('button, a, input, select, [tabindex]') || event.target;
  setTimeout(() => { openingControl = undefined; }, 0);
}, true);
// Each dialog owns the position of the screen that opened it.
for (const dialog of document.querySelectorAll('dialog')) {
  const button = dialog.querySelector('[data-close], #singleFilmClose, #quoteClose');
  if (!button) continue;
  button.classList.add('dialog-return');
  button.textContent = '← 보던 화면으로';
  button.setAttribute('aria-label', '보던 화면으로');
  let origin;
  const showModal = dialog.showModal.bind(dialog);
  dialog.showModal = function () {
    if (!dialog.open) {
      const trigger = openingControl || document.activeElement;
      const positions = [];
      for (let node = trigger; node instanceof HTMLElement; node = node.parentElement) {
        if (node.scrollHeight > node.clientHeight && node !== document.scrollingElement) {
          positions.push([node, node.scrollLeft, node.scrollTop]);
        }
      }
      origin = { trigger, positions, x: window.scrollX, y: window.scrollY };
    }
    showModal();
  };
  dialog.addEventListener('close', () => {
    if (!origin || dialog.open) return;
    const { trigger, positions, x, y } = origin;
    origin = undefined;
    const top = document.querySelector('dialog:modal');
    if (top && !trigger?.closest('dialog[open]')) return;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    for (const [node, left, top] of positions) {
      if (node.isConnected) node.scrollTo({ left, top, behavior: 'instant' });
    }
    window.scrollTo({ left: x, top: y, behavior: 'instant' });
  });
}
