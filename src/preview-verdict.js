// Ignore only terminal line endings, which vary between compiler services.
export function previewVerdict(estimate,result){
  if(!estimate)return 'result';
  if(!result.ok)return 'failed';
  const clean=text=>String(text ?? '').replace(/\r\n/g,'\n').replace(/\n+$/,'');
  return clean(estimate.output)===clean(result.output) ? 'confirmed' : 'changed';
}
