import { crossword } from './crossword.js'
import { checkImage } from './image.js'
import { matching } from './matching.js'
import { listPoints } from './points.js'
import { runner } from './runner.js'
import { wordle } from './wordle.js'

/**
 * Server half of each question type. The browser half is in frontend/src/questions/index.js.
 *
 *   fields                     its own fields in questions.md, in lower case
 *   read(question)             returns the question ready to use, or throws if it is written wrongly.
 *                              Fields arrive as text, or a list of text for an indented list.
 *   severalAnswers             true if Points must say "each" or "for all"; the answer is then a list
 *   defaultPoints              optional: used when a question leaves out Points
 *   grade(question, response)  returns the points earned, using question.points.
 *                              `response` comes from the browser: treat it as untrusted.
 *   describe(question, value)  turns a response or the answer into text for the results page
 */
export const questionTypes = {
  crossword,
  runner,
  matching,
  wordle,

  'multiple-choice': {
    fields: ['options'],
    read(q) {
      const { options, answer } = q
      if (!Array.isArray(options) || options.length < 2) {
        throw new Error('"options" needs an indented list of at least two')
      }
      if (new Set(options).size !== options.length) throw new Error('two options are the same')
      if (!options.includes(answer)) throw new Error(`the answer "${answer}" is not one of the options`)
      return q
    },
    grade: (q, response) => (response === q.answer ? q.points : 0),
    describe: (q, value) => (q.options.includes(value) ? value : null),
  },

  // response: a list of the options picked, which is empty if the player says none are right
  'multiple-answers': {
    fields: ['options'],
    severalAnswers: true,
    defaultPoints: '1 for all',
    read(q) {
      const { options } = q
      const answer = /^none$/i.test(q.answer) ? [] : q.answer
      if (!Array.isArray(options)) throw new Error('"options" needs an indented list')
      if (new Set(options).size !== options.length) throw new Error('two options are the same')
      if (!Array.isArray(answer)) throw new Error('"answer" needs an indented list of the right options, or "None"')
      if (new Set(answer).size !== answer.length) throw new Error('two answers are the same')
      const stray = answer.find((a) => !options.includes(a))
      if (stray) throw new Error(`the answer "${stray}" is not one of the options`)
      if (!answer.length && q.each) throw new Error('the answer "None" needs points "for all", not "each"')
      return { ...q, answer }
    },
    // With "each", a wrong pick cancels out a right one, so picking everything doesn't pay.
    grade(q, response) {
      if (!Array.isArray(response) || new Set(response).size !== response.length) return 0
      const right = response.filter((r) => q.answer.includes(r)).length
      const wrong = response.length - right
      if (q.each) return q.points * Math.max(0, right - wrong)
      return right === q.answer.length && !wrong ? q.points : 0
    },
    describe(q, value) {
      if (!Array.isArray(value)) return null
      return value.length ? q.options.filter((o) => value.includes(o)).join(', ') || null : 'None of these'
    },
  },

  range: {
    fields: ['range', 'tolerance', 'exact points'],
    read({ 'exact points': exact, ...q }) {
      const [, min, max] = String(q.range).match(/^(-?\d+) to (-?\d+)$/)?.map(Number) ?? []
      if (!(min < max)) throw new Error('"range" should look like "12 to 500"')
      if (max - min > 2000) throw new Error('"range" can cover 2000 at most, or it takes too long to swipe')
      const answer = Number(q.answer)
      if (!inRange({ min, max }, answer)) throw new Error('the answer is not a whole number in the range')
      const tolerance = Number(q.tolerance ?? 0)
      if (!Number.isInteger(tolerance) || tolerance < 0) throw new Error('"tolerance" should be a whole number')
      const exactPoints = exact === undefined ? q.points : Number(exact)
      if (!Number.isInteger(exactPoints) || exactPoints < q.points) {
        throw new Error('"exact points" should be a whole number, and no less than "points"')
      }
      if (exact !== undefined && !tolerance) throw new Error('"exact points" only makes sense with a "tolerance"')
      return { ...q, range: { min, max }, answer, tolerance, exactPoints }
    },
    grade(q, response) {
      if (response === q.answer) return q.exactPoints
      return inRange(q.range, response) && Math.abs(response - q.answer) <= q.tolerance ? q.points : 0
    },
    describe: (q, value) => (inRange(q.range, value) ? String(value) : null),
  },

  // The answer is one list of accepted spellings per label; a response is one string per label.
  labelling: {
    fields: [],
    severalAnswers: true,
    read(q) {
      checkImage(q)
      if (!Array.isArray(q.answer)) throw new Error('"answer" needs an indented list of labels')

      const parsed = q.answer.map((line, i) => {
        const m = line.match(/^(\d+) at (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%\s*:\s*(.+)$/)
        if (!m) throw new Error(`"${line}" should look like "1 at 25% 40%: Name"`)
        if (Number(m[1]) !== i + 1) throw new Error('labels should be numbered 1, 2, 3 and so on')
        const [x, y] = [Number(m[2]), Number(m[3])]
        if (x > 100 || y > 100) throw new Error(`label ${i + 1} is outside the image`)
        const accepted = m[4].split('|').map((s) => s.trim())
        if (!accepted.every(plain)) throw new Error(`label ${i + 1} has an empty answer`)
        return { x, y, accepted }
      })
      return { ...q, labels: parsed.map(({ x, y }) => ({ x, y })), answer: parsed.map((l) => l.accepted) }
    },
    grade: (q, response) =>
      Array.isArray(response)
        ? listPoints(q, q.answer.map((accepted, i) => accepted.some((a) => sameText(a, response[i]))))
        : 0,
    describe(q, value) {
      if (!Array.isArray(value)) return null
      const texts = q.labels.map((_, i) => {
        const text = Array.isArray(value[i]) ? value[i][0] : value[i]
        return typeof text === 'string' ? text.trim().slice(0, 60) : ''
      })
      if (!texts.some(Boolean)) return null
      return texts.map((text, i) => `${i + 1}.\u00a0${text || '(blank)'}`).join(', ')
    },
  },

  // `places` lists, for each position, the items that are right there: more than one if they tie.
  ordering: {
    fields: ['top', 'bottom'],
    severalAnswers: true,
    read(q) {
      if (!Array.isArray(q.answer)) throw new Error('"answer" needs an indented list, in the correct order')
      const ties = q.answer.map((line) => line.split('|').map((item) => item.trim()))
      const answer = ties.flat()
      if (ties.length < 2) throw new Error('"answer" needs at least two places in the order')
      if (answer.includes('')) throw new Error('one of the tied items is empty')
      if (new Set(answer).size !== answer.length) throw new Error('two items are the same')
      const places = ties.flatMap((tie) => tie.map(() => tie))
      // Players start from A to Z or Z to A, whichever gives less of the answer away.
      const options = [...answer].sort((a, b) => a.localeCompare(b, 'en'))
      const inPlace = (items) => items.filter((item, n) => places[n].includes(item)).length
      if (inPlace(options) > inPlace([...options].reverse())) options.reverse()
      return { ...q, options, answer, places }
    },
    // With "each", every item in its right place counts.
    grade: (q, response) =>
      Array.isArray(response) && sameItems(q.answer, response)
        ? listPoints(q, q.places.map((tie, i) => tie.includes(response[i])))
        : 0,
    describe(q, value) {
      if (!Array.isArray(value) || !sameItems(value, q.answer)) return null
      return value.map((item, i) => `${i + 1}.\u00a0${item}`).join(', ')
    },
  },
}

const sameOrder = (a, b) => a.length === b.length && a.every((item, i) => item === b[i])
const sameItems = (a, b) => sameOrder([...a].sort(), [...b].sort())

/** Lower case, with accents, spaces and punctuation removed. */
const plain = (s) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** Forgives capitals, accents, spacing, and one wrong letter in anything longer than five. */
function sameText(answer, typed) {
  if (typeof typed !== 'string' || typed.length > 60) return false
  const [a, b] = [plain(answer), plain(typed)]
  return a === b || (a.length > 5 && oneEditApart(a, b))
}

function oneEditApart(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return (
    a.slice(i + 1) === b.slice(i + 1) || // wrong letter
    a.slice(i + 1) === b.slice(i) || // missing letter
    a.slice(i) === b.slice(i + 1) // extra letter
  )
}

const inRange = ({ min, max }, n) => Number.isInteger(n) && n >= min && n <= max
