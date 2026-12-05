import {inkControls} from './ink-controls.js';
const activeKey = 'codefield.editor.appearance';
const libraryKey = activeKey + '.library';
const midnight = {
  background:'#111827', foreground:'#e5ecf8', keyword:'#c7a4ff', string:'#a7d9a4',
  number:'#f4c481', symbol:'#ffb6df', comment:'#91a2b9', method:'#8bd9ff', type:'#7fd1c8',
  function:'#a5c8ff', property:'#c9d6e8', constant:'#f0b7ff', identifier:'#e5ecf8',
  operator:'#c9b6f2', punctuation:'#8fa3bd', gutter:'#151c29',
  methodString:'#70e6dd', methodArray:'#8ebfff', methodHash:'#ff9ee0',
  methodInteger:'#ffd38a', methodEnumerator:'#cbb0ff', methodGeneric:'#8bd9ff',
  lineNumbers:'#99a9c2', caret:'#ffffff', selection:'#45649a', size:14
};
const presets = {
  midnight, forest:{...midnight, background:'#10221d', foreground:'#e1f5e9', gutter:'#152d25', keyword:'#dfa9ea',
    type:'#8ce0bc', function:'#a9d9ff', property:'#cfe9dd', constant:'#f0b7ff', identifier:'#e1f5e9', operator:'#c3b4ea', punctuation:'#89a99c'},
  light:{...midnight,background:'#f7f8fa',foreground:'#172133',keyword:'#6434a6',string:'#236b36',
    number:'#915300',symbol:'#8a3b62',comment:'#546679',method:'#20558a',type:'#0f6f66',function:'#1d4fa8',
    property:'#3b4a5f',constant:'#7a2f9a',identifier:'#172133',operator:'#5a3b8a',punctuation:'#5b6b7d',
    methodString:'#0f6f66',methodArray:'#1d4fa8',methodHash:'#7a2f9a',methodInteger:'#8a4b00',methodEnumerator:'#5a3b8a',methodGeneric:'#20558a',
    gutter:'#e6ebf0',lineNumbers:'#515e71',caret:'#111111',selection:'#98bdf2'}
};
const colors = Object.keys(midnight).filter(key=>key!=='size');
// Reading order, not alphabetical: syntax first, then the data/call map, then
// the surfaces a colour sits on.
const groups = [
  ['Syntax', ['keyword','string','number','comment']],
  ['Data types', ['type','constant','symbol']],
  ['Method types', ['method','methodString','methodArray','methodHash','methodInteger','methodEnumerator','methodGeneric']],
  ['Calls & fields', ['function','property']],
  ['Structure', ['identifier','operator','punctuation']],
  ['Editor', ['background','foreground','gutter','lineNumbers','caret','selection']]
];
const names = {keyword:'Keyword',string:'String',number:'Number',comment:'Comment',method:'Any method',type:'Data type',function:'Function call',property:'Field',constant:'Constant',identifier:'Variable',operator:'Operator',punctuation:'Punctuation',background:'Background',foreground:'Foreground text',gutter:'Gutter',lineNumbers:'Line numbers',caret:'Caret',selection:'Selection',symbol:'Symbol',methodString:'String method',methodArray:'Array method',methodHash:'Hash method',methodInteger:'Integer method',methodEnumerator:'Enumerator method',methodGeneric:'Other method'};
const hex = /^#[0-9a-f]{6}$/i;
function normalize(data, strict=false) {
  if(!data || typeof data!=='object')throw Error('Invalid theme.');
  const theme=Object.hasOwn(presets,data.theme)?data.theme:'custom';
  const result={...(presets[theme] || midnight),theme};
  for(const key of colors){
    if(typeof data[key]==='string' && hex.test(data[key]))result[key]=data[key];
    else if(strict)throw Error('Invalid color in theme.');
  }
  if(Number.isInteger(data.size) && data.size>=12 && data.size<=22)result.size=data.size;
  else if(strict)throw Error('Invalid text size.');
  result.mode=data.mode==='light' || (!data.mode && theme==='light')?'light':'dark';
  result.inks={};
  for(const [key,value] of Object.entries(data.inks || {})){
    if(/^(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(key) && typeof value==='string' && /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(value))result.inks[key]=value;
    else if(strict)throw Error('Invalid workspace color.');
  }
  return result;
}
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}}
// Paint the saved palette on every route at load, not only once the
// Appearance panel has been opened. The same colours then reach the editor,
// inline code and the tutor from the first frame.
export function applySavedPalette(){
  const palette=normalize(read(activeKey,{theme:'midnight'}));
  const root=document.documentElement;
  for(const key of colors)root.style.setProperty('--editor-'+key,palette[key]);
  root.style.setProperty('--editor-font-size',palette.size+'px');
  root.dataset.editorTheme=palette.theme;
  root.dataset.editorMode=palette.mode;
  window.codefieldPalette?.apply?.(palette);
}
function library(){const rows=read(libraryKey,[]);return Array.isArray(rows)?rows.filter(row=>typeof row?.name==='string' && row.palette):[];}
export function themeEditor(host){
  let palette=normalize(read(activeKey,{theme:'midnight'}));
  function paint(){
    // Tokens are painted from the root so the same colour reaches inline code,
    // docs and the tutor, not just this one editor.
    const root=document.documentElement;
    for(const key of colors)root.style.setProperty('--editor-'+key,palette[key]);
    root.style.setProperty('--editor-font-size',palette.size+'px');
    root.dataset.editorTheme=palette.theme;
    root.dataset.editorMode=palette.mode;
    window.codefieldPalette?.apply(palette);
    const area=host.querySelector('.code-editor');
    if(!area)return;
    area.dataset.editorTheme=palette.theme;
    for(const key of colors)area.style.setProperty('--editor-'+key,palette[key]);
    area.style.setProperty('--editor-font-size',palette.size+'px');
  }
  paint();
  function render(body){
    body.replaceChildren();
    const form=document.createElement('div');form.className='insights-appearance theme-studio';
    form.innerHTML='<label>Palette <select data-presets><option value="midnight">Midnight</option><option value="forest">Forest</option><option value="light">Light</option><option value="custom" disabled>Custom</option></select></label><label>Workspace <select data-mode><option value="dark">Dark</option><option value="light">Light</option></select></label><label>Text size <input type="range" min="12" max="22"><output></output></label><div class="code-color-groups"></div><pre class="code-color-preview" aria-label="Live code colour preview"></pre><details class="workspace-inks"></details><fieldset><legend>My themes</legend><input aria-label="Theme name" maxlength="60" placeholder="Theme name"><button type="button" data-save>Save</button><select aria-label="Saved themes"></select><button type="button" data-load>Load</button><button type="button" data-delete>Delete</button><button type="button" data-export>Export current</button><button type="button" data-import>Import…</button><input type="file" accept=".json,application/json" hidden></fieldset><small role="status"></small>';
    body.append(form);
    const q=s=>form.querySelector(s), preset=q('[data-presets]'), size=q('[type=range]'),name=q('[maxlength]'),list=q('[aria-label="Saved themes"]'),status=q('[role=status]');
    const message=text=>status.textContent=text;
    function persist(){paint();try{localStorage.setItem(activeKey,JSON.stringify(palette));}catch{message('Browser storage is unavailable. Export to keep your theme.');}}
    const mode=q('[data-mode]');
    const syncInks=inkControls(q('.workspace-inks'),()=>palette,(key,value)=>{
      if(value)palette.inks[key]=value;else delete palette.inks[key];
      palette.theme='custom';preset.value='custom';persist();
    });
    mode.onchange=()=>{palette.mode=mode.value;palette.theme='custom';persist();sync();};
    function sync(){
      mode.value=palette.mode;syncInks();
      const floor=window.matchMedia('(max-width: 759px)').matches?16:12;
      if(palette.size<floor){palette.size=floor;paint();}
      size.min=String(floor);
      preset.value=palette.theme;size.value=palette.size;q('output').textContent=palette.size+' px';
      for(const field of form.querySelectorAll('[data-color]'))field.value=palette[field.dataset.color];
    }
    function refresh(selected){
      list.replaceChildren(new Option('Choose a saved theme',''));
      for(const row of library())list.add(new Option(row.name,row.name));
      list.value=selected || '';
    }
    const groupHost=q('.code-color-groups');
    for(const [group,keys] of groups){
      const box=document.createElement('fieldset');box.className='code-colors';
      const legend=document.createElement('legend');legend.textContent=group;
      box.append(legend);
      for(const key of keys){
        const label=document.createElement('label'),input=document.createElement('input');
        input.type='color';input.dataset.color=key;input.setAttribute('aria-label',names[key]||key);
        const text=document.createElement('span');text.textContent=names[key]||key;
        label.append(input,text);
        box.append(label);
        input.oninput=()=>{palette[key]=input.value;palette.theme='custom';preset.value='custom';persist();};
      }
      groupHost.append(box);
    }
    const preview=q('.code-color-preview');
    preview.innerHTML='<span class="p-comment"># a visual map of the code</span>\n' +
      '<span class="p-keyword">const</span> <span class="p-identifier">total</span> <span class="p-operator">=</span> <span class="p-number">42</span>\n' +
      '<span class="p-keyword">const</span> <span class="p-identifier">items</span> <span class="p-operator">=</span> <span class="p-type">Array</span><span class="p-punctuation">.</span><span class="p-function">from</span><span class="p-punctuation">(</span><span class="p-property">list</span><span class="p-punctuation">)</span>\n' +
      '<span class="p-identifier">name</span><span class="p-punctuation">.</span><span class="p-method">upcase</span> <span class="p-operator">+</span> <span class="p-identifier">items</span><span class="p-punctuation">.</span><span class="p-method">first</span> <span class="p-operator">+</span> <span class="p-constant">MAX_SIZE</span> <span class="p-comment">// stays in this colour everywhere</span>';
    preset.onchange=()=>{palette=normalize({...presets[preset.value],theme:preset.value,size:palette.size});persist();sync();};
    size.oninput=()=>{palette.size=Number(size.value);q('output').textContent=size.value+' px';persist();};
    q('[data-save]').onclick=()=>{
      const title=name.value.trim();if(!title){message('Enter a theme name.');name.focus();return;}
      const rows=library();const index=rows.findIndex(row=>row.name===title);
      if(index>=0 && !confirm('Replace saved theme “'+title+'”?'))return;
      if(index>=0)rows.splice(index,1);
      rows.push({name:title,palette});
      try{localStorage.setItem(libraryKey,JSON.stringify(rows));refresh(title);message('Saved '+title+'.');}catch{message('Could not save. Export a copy instead.');}
    };
    q('[data-load]').onclick=()=>{const row=library().find(row=>row.name===list.value);if(!row){message('Choose a saved theme.');return;}palette=normalize(row.palette);name.value=row.name;persist();sync();message('Loaded '+row.name+'.');};
    q('[data-delete]').onclick=()=>{if(!list.value || !confirm('Delete saved theme “'+list.value+'”?'))return;try{localStorage.setItem(libraryKey,JSON.stringify(library().filter(row=>row.name!==list.value)));refresh();message('Deleted saved copy.');}catch{message('Could not delete the saved copy.');}};
    q('[data-export]').onclick=()=>{const title=name.value.trim() || 'Codefield theme';const file=new Blob([JSON.stringify({format:'codefield-theme',version:1,name:title,palette},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=title.replace(/[^\w -]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
    const upload=q('[type=file]');q('[data-import]').onclick=()=>upload.click();
    upload.onchange=async()=>{const file=upload.files[0];if(!file)return;try{if(file.size>131072)throw Error('Theme file exceeds 128 KB.');const data=JSON.parse(await file.text());if(data.format!=='codefield-theme'||data.version!==1)throw Error('Unsupported theme format.');palette=normalize(data.palette,true);name.value=String(data.name || 'Imported theme').slice(0,60);list.value='';persist();sync();message('Imported. Choose Save to keep a named copy.');}catch(error){message(error.message);}finally{upload.value='';}};
    refresh();sync();
  }
  return {render};
}
