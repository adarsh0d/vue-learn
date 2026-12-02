const escapeHtml = (s) => s
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

// Minimal inline markdown: `code`, **bold**, *italic*. Input is escaped first.
export function inline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
}

// Tiny syntax highlighter for js/ts/vue snippets (tokenize, then escape each token).
const TOKEN = /(\/\/[^\n]*|<!--[\s\S]*?-->)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`[^`]*`)|\b(import|from|export|default|const|let|var|function|return|async|await|if|else|try|catch|finally|throw|new|true|false|null|undefined)\b|(<\/?[A-Za-z][\w-]*)/g

export function highlight(code, lang) {
  if (!['js', 'ts', 'vue'].includes(lang)) return escapeHtml(code)
  let out = ''
  let last = 0
  for (const m of code.matchAll(TOKEN)) {
    out += escapeHtml(code.slice(last, m.index))
    const cls = m[1] ? 'tk-com' : m[2] ? 'tk-str' : m[3] ? 'tk-kw' : 'tk-tag'
    out += `<span class="${cls}">${escapeHtml(m[0])}</span>`
    last = m.index + m[0].length
  }
  return out + escapeHtml(code.slice(last))
}

export function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
