// Shared Rust Atlas routes.
//
// Keeping these in one small module avoids three slightly different URLs and
// gives the navigation wiring one place to test.

export const RUST_ATLAS_DOC = 'codefield://atlas';
export const RUST_ATLAS_HREF = './language-reference.html?' + new URLSearchParams({
  language: 'rust',
  doc: RUST_ATLAS_DOC
});
export const RUST_ATLAS_COURSE_HREF = './learn.html?' + new URLSearchParams({
  lesson: 'rsd-01-cargo',
  language: 'rust'
});

export function showRustAtlasFor(track) {
  return track?.language === 'rust';
}

export function applyRustAtlasVisibility(link, track) {
  if (!link) return false;
  const show = showRustAtlasFor(track);
  link.hidden = !show;
  link.style.display = show ? 'inline-flex' : 'none';
  return show;
}
