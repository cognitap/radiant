// Enforces the documentation rules in AGENTS.md using docs-policy.json.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const { budget, budgets, banned } = JSON.parse(readFileSync('docs-policy.json', 'utf8')) as {
  budget: number
  budgets: Record<string, number | null>
  banned: string[]
}
const glob = (pattern: string) =>
  new RegExp(
    `^${pattern
      .replaceAll('.', '\\.')
      .replaceAll('**', '.+')
      .replace(/(?<!\.)\*/g, '[^/]*')}$`
  )
const budgetFor = (file: string) => {
  const match = Object.entries(budgets).find(([pattern]) => glob(pattern).test(file))
  return match ? match[1] : budget
}
const words = (text: string) =>
  text
    .replace(/^```[\s\S]*?^```/gm, '')
    .replace(/^\s*\|.*$/gm, '')
    .split(/\s+/)
    .filter(word => /\p{L}/u.test(word)).length

const errors: string[] = []
const tracked = (...patterns: string[]) =>
  execFileSync('git', ['ls-files', '-co', '--exclude-standard', ...patterns], { encoding: 'utf8' })
    .split('\n')
    .filter(file => file && existsSync(file))
const files = tracked('*.md', '*.mdx').filter(
  file => !file.startsWith('.github/') && !file.startsWith('public/')
)

for (const file of files) {
  const text = readFileSync(file, 'utf8')
  const count = words(text)
  const limit = budgetFor(file)
  if (limit !== null && count > limit) errors.push(`${file}: ${count} words, budget ${limit}.`)
}
for (const file of tracked()) {
  if (banned.some(pattern => glob(pattern).test(file)))
    errors.push(`${file}: records of how work was done go in the pull request.`)
  if (/\bDEV-\d+/.test(readFileSync(file, 'utf8'))) errors.push(`${file}: remove ticket IDs.`)
}

if (errors.length) {
  console.error(`Docs check failed (see AGENTS.md):\n${errors.join('\n')}`)
  process.exit(1)
}
