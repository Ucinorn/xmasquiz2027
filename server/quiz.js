import { questions } from './questions.js'
import { questionTypes } from './question-types.js'

/** What the browser gets: everything except the answer and what gives it away. */
export const publicQuestions = questions.map(({ answer, fact, maxPoints, places, ...rest }) => rest)

const responseTo = (answers, id) => (Object.hasOwn(answers, id) ? answers[id] : null)

/** `overrides` holds points set by hand, by question id, which replace the automatic marks. */
export function gradeQuiz(answers, overrides = {}) {
  const review = questions.map((q) => {
    const type = questionTypes[q.type]
    const response = responseTo(answers, q.id)
    const autoPoints = response === null ? 0 : type.grade(q, response)
    const points = Math.min(responseTo(overrides, q.id) ?? autoPoints, q.maxPoints)
    return {
      id: q.id,
      prompt: q.prompt,
      points,
      autoPoints,
      maxPoints: q.maxPoints,
      yours: response === null ? null : type.describe(q, response),
      correct: type.describe(q, q.answer),
      fact: q.fact,
    }
  })
  return {
    score: review.reduce((sum, r) => sum + r.points, 0),
    maxScore: review.reduce((sum, r) => sum + r.maxPoints, 0),
    review,
  }
}

/** Drops anything that is not an answer to a real question. */
export const knownAnswers = (answers) =>
  Object.fromEntries(
    questions.filter((q) => Object.hasOwn(answers, q.id)).map((q) => [q.id, answers[q.id]]),
  )
