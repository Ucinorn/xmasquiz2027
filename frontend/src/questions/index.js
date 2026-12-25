import CrosswordPuzzle from './CrosswordPuzzle.vue'
import ImageLabels from './ImageLabels.vue'
import KangarooRun from './KangarooRun.vue'
import MultipleChoice from './MultipleChoice.vue'
import OrderList from './OrderList.vue'
import RangeScale from './RangeScale.vue'
import WireMatch from './WireMatch.vue'
import WordGuess from './WordGuess.vue'

/**
 * Browser half of each question type. The marking half is in server/question-types.js.
 *
 *   component   gets the `question` prop and a v-model holding the response (any JSON value)
 *   ownImage    true if the component shows question.image itself; otherwise it goes above
 *   isAnswered  is this response complete enough to move on?
 */
export const questionTypes = {
  'multiple-choice': {
    component: MultipleChoice,
    isAnswered: (q, response) => q.options.includes(response),
  },
  'multiple-answers': {
    component: MultipleChoice,
    isAnswered: (q, response) => 
      // An empty list means the player picked "None of these".
      Array.isArray(response) && (!response.length || response.some((r) => q.options.includes(r))),
  },
  range: {
    component: RangeScale,
    isAnswered: ({ range }, response) =>
      Number.isInteger(response) && response >= range.min && response <= range.max,
  },
  labelling: {
    component: ImageLabels,
    ownImage: true,
    isAnswered: ({ labels }, response) =>
      Array.isArray(response) && labels.every((_, i) => response[i]?.trim()),
  },
  // Players have to move something: the starting order is never the right one.
  ordering: {
    component: OrderList,
    isAnswered: ({ options }, response) =>
      Array.isArray(response) &&
      response.length === options.length &&
      options.every((o) => response.includes(o)),
  },
  // Every circled letter is in, and the player has moved at least one of them.
  crossword: {
    component: CrosswordPuzzle,
    isAnswered: ({ circled }, response) =>
      Boolean(response?.order) && circled.every((i) => response.letters?.[i]),
  },
  // Every letter is collected, and the player has moved at least one of them.
  runner: {
    component: KangarooRun,
    isAnswered: (q, response) =>
      Boolean(response?.moved) && response.tiles.length === q.letters.length && !response.tiles.includes(null),
  },
  // Only a solved puzzle lights its bulb.
  wordle: {
    component: WordGuess,
    isAnswered: (q, response) => Boolean(response?.guesses?.at(-1)?.marks.every((m) => m === 'hit')),
  },
  matching: {
    component: WireMatch,
    isAnswered: ({ left, right }, response) =>
      Array.isArray(response) && left.every((_, i) => right.includes(response[i])),
  },
}

export const isAnswered = (q, response) => questionTypes[q.type].isAnswered(q, response)
