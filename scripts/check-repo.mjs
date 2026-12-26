// Run from the GitHub checkout with Node 24 and --experimental-vm-modules.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { posix as path } from 'node:path'
import { SourceTextModule } from 'node:vm'

const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { encoding: 'utf8' }).split('\0').filter(Boolean)
const scripts = files.filter(name => /\.(?:[cm]?[jt]sx?|py|sh|bash|ps1)$/i.test(name))
const source = name => readFileSync(name, 'utf8')
const issues = []

function checkAudio() {
  for (const file of files) {
    if (/\.(mp[234]|m4[ab]|wav[e]?|ogg|oga|opus|flac|aac|aiff?|webm|caf|mid[i]?)$/i.test(file) ||
        (file.startsWith('dist/audio/') && !file.endsWith('.js'))) issues.push('Remove recording: ' + file)
    if (/\.(?:[cm]?js|html|css|svg|json)$/i.test(file) && /data:audio\/[^,]+,/i.test(source(file)))
      issues.push('Embedded audio: ' + file)
  }
}

function checkSize() {
  let longest = 0, largest
  for (const file of scripts) {
    const text = source(file)
    const lines = text.split(/\r\n|[\n\r\u2028\u2029]/).length - Number(/[\r\n\u2028\u2029]$/.test(text))
    if (lines > longest) { longest = lines; largest = file }
    if (lines >= 500) issues.push(file + ' has ' + lines + ' lines')
  }
  console.log(scripts.length, 'scripts. Longest:', largest, longest, 'lines')
}

function checkMap() {
  const paths = new Set()
  for (const [, target] of source('CODE_MAP.md').matchAll(/\]\(([^)]+\.(?:[cm]?[jt]sx?|py|sh|bash|ps1))\)/g)) {
    if (!scripts.includes(target)) issues.push('Stale link: ' + target)
    paths.add(target)
  }
  for (const file of scripts) if (!paths.has(file)) issues.push('Missing from code map: ' + file)
}

// Link without executing browser code. This checks named imports and re-exports.
async function checkModules() {
  const modules = new Map()
  for (const file of scripts.filter(f => f.startsWith('dist/') && f.endsWith('.js')))
    modules.set(file, new SourceTextModule(source(file), { identifier: file }))
  const resolve = (file, spec) => path.join(path.dirname(file), spec)
  const done = new Set(), active = new Set()
  function visit(file) {
    if (active.has(file)) throw Error('Circular import at ' + file)
    if (done.has(file)) return
    active.add(file)
    const mod = modules.get(file)
    if (!mod) throw Error('Missing module: ' + file)
    for (const spec of mod.dependencySpecifiers) visit(resolve(file, spec))
    active.delete(file)
    done.add(file)
  }
  for (const [file, mod] of modules) {
    visit(file)
    if (mod.status === 'unlinked')
      await mod.link((spec, ref) => modules.get(resolve(ref.identifier, spec)))
  }
  console.log(modules.size, 'browser scripts linked without a cycle')
}

checkSize()
checkAudio()
checkMap()
await checkModules()
if (issues.length) {
  console.error(issues.join('\n'))
  process.exitCode = 1
}
