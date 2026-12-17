export function rowHeight(ratios, width, gap) {
  return (width - gap * (ratios.length - 1)) / ratios.reduce((sum, ratio) => sum + ratio, 0);
}

export function arrangeRows(ratios, width, target, gap) {
  const best = [{ cost: 0, from: 0 }];
  for (let end = 1; end <= ratios.length; end += 1) {
    best[end] = { cost: Infinity, from: end - 1 };
    for (let start = end - 1; start >= 0; start -= 1) {
      const height = rowHeight(ratios.slice(start, end), width, gap);
      if (height < target * 0.4 && start < end - 1) break;
      const isShortLastRow = end === ratios.length && height > target;
      const cost = best[start].cost + (isShortLastRow ? 0 : Math.log(height / target) ** 2);
      if (cost < best[end].cost) best[end] = { cost, from: start };
    }
  }

  const rows = [];
  for (let end = ratios.length; end > 0; end = best[end].from) {
    const start = best[end].from;
    const height = rowHeight(ratios.slice(start, end), width, gap);
    rows.unshift({ start, end, height: end === ratios.length ? Math.min(height, target) : height });
  }
  return rows;
}
