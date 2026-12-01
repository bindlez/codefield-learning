export function problemBench(host, href, title) {
  let frame = host.querySelector('iframe');
  const url = new URL(href, location.href);
  url.searchParams.set('view', 'lesson');
  if (frame && frame.src === url.href) return;
  frame = document.createElement('iframe');
  frame.className = 'lesson-bench';
  frame.title = title + ' coding workspace';
  frame.src = url.href;
  host.replaceChildren(frame);
}
