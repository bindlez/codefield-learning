import {debugSource} from '../src/debug-print.js';
import {parse} from '../src/vendor/acorn.js';
import {traceJavaScript} from '../src/javascript-trace.js';

// Practice uses the same source-aware probes as the LeetCode extension.
// Incomplete code is sent unchanged so the runner can report the syntax error.
export function instrumentPracticeJavaScript(source, structured = false) {
  source=debugSource('javascript',source);
  try {
    const traced=traceJavaScript(String(source),parse);
    const helper=`
const ${traced.probe} = (() => {
  let count=0;
  function show(value,depth=0) {
    if(typeof value==='string')return JSON.stringify(value.slice(0,120));
    if(value===null || typeof value!=='object')return String(value).slice(0,120);
    if(depth>1)return '…';
    if(value instanceof Map || value instanceof Set) {
      const entries=[];
      for(const entry of value){entries.push(entry);if(entries.length===8)break;}
      return (value instanceof Map?'Map':'Set')+' ('+value.size+') '+show(entries,depth+1);
    }
    const array=Array.isArray(value),parts=[];
    for(const key in value){
      if(!Object.hasOwn(value,key))continue;
      if(parts.length===8){parts.push('…');break;}
      const field=Object.getOwnPropertyDescriptor(value,key);
      parts.push((array?'':key+': ')+(Object.hasOwn(field,'value')?show(field.value,depth+1):'[accessor]'));
    }
    return (array?'[':'{')+parts.join(', ')+(array?']':'}');
  }
  function observe(line,event,reads,value) {
    if(count++>=120)return;
    const locals=[];
    for(const [name,read] of reads){try{const v=read();if(typeof v!=='function')locals.push(${structured ? '[name,show(v)]' : "name+' = '+show(v)"});}catch{}}
    const result=arguments.length===4?' → '+show(value):'';
    ${structured ? "if(arguments.length===4)locals.push([event==='condition'?'Condition':event==='iteration'?'Iteration':'Return',show(value)]);" : ''}
    console.log('[step '+line+'] '+${structured ? "JSON.stringify(Object.fromEntries(locals))" : "event+': '+locals.join(', ')+result"});
  }
  observe.result=(line,reads,value)=>{observe(line,'return',reads,value);return value;};
  observe.test=(line,reads,value)=>{observe(line,'condition',reads,Boolean(value));return value;};
  observe.wrap=(line,names,outer,callback)=>function(...args){
    const reads=[...(Array.isArray(outer)?outer:[]),...names.map((name,index)=>[name,()=>args[index]])];
    const value=callback.apply(this,args);
    observe(line,'iteration',reads,value);
    return value;
  };
  return observe;
})();
`;
    return {code:helper+traced.code};
  } catch {return {code:String(source)};}
}

