import { useMemo, useState } from 'react'
import { Name } from '../ui/Name'
import { DollShot, WearShot } from '../art/pictures'
import { BACKDROPS, PrincessPicture } from '../art/Princess'
import { MochiIcon } from '../art/Room'
import { FASHION, INVITES, LOOKS, SLOT_NAMES, type Invite, type Slot } from '../data/fashion'
import { INVITE_REWARDS } from '../data/rewards'
import { inviteDone, meets, toggleWear, type Outfit } from '../engine/outfit'
import { uid, type Backdrop } from '../engine/save'
import { play } from '../ui/audio'
import { Btn, Dialog, Icon, keepPhoto, PhotoDialog, RewardList, snapNow, useSnap } from '../ui/common'
import { decorItems, decorPlan } from '../engine/decor'
import { useTaste } from '../ui/Pinned'
import { Scene } from '../ui/Scene'
import { Views, ViewSwitch } from '../ui/Views'
import { getSave, go, update, useOwned, useSave } from '../ui/store'

const sorted = (o: Outfit) => Object.entries(o).filter((x) => x[1]).sort()

/** Phối tự do khi không có `invite`; có `invite` thì mượn được cả kho đồ. */
export function Dress({ invite }: { invite?: Invite }) {
  const s = useSave(), [taste, setTaste] = useTaste()
  const [pose, setPose] = useState(0)
  const poseNext = () => { setPose(p => (p + 1) % 3); play('tap') }
  const owned = useOwned()
  const [slot, setSlot] = useState<Slot | 'bo'>(invite ? 'dress' : 'bo')
  const [open, setOpen] = useState<'name' | 'photo' | 'saved' | 'back' | null>(null)
  const [win, setWin] = useState<{ first: boolean } | null>(null)
  const outfit: Outfit = invite ? s.inviteDrafts[invite.id] ?? s.outfit : s.outfit
  const setOutfit = (o: Outfit) => update((v) => (invite ? { inviteDrafts: { ...v.inviteDrafts, [invite.id]: o } } : { outfit: o }))
  const list = FASHION.filter((f) => f.slot === slot && (invite || owned.fashion.has(f.id)))
  const missing = FASHION.filter((f) => f.slot === slot).length - list.length
  const ready = invite && inviteDone(outfit, invite)
  const finish = () => {
    if (!invite) return
    const first = !getSave().invites.includes(invite.id)
    // Có đồ mượn thì trả lại sau buổi tiệc và Mây mặc lại bộ cũ.
    const mine = Object.values(outfit).every((id) => owned.fashion.has(id))
    update((v) => { const { [invite.id]: _, ...inviteDrafts } = v.inviteDrafts; return { inviteDrafts, invites: first ? [...v.invites, invite.id] : v.invites, outfit: mine ? outfit : v.outfit } })
    if (first) keepPhoto({ type: 'outfit', pose, title: invite.title, outfit, backdrop: s.backdrop }, snapNow('may', pose))
    setShown(outfit); play('win'); setWin({ first })
  }
  const [snap, take] = useSnap('may', pose), shelf = s.layouts.find((l) => l.id === s.favorite) ?? null, plan = useMemo(() => decorPlan(shelf, s.room), [shelf, s.room]), items = useMemo(() => (shelf ? decorItems(shelf) : []), [shelf])
  const [shown, setShown] = useState<Outfit>(outfit)
  return (
    <main className={`page dress ${invite ? 'invited' : ''}`}>
      <header className="bar"><Btn icon="back" label={invite ? 'Các thư mời' : 'Về phòng'} bare onClick={() => go(invite ? 'thu-moi' : '')} /><h1>{invite ? invite.title : <button className="rename" aria-label={`Đổi tên công chúa ${s.princess}`} onClick={() => setOpen('name')}>{s.princess} ✎</button>}</h1>{!invite && <Btn label="Thư mời" kind="soft" onClick={() => go('thu-moi')} />}<ViewSwitch /></header>
      {open === 'name' && <Dialog title="Đổi tên công chúa" onClose={() => setOpen(null)}><Name /></Dialog>}
      <div className="model">
        <Views calm={s.settings.calm} plane={() => <PrincessPicture name={s.princess} pose={pose} onPose={poseNext} outfit={outfit} backdrop={s.backdrop} />} solid={(ready, fail) => <Scene base="may" plain label={`Công chúa ${s.princess} 3D. Kéo để xoay, chạm để tạo dáng.`} onTap={h => { if (h?.t === 'may') poseNext() }} calm={s.settings.calm} onReady={ready} onFail={fail} show={{ plan, items, epoch: `nha:${shelf?.id}`, outfit, pose, set: s.backdrop }} />} />
        {invite && <div className="wishpin" data-shut={taste.shut || undefined}><button type="button" aria-expanded={!taste.shut} onClick={() => setTaste({ shut: !taste.shut })}>Yêu cầu · {invite.conditions.filter((c) => meets(outfit, c)).length}/{invite.conditions.length}</button>{!taste.shut && <ul>{invite.conditions.map((c) => { const ok = meets(outfit, c); return <li key={c.text} className={ok ? 'ok' : ''}><i>{ok && <Icon name="check" />}</i>{c.text}<span className="sr">{ok ? ', đã đạt' : ', chưa đạt'}</span></li> })}</ul>}</div>}
        <button className="btn poseBtn" aria-label="Đổi dáng" onClick={poseNext}>♡ {pose + 1}/3</button>
        <div className="side">
          <Btn icon="camera" label="Chụp ảnh" bare onClick={() => { take(); setOpen('photo') }} />
          <Btn icon="photo" label="Đổi phông" bare onClick={() => setOpen('back')} />
          {!invite && <Btn icon="heart" label="Bộ đã lưu" bare onClick={() => setOpen('saved')} />}
        </div>
      </div>
      <div className="closet">
        {invite && <div className="wish"><p><MochiIcon /> {invite.note.replace('Mây', () => s.princess)}</p><Btn kind="main" label={`${s.princess} sẵn sàng rồi!`} disabled={!ready} onClick={finish} /></div>}
        <div className="slots" role="group" aria-label="Loại trang phục">{!invite && <button type="button" aria-pressed={slot === 'bo'} onClick={() => setSlot('bo')}>Cả bộ</button>}{(Object.keys(SLOT_NAMES) as Slot[]).map((k) => <button type="button" key={k} aria-pressed={slot === k} onClick={() => setSlot(k)}>{SLOT_NAMES[k]}</button>)}</div>
        {slot === 'bo' ? <div className="clothes sets">{LOOKS.map((l) => <button type="button" key={l.id} data-look={l.id} aria-pressed={JSON.stringify(sorted(outfit)) === JSON.stringify(sorted(l.outfit))} onClick={() => { play('place'); setOutfit({ ...l.outfit }) }}><DollShot outfit={l.outfit} backdrop={s.backdrop} /><span>{l.name}</span></button>)}</div> : <div className="clothes">
          {list.map((f) => <button type="button" key={f.id} data-wear={f.id} aria-pressed={outfit[f.slot] === f.id} onClick={() => { play('place'); setOutfit(toggleWear(outfit, f.id)) }}><WearShot id={f.id} /><span>{f.name}</span>{!owned.fashion.has(f.id) && <em title="Chỉ dùng cho thư mời này">Mượn</em>}</button>)}
          {missing > 0 && <p className="empty">Còn {missing} món đang chờ trong các gói quà.</p>}
        </div>}
      </div>
      {open === 'photo' && <PhotoDialog snap={snap} shot={{ type: 'outfit', pose, title: invite?.title ?? `Bộ đồ của ${s.princess}`, outfit, backdrop: s.backdrop }} onClose={() => setOpen(null)} />}
      {open === 'back' && <Dialog title="Đổi phông" onClose={() => setOpen(null)}><div className="choices">{(Object.keys(BACKDROPS) as Backdrop[]).map((b) => <button type="button" key={b} aria-pressed={s.backdrop === b} onClick={() => update({ backdrop: b })}><DollShot outfit={outfit} backdrop={b} />{BACKDROPS[b].name}</button>)}</div></Dialog>}
      {open === 'saved' && (
        <Dialog title="Bộ đã lưu" onClose={() => setOpen(null)} wide>
          <Btn icon="plus" kind="main" label="Lưu bộ đang mặc" onClick={() => update((v) => ({ outfits: [{ id: uid(), name: `Bộ số ${v.outfits.length + 1}`, outfit: v.outfit, backdrop: v.backdrop }, ...v.outfits] }))} />
          {!s.outfits.length && <p>Chưa có bộ nào. Lưu bộ đang mặc để lần sau mặc lại ngay.</p>}
          <ul className="cards">{s.outfits.map((o) => <li key={o.id}><button type="button" onClick={() => { update({ outfit: o.outfit, backdrop: o.backdrop }); setOpen(null) }}><DollShot outfit={o.outfit} backdrop={o.backdrop} /><span>{o.name}</span></button><Btn icon="trash" label={`Xóa ${o.name}`} bare onClick={() => update((v) => ({ outfits: v.outfits.filter((x) => x.id !== o.id) }))} /></li>)}</ul>
        </Dialog>
      )}
      {win && invite && (
        <Dialog title={`${s.princess} đẹp quá!`} onClose={() => go('thu-moi')}>
          <div className="flash photo"><DollShot outfit={shown} backdrop={s.backdrop} /><MochiIcon pose="clap" /></div>
          {win.first ? <><p>Món quà này bày lên kệ được đấy.</p><RewardList reward={INVITE_REWARDS[invite.id]} /></> : <p>Bé đã nhận quà của thư mời này rồi.</p>}
          <div className="row end"><Btn label="Các thư mời" onClick={() => go('thu-moi')} /><Btn kind="main" label="Bày quà lên kệ" onClick={() => go('trang-tri')} /></div>
        </Dialog>
      )}
    </main>
  )
}

