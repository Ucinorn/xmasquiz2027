import { readFileSync } from 'node:fs'
import { checkImage } from './image.js'
import { readPoints } from './points.js'
import { questionTypes } from './question-types.js'

const COMMON = ['type', 'category', 'question', 'points', 'answer', 'fact', 'image', 'description', 'credit']
const REQUIRED = ['type', 'category', 'question', 'points', 'answer']

/** Turns the text of questions.md into checked questions. Throws on any mistake. */
export function parseQuestions(markdown) {
  const sections = []
  let fields, list
  for (const line of markdown.split(/\r?\n/)) {
    const heading = line.match(/^##\s+(.+?)\s*$/)
    if (heading) {
      fields = {}
      list = null
      sections.push({ id: heading[1], fields })
      continue
    }
    if (!fields || !line.trim()) continue // the introduction, or a blank line

    const { id } = sections.at(-1)
    const item = line.match(/^\s+[-*]\s+(.+?)\s*$/)
    const field = line.match(/^[-*]\s+([\w ]+?)\s*:\s*(.*?)\s*$/)
    if (item && list) {
      list.push(item[1])
    } else if (field) {
      const name = field[1].toLowerCase()
      if (Object.hasOwn(fields, name)) throw new Error(`Question "${id}": "${field[1]}" appears twice`)
      // A field with nothing after the colon holds the indented list below it.
      list = field[2] ? null : []
      fields[name] = field[2] || list
    } else {
      throw new Error(`Question "${id}": can't read the line "${line.trim()}"`)
    }
  }
  if (!sections.length) throw new Error('questions.md has no questions')

  const seen = new Set()
  return sections.map(({ id, fields }) => {
    try {
      if (seen.has(id)) throw new Error('another question has the same id')
      seen.add(id)
      return toQuestion(id, fields)
    } catch (e) {
      throw new Error(`Question "${id}": ${e.message}`)
    }
  })
}

function toQuestion(id, fields) {
  const type = Object.hasOwn(questionTypes, fields.type) ? questionTypes[fields.type] : null
  if (type?.defaultPoints) fields = { points: type.defaultPoints, ...fields }
  for (const name of REQUIRED) if (!fields[name]?.length) throw new Error(`"${name}" is missing`)
  if (!type) throw new Error(`unknown type "${fields.type}"`)
  for (const name of Object.keys(fields)) {
    if (![...COMMON, ...type.fields].includes(name)) throw new Error(`unknown field "${name}"`)
  }
  const { question: prompt, ...rest } = fields
  if (fields.image || fields.description || fields.credit) checkImage(fields)
  const several = Boolean(type.severalAnswers)
  const q = type.read({ id, prompt, ...rest, ...readPoints(fields.points, several) })
  return { ...q, maxPoints: q.exactPoints ?? q.points * (q.each ? q.answer.length : 1) }
}

export const questions = parseQuestions(
  readFileSync(new URL('../questions.md', import.meta.url), 'utf8'),
)
