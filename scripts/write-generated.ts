import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { format, type FormatConfig } from 'oxfmt'

const check = process.argv.includes('--check')

/** Formats generated source and writes it if it changed, or throws `stale` under `--check`. */
export async function writeGenerated(
  destination: URL,
  raw: string,
  options: FormatConfig,
  stale: string
) {
  const file = fileURLToPath(destination)
  const { code, errors } = await format(file, raw, options)
  if (errors.length) throw new Error(`Cannot format ${file}: ${JSON.stringify(errors)}`)
  const current = await readFile(destination, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return ''
    throw error
  })
  if (current === code) return
  if (check) throw new Error(stale)
  await writeFile(destination, code)
}