const NONE: never[] = []
export function Invites() {
  const s = useSave(), { invites } = s, plan = useMemo(() => decorPlan(null, s.room), [s.room])
  return (
    <main className="page"><header className="bar"><Btn icon="back" label="Tủ đồ" bare onClick={() => go('tu-do')} /><h1>Thư mời</h1><span className="count">{invites.length}/{INVITES.length}</span><ViewSwitch /></header>
      <div className="scroll"><section className="preview" aria-label={`${s.princess} đang chờ`}><div><Views calm={s.settings.calm} plane={() => <PrincessPicture name={s.princess} outfit={s.outfit} backdrop={s.backdrop} />} solid={(ready, fail) => <Scene base="may" plain label={`${s.princess} trong 3D, kéo để xoay`} calm={s.settings.calm} onReady={ready} onFail={fail} show={{ plan, items: NONE, epoch: 'thu-moi', outfit: s.outfit, pose: 2, set: s.backdrop }} />} /></div></section>
        <p>Mỗi thư mời cho mượn đủ đồ. Phối thế nào cũng được, miễn đủ điều kiện.</p>
        <ul className="invites">{INVITES.map((i) => <li key={i.id}><button type="button" onClick={() => go(`thu-moi/${i.id}`)}><DollShot outfit={s.inviteDrafts[i.id] ?? s.outfit} backdrop={s.backdrop} /><b>{i.title}</b><span>{i.note.replace('Mây', () => s.princess)}</span>{invites.includes(i.id) && <i><Icon name="check" /><span className="sr">Đã xong</span></i>}</button></li>)}</ul></div>
    </main>
  )
}
