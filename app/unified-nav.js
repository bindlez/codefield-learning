(() => {
  const header = document.querySelector('body > header');
  if (!header) return;
  const old = header.querySelector('nav');
  const nav = document.createElement('nav');
  nav.className = 'unified-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  const path = location.pathname.split('/').pop();
  const groups = [
    ['Playground', './index.html', ['index.html']],
    ['Learn', './learn-v2.html', ['learn-v2.html', 'learn.html', 'first-problem.html', 'beginner.html', 'learning-paths.html']],
    ['Problems', './problem-trails.html?browse=1', ['problem-trails.html', 'practice.html', 'problems-v2.html']],
    ['Explore', './visualization.html', ['visualization.html', 'skill-explorer.html', 'algorithm.html', 'documentation-lab.html']],
    ['Voice', './voice.html', ['voice.html']]
  ];
  for (const [name, href, pages] of groups) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = name;
    if (pages.includes(path)) link.setAttribute('aria-current', 'page');
    nav.append(link);
  }
  const more = document.createElement('details');
  more.className = 'unified-more';
  const summary = document.createElement('summary');
  summary.textContent = 'More';
  more.append(summary);
  const menu = document.createElement('div');
  const destinations = [
    ['Original challenges', './original-track.html'], ['Problem Maker', './problem-maker.html'], ['Programs', './problem-trails.html'], ['Skill paths', './learning-paths.html'],
    ['Beginner', './beginner.html'], ['Lessons', './learn.html'],
    ['Documentation lab', './documentation-lab.html'], ['Skills explorer', './skill-explorer.html'],
    ['Algorithm Studio', './algorithm.html'], ['Projects', './projects.html'],
    ['Multiplayer', './practice.html#battle'], ['Classic practice', './practice.html']
  ];
  for (const [name, href] of destinations) {
    const link = document.createElement('a'); link.href = href; link.textContent = name; menu.append(link);
  }
  more.append(menu); nav.append(more);
  if (old) old.replaceWith(nav); else header.append(nav);
  document.addEventListener('click', event => { if (!more.contains(event.target)) more.open = false; });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && more.open) { more.open = false; summary.focus(); } });
})();
