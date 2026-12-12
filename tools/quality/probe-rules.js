// Rules shared by the browser probe and its unit tests.
//
// A pane may own a scrollbar when it sits directly in a named split-pane
// parent. The browser probe still walks higher ancestors: if that parent sits
// inside another scroller, the surface fails.

export const PANE_SCROLL_EDGES = [
  { children: ['statement', 'workbench'], parent: 'problem-grid' },
  { children: ['problem-list'], parent: 'practice-page' },
  // The Learn checkpoint insights panel is a separate pane. Its CSS gives it
  // one scrollbar so the last part of a narrow desktop run stays reachable.
  { children: ['insights-panel'], parent: 'lesson-main' },
  // The mobile multiplayer room strip is a bounded form. Its 46dvh max-height
  // and overflow keep the room controls compact above the problem workspace.
  { children: ['battle-body'], parent: 'practice-page' }
];

// This exact function is serialized into the page, so the tested matcher and
// the runtime matcher cannot drift apart.
export function paneEdgeMatches(edges, childClasses, parentClasses) {
  const children = new Set(childClasses);
  const parents = new Set(parentClasses);
  return edges.some(edge =>
    edge.children.some(name => children.has(name)) && parents.has(edge.parent)
  );
}

export function isPaneScrollEdge(childClasses = [], parentClasses = []) {
  return paneEdgeMatches(PANE_SCROLL_EDGES, childClasses, parentClasses);
}

// A first-run failure is a real failure. The second attempt exists only to
// collect a stable error or output, never to turn the check into a pass.
export function settleRunCheck(firstPass, retryPass) {
  if (firstPass === true) {
    return { pass: true, attempts: 1, firstAttemptPass: true, retried: false };
  }
  return {
    pass: false,
    attempts: 2,
    firstAttemptPass: false,
    retried: true,
    retryPassed: retryPass === true
  };
}
