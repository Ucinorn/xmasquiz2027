/**
 * Reads the Points field: "1", or for questions with several answers, "1 each" or "1 for all".
 * `each` is only set for questions with several answers.
 */
export function readPoints(text, severalAnswers) {
  const [, number, suffix] = String(text).match(/^(\d+)(?: (each|for all))?$/) ?? []
  if (!(Number(number) > 0) || Boolean(suffix) !== severalAnswers) {
    throw new Error(`"points" should look like ${severalAnswers ? '"1 each" or "1 for all"' : '"1"'}`)
  }
  return severalAnswers ? { points: Number(number), each: suffix === 'each' } : { points: Number(number) }
}

/** Points for a question with several answers, given which of them are right. */
export function listPoints(q, right) {
  if (q.each) return q.points * right.filter(Boolean).length
  return right.every(Boolean) ? q.points : 0
}
