let rubyIndex;
export function loadRubyOfficialIndex(){
  rubyIndex??=fetch(new URL('./ruby-official-docs.json',import.meta.url)).then(response=>{
    if(!response.ok)throw Error('Reference unavailable');
    return response.json();
  }).catch(()=>{rubyIndex=null;return {};});
  return rubyIndex;
}
export async function officialGuide(language,type,name,owner){
  if(language!=='ruby')return null;
  const index=await loadRubyOfficialIndex();
  for(const key of [(owner || type)+'#'+name,type+'#'+name,'Enumerable#'+name,'Object#'+name,'Kernel#'+name]){
    const reference=index[key];
    if(reference)return {...reference,owner:reference.owner||key.split('#')[0]};
  }
  return null;
}
