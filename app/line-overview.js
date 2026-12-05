import {expressionPreview} from '../src/method-preview.js';
import {transformationChart} from './value-charts.js';

export function lineOverview(editor, language, inferred, observation) {
  const source = editor.getValue(), caret = editor.getCaret();
  const end = source.indexOf('\n', caret);
  const limit = end < 0 ? source.length : end;
  const start = source.lastIndexOf('\n', Math.max(-1,caret-1)) + 1;
  const line = source.slice(start,limit);
  const identifiers = new Set(line.match(/[A-Za-z_$][\w$]*/g) || []);
  const preview = expressionPreview(source,limit,language,observation);
  const relevant = inferred.filter(([name]) => identifiers.has(name));
  if (!preview && !relevant.length) return null;
  const card = document.createElement('section');
  card.className = 'cf-line-overview';
  const heading = document.createElement('strong');
  heading.textContent = 'Line ' + (source.slice(0,caret).split('\n').length);
  const code = document.createElement('code');code.textContent = line.trim();
  card.append(heading,code);
  if (preview) {
    const values = document.createElement('div');values.className = 'cf-preview-pair';
    const cells=preview.before===undefined?[['Value',preview.after]]:[['Before',preview.before],['After',preview.after]];
    for (const [label,value] of cells) {
      const cell=document.createElement('div'),caption=document.createElement('small'),data=document.createElement('code');
      caption.textContent=label;data.textContent=JSON.stringify(value);cell.append(caption,data);values.append(cell);
    }
    const note=document.createElement('small');note.textContent=preview.label;
    card.append(values,note);
    const chart=preview.before===undefined?null:transformationChart(preview.before,preview.after);
    if(chart)card.append(chart);
  } else {
    const names=document.createElement('div');names.className='insights-items';
    for(const [name,type] of relevant){
      const item=document.createElement('button');item.type='button';item.textContent=name+' · '+type;item.title='Explore inferred type';item.onclick=()=>editor.exploreValue?.(name);names.append(item);
    }
    card.append(names);
  }
  return card;
}
