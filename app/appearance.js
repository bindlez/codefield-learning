const button = document.createElement('button');
button.type = 'button';
button.className = 'offline-link';
button.textContent = 'Text size';
button.setAttribute('aria-label', 'Change editor text size');
let size = 14;
try { size = Math.min(22, Math.max(12, Number(localStorage.getItem('codefield.editor.size')) || 14)); } catch {}
const narrow = window.matchMedia('(max-width: 759px)');
function apply() {
  // Phones keep code at 16px to avoid focus zoom, so report the size that is
  // actually rendered rather than a preference the layout cannot honour.
  if (narrow.matches) size = Math.max(16, size);
  document.documentElement.style.setProperty('--editor-font-size', size + 'px');
  button.title = 'Editor text size ' + size + 'px. Click to change.';
  button.setAttribute('aria-label', 'Editor text size, currently ' + size + ' pixels. Click to change.');
}
button.onclick = () => {
  size = size >= 22 ? (narrow.matches ? 16 : 12) : size + 2;
  try { localStorage.setItem('codefield.editor.size', String(size)); } catch {}
  apply();
};
narrow.addEventListener('change', apply);
document.querySelector('.top')?.append(button);
apply();
