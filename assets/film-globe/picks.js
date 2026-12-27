import {likeButton} from './likes.js?v=3'

const endpoint = 'https://mantledb.sh/v2/kdh-atlas-f029ba/picks'
const qid = /^Q[1-9]\d{0,10}$/
const films = new Map()
const normalize = t => t.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const filmTypes = new Set(['Q11424','Q93204','Q506240','Q202866','Q24862'])
const label = e => e?.labels?.en?.value || e?.labels?.ko?.value
const values = (e,p) => (e.claims?.[p] || []).map(s => s.mainsnak.datavalue?.value).filter(Boolean)

async function json(url, options = {}) {
  const response = await fetch(url, {
    credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store',
    signal:AbortSignal.timeout(12000), ...options
  })
  if (!response.ok) throw Error('Request failed')
  const data = await response.json()
  if (data.error) throw Error('API error')
  return data
}

function wiki(params) {
  return json('https://www.wikidata.org/w/api.php?' +
    new URLSearchParams({...params, format:'json', origin:'*'}))
}

async function lookup(ids) {
  const missing = ids.filter(id => !films.has(id))
  if (missing.length) {
    const {entities} = await wiki({action:'wbgetentities', ids:missing.join('|'),
      props:'labels|claims', languages:'en|ko'})
    const movies = []
    for (const id of missing) {
      const e = entities[id]
      if (!e || !values(e,'P31').some(v => filmTypes.has(v.id))) continue
      const title = label(e) || values(e,'P1476')[0]?.text
      if (!title) continue
      const year = values(e,'P577').map(v => v.time?.match(/^\+(\d{4})-/)?.[1]).filter(Boolean).sort()[0]
      const directors = values(e,'P57').map(v => v.id).filter(id => qid.test(id)).slice(0,2)
      movies.push({id,title,year,directors})
    }
    const names = [...new Set(movies.flatMap(m => m.directors))]
    const people = names.length ? (await wiki({action:'wbgetentities',ids:names.join('|'),
      props:'labels',languages:'en|ko'})).entities : {}
    for (const m of movies) {
      const director = m.directors.map(id => label(people[id])).filter(Boolean).join(' & ')
      m.details = [director,m.year].filter(Boolean).join(' · ')
      films.set(m.id,m)
    }
  }
  return ids.map(id => films.get(id)).filter(Boolean)
}

function describe(m) {
  const text = document.createElement('span')
  text.dir = 'auto'
  text.textContent = m.title
  const small = document.createElement('small')
  small.textContent = m.details
  text.append(small)
  return text
}

let timer
export function showPicks(country, items) {
  const panel = document.getElementById('film-picks')
  panel.parentElement.scrollTop = 0
  panel.innerHTML = `<form role="search">
    <input type="search" maxlength="100" autocomplete="off" aria-label="Search for a favorite film" placeholder="Please add your favorite film">
    <button aria-label="Search films" type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></button>
    </form><p role="status"></p><div class="matches"></div>
    <h3 hidden>Visitor Picks</h3><ul></ul><button type="button" class="more" hidden>Show more</button>`
  const [form, status, results, heading, list, more] = panel.children
  const input = form.querySelector('input')
  const region = country.toLowerCase().replaceAll(' ','-')
  const original = items.map(t => t.split('|'))
  const featured = m => original.some(([title,,year]) =>
    normalize(title) === normalize(m.title) && (!m.year || year.includes(m.year)))
  const picked = new Set()
  let pending = [], version = 0, saving = false, debounce
  function display(m, first = false) {
    if (picked.has(m.id) || featured(m)) return
    picked.add(m.id)
    heading.hidden = false
    const row = document.createElement('li')
    row.append(describe(m), likeButton(m.title, 'visitor:' + region + ':' + m.id))
    if (first) list.prepend(row)
    else list.append(row)
  }
  async function loadMore() {
    more.disabled = true
    try {
      const batch = pending.slice(0,8)
      const movies = await lookup(batch)
      if (!form.isConnected) return
      movies.forEach(m => display(m))
      pending.splice(0,batch.length)
      more.hidden = !pending.length
    } finally { more.disabled = false }
  }
  more.onclick = () => loadMore().catch(() => {status.textContent='Could not load more films.'})
  clearTimeout(timer)
  timer = setTimeout(async () => {
    try {
      const data = await json(endpoint)
      if (!form.isConnected) return
      pending = Object.keys(data[region] || {}).filter(id => qid.test(id) && data[region][id] === true).reverse()
      await loadMore()
    } catch { status.textContent = 'Could not load visitor picks.' }
  },180)

  async function save(m) {
    if (saving) return
    if (featured(m) || picked.has(m.id) || pending.includes(m.id)) {
      status.textContent = 'Already listed here.'
      return
    }
    saving = true
    input.readOnly = true
    status.textContent = 'Adding…'
    try {
      const result = await json(endpoint,{method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({[region]:{[m.id]:true}})})
      if (!result.success) throw Error()
      if (!form.isConnected) return
      display(m,true)
      input.value = ''
      status.textContent = ''
      results.replaceChildren()
      list.firstElementChild.scrollIntoView({block:'nearest'})
    } catch { status.textContent = 'Could not add this film. Please try again.' }
    finally { saving = input.readOnly = false }
  }

  async function search() {
    clearTimeout(debounce)
    const query = input.value.trim()
    if (!query || saving || !form.isConnected) return
    const current = ++version
    status.textContent = 'Searching…'
    results.replaceChildren()
    try {
      const language = /[가-힣]/.test(query) ? 'ko' : /[ぁ-ヿ]/.test(query) ? 'ja' : /[\u4e00-\u9fff]/.test(query) ? 'zh' : 'en'
      const data = await wiki({action:'wbsearchentities',search:query,language,limit:10})
      if (current !== version || !form.isConnected) return
      const matches = await lookup(data.search.map(item => item.id).filter(id => qid.test(id)))
      if (current !== version || !form.isConnected) return
      status.textContent = matches.length ? '' : 'No films found. Try another title.'
      for (const m of matches) {
        const button = document.createElement('button')
        button.type = 'button'
        button.append(describe(m))
        const added = featured(m) || picked.has(m.id) || pending.includes(m.id)
        button.disabled = added
        button.setAttribute('aria-label', (added ? 'Already listed: ' : 'Add to Visitor Picks: ') + m.title + ' ' + m.details)
        button.append(added ? 'Listed' : '+')
        button.onclick = () => save(m)
        results.append(button)
      }
      results.scrollTop = 0
      results.scrollIntoView({block:'nearest'})
    } catch { if (version === current) status.textContent = 'Search unavailable. Please try again.' }
  }
  form.onsubmit = e => { e.preventDefault(); search() }
  input.oninput = e => {
    clearTimeout(debounce)
    version++
    status.textContent = ''
    results.replaceChildren()
    if (!e.isComposing && input.value.trim().length >= 2) debounce = setTimeout(search,650)
  }
}
