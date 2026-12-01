// Go package functions take a value as an argument. Each example is explicit
// about additional arguments and whether the result must be assigned.
const catalog={
  string:[
    ['Length','len($)','Counts bytes in the string.','https://pkg.go.dev/builtin#len','length'],
    ['Uppercase','strings.ToUpper($)','Returns an uppercase copy.','https://pkg.go.dev/strings#ToUpper','upper'],
    ['Lowercase','strings.ToLower($)','Returns a lowercase copy.','https://pkg.go.dev/strings#ToLower','lower'],
    ['Trim whitespace','strings.TrimSpace($)','Returns a copy without surrounding whitespace.','https://pkg.go.dev/strings#TrimSpace','trim'],
    ['Split','strings.Split($, ",")','Splits around commas into a slice.','https://pkg.go.dev/strings#Split','split'],
    ['Contains','strings.Contains($, "a")','Checks whether the string contains a substring.','https://pkg.go.dev/strings#Contains','contains'],
    ['Fields','strings.Fields($)','Splits text around whitespace.','https://pkg.go.dev/strings#Fields','fields']
  ],
  slice:[
    ['Length','len($)','Counts elements.','https://pkg.go.dev/builtin#len','length'],
    ['Capacity','cap($)','Reports the available capacity of the slice.','https://pkg.go.dev/builtin#cap'],
    ['Clone','slices.Clone($)','Creates a shallow copy of the slice.','https://pkg.go.dev/slices#Clone','clone'],
    ['Reverse in place','slices.Reverse($)','Reverses the slice in place and returns no value.','https://pkg.go.dev/slices#Reverse','reverse'],
    ['First element','$[0]','Reads the first element. The slice must contain an element.','https://go.dev/ref/spec#Index_expressions']
  ],
  map:[
    ['Length','len($)','Counts key-value entries.','https://pkg.go.dev/builtin#len','length'],
    ['Clone','maps.Clone($)','Creates a shallow copy of the map.','https://pkg.go.dev/maps#Clone'],
    ['Clear','clear($)','Removes all entries from the existing map.','https://pkg.go.dev/builtin#clear']
  ],
  number:[
    ['Double','$ * 2','Multiplies the value by two.','https://go.dev/ref/spec#Arithmetic_operators','double'],
    ['Compare','$ > 0','Checks whether the value is positive.','https://go.dev/ref/spec#Comparison_operators','positive']
  ]
};
export function goOperations(type,name){
  const group=/^string$/i.test(type)?'string':/^\[\]/.test(type)||type==='Array'?'slice':/^map\[/.test(type)?'map':/^(?:u?int\d*|float\d*)$/.test(type)?'number':null;
  if(!group)return [];
  return catalog[group].map(([label,code,description,url,preview])=>({label,code:code.replaceAll('$',name),description,url,preview}));
}
export function goOperationPreview(source,name,kind){
  if(!kind || source.length>10000)return null;
  const lines=source.split('\n').filter(line=>line.trim() && !/^\s*\/\//.test(line));
  if(lines.length!==1)return null;
  const assignment=/^\s*([A-Za-z_]\w*)\s*:=\s*(.+?)\s*$/.exec(lines[0]);
  if(!assignment || assignment[1]!==name)return null;
  const literal=assignment[2];let value;
  if(/^"[\x20-\x21\x23-\x5b\x5d-\x7e]*"$/.test(literal))value=literal.slice(1,-1);
  else if(/^\d{1,8}$/.test(literal))value=Number(literal);
  else if(/^\[\]int\{(?:\s*\d+\s*,?)*\}$/.test(literal))value=literal.slice(6,-1).split(',').map(x=>x.trim()).filter(Boolean).map(Number);
  else return null;
  let after;
  if(kind==='length' && (typeof value==='string'||Array.isArray(value)))after=value.length;
  else if(kind==='upper' && typeof value==='string')after=value.toUpperCase();
  else if(kind==='lower' && typeof value==='string')after=value.toLowerCase();
  else if(kind==='trim' && typeof value==='string')after=value.trim();
  else if(kind==='split' && typeof value==='string')after=value.split(',');
  else if(kind==='contains' && typeof value==='string')after=value.includes('a');
  else if(kind==='fields' && typeof value==='string')after=value.trim()?value.trim().split(/\s+/):[];
  else if(kind==='clone' && Array.isArray(value))after=[...value];
  else if(kind==='reverse' && Array.isArray(value))after=[...value].reverse();
  else if(kind==='double' && typeof value==='number' && value*2<=2147483647)after=value*2;
  else if(kind==='positive' && typeof value==='number')after=value>0;
  if(after===undefined)return null;
  return {before:value,after,label:kind==='reverse'?'Predicted from literal · changes the slice':'Predicted from literal'};
}

export function nextGoOperations(value,expression){
  const type=typeof value==='string'?'string':Array.isArray(value)?'[]string':typeof value==='number'?'int':'';
  return goOperations(type,expression).filter(item=>item.preview && !['clone','reverse'].includes(item.preview));
}
export function applyGoOperation(value,kind){
  if(typeof value==='string' && /[^\x20-\x7e]/.test(value))return null;
  if(kind==='length' && (typeof value==='string'||Array.isArray(value)))return value.length;
  if(kind==='upper' && typeof value==='string')return value.toUpperCase();
  if(kind==='lower' && typeof value==='string')return value.toLowerCase();
  if(kind==='trim' && typeof value==='string')return value.trim();
  if(kind==='split' && typeof value==='string')return value.split(',');
  if(kind==='contains' && typeof value==='string')return value.includes('a');
  if(kind==='fields' && typeof value==='string')return value.trim()?value.trim().split(/\s+/):[];
  return null;
}

export function pythonLiteralPreview(source,name,method){
  const lines=source.split('\n').filter(line=>line.trim() && !/^\s*#/.test(line));
  if(lines.length!==1)return null;
  const assignment=/^\s*([A-Za-z_]\w*)\s*=\s*(.+?)\s*$/.exec(lines[0]);
  if(!assignment || assignment[1]!==name)return null;
  const value=assignment[2];
  if(!/^"[\x20-\x21\x23-\x5b\x5d-\x7e]*"$/.test(value))return null;
  const before=value.slice(1,-1);
  const after=({upper:()=>before.toUpperCase(),lower:()=>before.toLowerCase(),strip:()=>before.trim(),split:()=>before.trim()?before.trim().split(/\s+/):[]})[method]?.();
  return after===undefined?null:{before,after,label:'Predicted from literal'};
}
export function pythonNextOperations(value,expression){
  if(typeof value==='string')return [
    {label:'Uppercase',code:expression+'.upper()',preview:'upper'},
    {label:'Split words',code:expression+'.split()',preview:'fields'},
    {label:'Length',code:'len('+expression+')',preview:'length'}
  ];
  if(Array.isArray(value))return [{label:'Length',code:'len('+expression+')',preview:'length'}];
  return [];
}
