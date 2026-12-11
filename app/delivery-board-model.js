// Delivery Pulse: a small, pure score model for the living delivery board.
//
// Completion is weighted by card impact and category weight. Proof debt is
// separate: it is the impact weight of cards that are implemented but still
// need a named proof. The model never mutates its inputs, so the page and
// tests can share it.

export const STATUS = {
  done: { label: 'Done', factor: 1 },
  verify: { label: 'Verify', factor: 0.6 },
  queued: { label: 'Open', factor: 0 },
  blocked: { label: 'Blocked', factor: 0 }
};

export function statusMeta(status) {
  return STATUS[status] || STATUS.queued;
}

export function statusFactor(status) {
  return statusMeta(status).factor;
}

export function scoreBoard(categoryList, cardList) {
  const categoryWeight = categoryList.reduce((sum, category) => sum + category.weight, 0);
  const totalCardWeight = cardList.reduce((sum, card) => sum + card.weight, 0);
  const categoryRows = categoryList.map(category => {
    const cards = cardList.filter(card => card.category === category.id);
    const possible = cards.reduce((sum, card) => sum + card.weight, 0);
    const earned = cards.reduce((sum, card) => sum + card.weight * statusFactor(card.status), 0);
    return {
      ...category,
      cards,
      possible,
      earned,
      score: possible ? (earned / possible) * 100 : 0,
      done: cards.filter(card => card.status === 'done').length,
      verify: cards.filter(card => card.status === 'verify').length,
      open: cards.filter(card => card.status !== 'done' && card.status !== 'verify').length
    };
  });
  const score = categoryWeight ? categoryRows.reduce((sum, category) => sum + category.weight * category.score, 0) / categoryWeight : 0;
  const verifyCards = cardList.filter(card => card.status === 'verify');
  const proofDebt = verifyCards.reduce((sum, card) => sum + card.weight, 0);
  const byId = new Map(cardList.map(card => [card.id, card]));
  const ranked = cardList
    .filter(card => card.status !== 'done')
    .map(card => {
      const category = categoryList.find(item => item.id === card.category);
      const factor = statusFactor(card.status);
      const blockedBy = (card.depends || []).filter(id => byId.get(id)?.status !== 'done');
      return {
        ...card,
        categoryLabel: category?.label || card.category,
        categoryWeight: category?.weight || 0,
        blockedBy,
        ready: blockedBy.length === 0,
        impact: card.weight * (1 - factor) * (category?.weight || 1)
      };
    });
  // A release blocker is only a useful move when its prerequisites are shown
  // first. Collect that chain in post-order, then fill the rest of the list
  // with ready work ranked by impact.
  const chainIds = [];
  const seen = new Set();
  const addChain = id => {
    const card = byId.get(id);
    if (!card || card.status === 'done' || seen.has(id)) return;
    for (const dependency of card.depends || []) addChain(dependency);
    seen.add(id);
    chainIds.push(id);
  };
  for (const card of ranked.filter(item => item.release)) addChain(card.id);
  const byRank = new Map(ranked.map(card => [card.id, card]));
  const chain = chainIds.map(id => byRank.get(id)).filter(Boolean);
  const rest = ranked
    .filter(card => !seen.has(card.id))
    .sort((a, b) => Number(b.ready) - Number(a.ready) || b.impact - a.impact || b.weight - a.weight || a.id.localeCompare(b.id));
  const criticalPath = [...chain, ...rest].slice(0, 8);
  return {
    score,
    pointsLeft: Math.max(0, 100 - score),
    proofDebt,
    proofDebtCards: verifyCards.length,
    totalCardWeight,
    categoryWeight,
    categories: categoryRows,
    criticalPath,
    done: cardList.filter(card => card.status === 'done').length,
    verify: verifyCards.length,
    open: cardList.filter(card => card.status !== 'done' && card.status !== 'verify').length,
    total: cardList.length
  };
}

export function formatScore(value) {
  return Number.isFinite(value) ? value.toFixed(1) : '0.0';
}

export function statusLabel(status) {
  return statusMeta(status).label;
}
