// Each film has a public counter. Only the browser remembers which ones it liked.
const counters = new Map()
const api = 'https://countapi.mileshilliard.com/api/v1/'

async function request(action, key) {
  const response = await fetch(api + action + '/' + key, {
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(8000)
  })
  const data = await response.json()
  if (action === 'get' && response.status === 404 && data.error === 'Key not found') return 0
  const count = Number(data.value)
  if (!response.ok || !Number.isSafeInteger(count) || count < 0) throw Error('Invalid count')
  return count
}

export function likeButton(title, identity = title) {
  const id = Array.from(new TextEncoder().encode(identity), b => b.toString(16).padStart(2,'0')).join('')
  const key = 'kdh_globe_79c2_' + id
  if (!counters.has(key)) counters.set(key, {})
  const state = counters.get(key)
  try { state.liked = localStorage.getItem(key) === '1' } catch {}

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'film-like'
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24">
    <path d="M7 10H3v11h4zm0 0 5-6V2c2.7 0 3.6 1.9 3 4.5L14.4 9H20a2 2 0 0 1 2 2.5l-2 8A2 2 0 0 1 18 21H7"/>
  </svg><output></output>`

  state.render = () => {
    const label = state.failed ? 'Count unavailable' : state.count == null ? 'Loading' :
      state.count + (state.count === 1 ? ' like' : ' likes')
    button.title = state.failed ? 'Count unavailable. Click to retry.' :
      (state.liked ? 'Remove like' : 'Like') + ' · ' + title
    button.setAttribute('aria-label', button.title + ', ' + label)
    button.setAttribute('aria-pressed', !!state.liked)
    button.setAttribute('aria-busy', !!state.busy)
    button.setAttribute('aria-disabled', !!state.busy)
    button.lastElementChild.textContent = state.failed ? '–' : state.count || ''
  }

  async function update(action) {
    if (state.busy) return
    state.busy = true
    state.failed = false
    state.render()
    try {
      // Keep the original totals. Separate increments avoid overwriting concurrent votes.
      const undoKey = key + '_undo'
      if (action === 'get') {
        const [likes, undos] = await Promise.all([request('get', key), request('get', undoKey)])
        state.count = Math.max(0, likes - undos)
      } else {
        const undo = action === 'undo'
        const other = await request('get', undo ? key : undoKey)
        const total = await request('hit', undo ? undoKey : key)
        state.count = Math.max(0, undo ? other - total : total - other)
        state.liked = !undo
        try {
          if (undo) localStorage.removeItem(key)
          else localStorage.setItem(key, '1')
        } catch {}
      }
      state.updated = Date.now()
    } catch {
      state.failed = true
    } finally {
      state.busy = false
      state.render()
    }
  }

  button.onclick = () => {
    if (state.failed) update('get')
    else {
      try { state.liked = localStorage.getItem(key) === '1' } catch {}
      update(state.liked ? 'undo' : 'hit')
    }
  }
  state.render()
  // Avoid requests for countries skipped while stepping through the list.
  setTimeout(() => {
    if (button.isConnected && button.closest('dialog[open]') &&
        (!state.updated || Date.now() - state.updated > 15000)) update('get')
  }, 160)
  return button
}
