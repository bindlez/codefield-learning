export function inkControls(container, read, change) {
  const api = window.codefieldPalette;
  if (!api) return () => {};
  container.innerHTML = '<summary>Workspace colors</summary><label>Find color <input type="search" placeholder="Panel, chart, text or hex"></label><label>Color <select></select></label><label>RGB <input type="color"></label><label>Opacity <input type="range" min="0" max="255"></label><output></output><button type="button">Reset color</button>';
  const [search, rgb, alpha] = container.querySelectorAll('input');
  const list = container.querySelector('select'), output = container.querySelector('output');
  function sync() {
    const key = list.value, palette = read();
    rgb.disabled = alpha.disabled = !key;
    if (!key) { output.textContent = 'No matching colors'; return; }
    const value = palette.inks[key] || api.base(key, palette.mode);
    rgb.value = value.slice(0, 7);
    alpha.value = parseInt(value.slice(7) || 'ff', 16);
    output.textContent = value;
  }
  function filter() {
    const query = search.value.trim().toLowerCase();
    list.replaceChildren(...Object.entries(api.colors).filter(([key, name]) => (name + ' #' + key).toLowerCase().includes(query)).map(([key, name]) => new Option(name + ' · #' + key, key)));
    sync();
  }
  search.oninput = filter;
  const pick = document.createElement('button');
  pick.type = 'button';
  pick.textContent = 'Pick from page';
  pick.onclick = () => {
    const controller = new AbortController();
    const options = {capture:true, signal:controller.signal};
    const finish = () => {controller.abort(); pick.textContent='Pick from page';};
    pick.textContent = 'Select an element · Esc to cancel';
    document.addEventListener('keydown', event => {if(event.key==='Escape')finish();}, options);
    document.addEventListener('click', event => {
      event.preventDefault();event.stopImmediatePropagation();finish();
      const palette=read(), values=new Set();
      const toHex = css => {
        const parts = css.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/);
        if(!parts || parts[4]==='0')return '';
        return '#'+parts.slice(1,4).map(n=>Number(n).toString(16).padStart(2,'0')).join('')+(parts[4]?Math.round(Number(parts[4])*255).toString(16).padStart(2,'0'):'');
      };
      const style=getComputedStyle(event.target);
      for(const prop of ['backgroundColor','color','borderTopColor'])values.add(toHex(style[prop]));
      const matches=Object.entries(api.colors).filter(([key])=>values.has((palette.inks[key] || api.base(key,palette.mode)).toLowerCase()));
      if(matches.length){
        search.value='';list.replaceChildren(...matches.map(([key,label])=>new Option(label+' · #'+key,key)));sync();
      }else output.textContent='Use the editor swatches or search by color.';
    },options);
  };
  container.querySelector('summary').after(pick);
  list.onchange = sync;
  rgb.oninput = alpha.oninput = () => {
    change(list.value, rgb.value + (Number(alpha.value) === 255 ? '' : Number(alpha.value).toString(16).padStart(2, '0')));
    sync();
  };
  container.lastElementChild.onclick = () => { if (list.value) change(list.value, null); sync(); };
  filter();
  return sync;
}