export function instrumentJavaScript(code) {
  if (/[`]|\/\*/.test(String(code))) return {code:String(code), count:0};
  let count = 0;
  const lines = String(code).split('\n').map((line, index) => {
    // Restrict probes to simple, complete assignment expressions. Other code runs unchanged.
    const match = /^(\s*)(?:(const|let|var)\s+)?([A-Za-z_$][\w$]*)\s*=\s*([^;{}\x60]+);\s*$/.exec(line);
    if (!match || /\/\/|\/\*|\b(?:await|yield)\b|=>/.test(match[4])) return line;
    const [,indent,declaration,name,expression] = match;
    count++;
    return indent + (declaration ? declaration + ' ' : '') + name + ' = __codefieldTraceValue(' +
      (index + 1) + ', ' + JSON.stringify(name) + ', (' + expression + '));';
  });
  if (!count) return {code:String(code), count:0};
  const helper = `
let __codefieldTraceCount = 0;
function __codefieldTraceValue(line, name, value) {
  if (__codefieldTraceCount++ < 120) {
    let shown;
    try { shown = JSON.stringify(value); } catch { shown = '[unserializable]'; }
    console.log('[step ' + line + '] ' + name + ' = ' + (shown === undefined ? String(value) : shown));
  }
  return value;
}
`;
  return {code:helper + lines.join('\n'),count};
}

// Trace only frames belonging to the submitted solution. Bound output to keep
// tight loops from overwhelming the interface.
export function instrumentInterpreted(language, code, structured = false) {
  const source = JSON.stringify(String(code));
  if (language === 'python') return `import json as __cf_trace_json\nimport sys as __cf_sys\nimport itertools as __cf_itertools\n__cf_count = 0\ndef __cf_safe(value, depth=0):\n    if type(value) in (int,float,str,bool,type(None)): return repr(value)[:100]\n    if depth < 2 and type(value) in (list,tuple): return '[' + ', '.join(__cf_safe(v,depth+1) for v in value[:12]) + (', …' if len(value)>12 else '') + ']'\n    if depth < 2 and type(value) in (set,frozenset): return 'set(' + ', '.join(__cf_safe(v,depth+1) for v in __cf_itertools.islice(value,12)) + (', …' if len(value)>12 else '') + ')'\n    if depth < 2 and type(value) is dict: return '{' + ', '.join(__cf_safe(k,depth+1)+': '+__cf_safe(v,depth+1) for k,v in __cf_itertools.islice(value.items(),12)) + (', …' if len(value)>12 else '') + '}'\n    return '<'+type(value).__name__+'>'\ndef __cf_trace(frame, event, arg):\n    global __cf_count\n    if event in ('line', 'return') and frame.f_code.co_filename == '<codefield-solution>' and __cf_count < 120:\n        __cf_count += 1\n        values = {k: __cf_safe(v) for k,v in list(frame.f_locals.items())[:50] if not k.startswith('__')}\n        print('[line %s] %s%s' % (frame.f_lineno, ${structured ? '__cf_trace_json.dumps(dict(values, Return=__cf_safe(arg)) if event == "return" else values)' : 'values'}, (' → ' + __cf_safe(arg)) if event == 'return'${structured ? ' and False' : ''} else ''))\n    return __cf_trace\n__cf_sys.settrace(__cf_trace)\nexec(compile(${source}, '<codefield-solution>', 'exec'), globals())\n`;
  if (language === 'ruby') return `def __cf_safe(value, depth=0)\n  return value.inspect[0,100] if value.nil? || value.equal?(true) || value.equal?(false) || value.instance_of?(Integer) || value.instance_of?(Float) || value.instance_of?(String)\n  if depth < 2 && value.instance_of?(Array)\n    return '[' + value.first(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'\n  end\n  if depth < 2 && defined?(Set) && value.instance_of?(Set)\n    return 'Set[' + value.each.take(12).map { |v| __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + ']'\n  end\n  if depth < 2 && value.instance_of?(Hash)\n    return '{' + value.first(12).map { |k,v| __cf_safe(k,depth+1) + ' => ' + __cf_safe(v,depth+1) }.join(', ') + (value.length > 12 ? ', …' : '') + '}'\n  end\n  '<' + value.class.to_s + '>'\nend\n__cf_count = 0\n__cf_trace = TracePoint.new(:line, :return${structured ? ', :b_return' : ''}) do |event|\n  if event.path == '<codefield-solution>' && __cf_count < 120\n    __cf_count += 1\n    values = event.binding.local_variables.first(50).each_with_object({}) do |name, out|\n      out[name] = __cf_safe(event.binding.local_variable_get(name)) unless name.to_s.start_with?('__')\n    end\n    puts "[line #{event.lineno}] #{${structured ? 'JSON.generate(values)' : 'values'}}"\n  end\nend\n__cf_trace.enable\neval([${[...new TextEncoder().encode(String(code))].join(',')}].pack('C*').force_encoding('UTF-8'), TOPLEVEL_BINDING, '<codefield-solution>')\n`;
  return null;
}

export function instrumentRubyStructured(code) {
  const instrumented = instrumentInterpreted('ruby', code, true);
  const original = 'puts "[line #{event.lineno}] #{JSON.generate(values)}"';
  const replacement = `kind = event.event == :b_return ? 'Block result' : event.event == :return ? 'Method result' : nil
    result = kind ? __cf_safe(event.return_value) : nil
    record = {line: event.lineno, event: event.event == :b_return ? 'iteration' : event.event.to_s, kind: kind, variables: values.map { |name, value| {name: name.to_s, value: value} }}
    record[:result] = result if result
    puts "__CODEFIELD_STEP__" + JSON.generate(record)`;
  if (!instrumented.includes(original)) throw Error('Ruby instrumentation unavailable.');
  return 'require "json"\n' + instrumented.replace(original, replacement);
}

