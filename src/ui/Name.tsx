import { useState } from 'react'
import { princessName } from '../engine/save'
import { update, useSave } from './store'

export function Name() {
  const { princess } = useSave()
  const [draft, set] = useState(princess)
  const [saved, done] = useState(false)
  return <form className="princessName" onSubmit={e => {
    e.preventDefault()
    if (!draft.trim()) return
    const name = princessName(draft)
    update({ princess: name })
    set(name)
    done(true)
  }}>
    <label>Tên công chúa<input required maxLength={14} autoComplete="off" value={draft}
      onChange={e => { set(e.target.value); done(false) }} /></label>
    <button className="btn" disabled={!draft.trim()} type="submit">Lưu tên</button>
    {saved && <small role="status">Chào công chúa {princess} ♡</small>}
  </form>
}
