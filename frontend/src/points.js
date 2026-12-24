/** 1 point, 2 points */
export const plural = (n) => `${n} ${n === 1 ? 'point' : 'points'}`

const EACH = {
  ordering: 'each in the right place',
  matching: 'each right pair',
}

/** What a question is worth, shown under it. */
export function worth({ type, points, each, tolerance, exactPoints }) {
  if (each !== undefined) {
    return `${plural(points)} for ${each ? (EACH[type] ?? 'each right answer') : 'getting them all right'}`
  }
  if (exactPoints > points) return `${plural(exactPoints)} if exact, ${points} if within ${tolerance}`
  if (tolerance) return `${plural(points)} if within ${tolerance}`
  return plural(points)
}
