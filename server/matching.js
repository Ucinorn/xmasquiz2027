import { listPoints } from './points.js'

/** Two columns to join up with wires. See question-types.js. */
export const matching = {
  fields: [],
  severalAnswers: true,

  read({ answer, ...q }) {
    if (!Array.isArray(answer) || answer.length < 2) {
      throw new Error('"answer" needs an indented list of at least two pairs')
    }
    const pairs = answer.map((line) => {
      const pair = line.split(/\s+=\s+/)
      if (pair.length !== 2 || !pair[0] || !pair[1]) throw new Error(`"${line}" should look like "Pavlova = New Zealand"`)
      return pair
    })
    for (const side of [0, 1]) {
      const items = pairs.map((p) => p[side])
      const twice = items.find((item, i) => items.indexOf(item) !== i)
      if (twice) throw new Error(`"${twice}" is in two pairs, so there would be two right ways to wire it`)
    }
    const matches = pairs.map((p) => p[1])
    // The right column runs A to Z, or Z to A when A to Z would line up with the left one.
    const right = [...matches].sort((a, b) => a.localeCompare(b, 'en'))
    if (right.every((item, i) => item === matches[i])) right.reverse()
    return { ...q, left: pairs.map((p) => p[0]), right, answer: matches }
  },

  // response: for each item on the left, the text it is wired to, or null
  grade: (q, response) =>
    Array.isArray(response) && response.length === q.answer.length
      ? listPoints(q, q.answer.map((match, i) => match === response[i]))
      : 0,

  describe(q, value) {
    if (!Array.isArray(value) || !value.some((v) => q.right.includes(v))) return null
    return q.left.map((item, i) => `${item}: ${q.right.includes(value[i]) ? value[i] : '(not connected)'}`).join(', ')
  },
}
