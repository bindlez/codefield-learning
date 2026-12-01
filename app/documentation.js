// Official references are loaded only when a learner requests a method.
export function documentationUrl(language, type, method, owner) {
  if(language==='c')return 'https://www.gnu.org/software/libc/manual/html_node/String-and-Array-Utilities.html';
  if(language==='go')return ['strings','slices','maps','fmt','strconv','sort'].includes(type)?'https://pkg.go.dev/'+type+'#'+encodeURIComponent(method):'https://go.dev/doc/';
  if(language==='elixir')return ['Enum','String','Map','MapSet','List','Tuple','IO','Integer'].includes(type)?'https://hexdocs.pm/elixir/'+type+'.html':'https://hexdocs.pm/elixir/';
  if (language === 'python') {
    const target={String:'str',Array:'list',Hash:'dict',Set:'set'}[type];
    return target ? 'https://docs.python.org/3/library/stdtypes.html#'+target+'.'+encodeURIComponent(method) : 'https://docs.python.org/3/';
  }
  if (language === 'csharp') return 'https://learn.microsoft.com/en-us/dotnet/csharp/';
  if (language === 'java') return 'https://docs.oracle.com/en/java/javase/';
  if (language === 'crystal') return 'https://crystal-lang.org/api/';
  if (language === 'ruby') {
    const klass = /^[A-Z]\w*(?:::[A-Z]\w*)*$/.test(owner || type || '') ? (owner || type).replaceAll('::', '/') : null;
    if (!klass) return 'https://docs.ruby-lang.org/en/4.0/';
    const anchor = [...method].map(c => /[A-Za-z0-9_]/.test(c) ? c : `-${c.codePointAt(0).toString(16).toUpperCase()}`).join('');
    return `https://docs.ruby-lang.org/en/4.0/${klass}.html#method-i-${anchor}`;
  }
  if (language === 'rust') {
    const page = {Vec:'vec/struct.Vec',String:'string/struct.String',Iterator:'iter/trait.Iterator',Array:'primitive.slice',HashSet:'collections/struct.HashSet','&str':'primitive.str'}[type];
    return page ? `https://doc.rust-lang.org/std/${page}.html#method.${encodeURIComponent(method)}` : 'https://doc.rust-lang.org/std/';
  }
  if (language === 'cpp') {
    const page = type === 'CppVector' ? 'container/vector' : type === 'CppString' ? 'string/basic_string' : null;
    return page ? `https://en.cppreference.com/w/cpp/${page}/${encodeURIComponent(method)}` : 'https://en.cppreference.com/w/cpp/';
  }
  const page = {String:'String',Array:'Array',number:'Number',Number:'Number',Object:'Object'}[type];
  return page ? `https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/${page}/${encodeURIComponent(method)}` : 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference';
}
