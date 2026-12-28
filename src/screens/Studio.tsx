import { useMemo, useRef, useState } from 'react'
import { CosmeticIcon } from '../art/Cosmetic'
import { COSMETIC, COSMETICS } from '../data/cosmetics'
import { CAP, MAX, challenge, nameOf, remaining, type Board } from '../engine/studio'
import { go, update, useSave } from '../ui/store'
import { Dialog } from '../ui/common'
import { Stage, Tray, type StageApi } from '../ui/Stage'
import { play } from '../ui/audio'
import './studio.css'

export default function Studio() {
  const { studio: s, settings } = useSave()
  const save = (patch: Partial<typeof s>) => update({ studio: { ...s, ...patch } })
  const [preview, showPreview] = useState(false)
  const [assist, guide] = useState(false)
  const [free, setFree] = useState(false),
    [focus, setFocus] = useState(0),
    [angle, turn] = useState(0)
  const [msg, say] = useState(''),
    [chosen, choose] = useState(''),
    [source, lift] = useState(-1)
  const [flat, setFlat] = useState(false)
  const stage = useRef<StageApi>(null)
  const g = useMemo(() => challenge(s.level), [s.level])
  const size = free ? s.size : Math.ceil(g.target.length / CAP)
  const board = free
    ? s.free.slice(0, size * CAP)
    : (s.drafts[s.level] ?? Array<string | null>(g.target.length).fill(null))
  const bag = free ? COSMETICS.map((m) => m.id) : remaining(g.bag, board)
  const model = source >= 0 ? board[source] : bag.includes(chosen) ? chosen : free ? null : bag[0]
  const done = !free && !bag.length
  const hint = board.flatMap((id, i) => (!id && model && (free || g.fits(i, model)) ? [i] : []))
  const marks = free || s.level <= 5 || assist ? hint : []
  const chapter = free ? 0 : Math.floor((s.level - 1) / 10)
  function reset() {
    guide(false)
    choose('')
    lift(-1)
    say('')
    setFocus(0)
    turn(0)
  }
  function pet() {
    save({ hearts: s.hearts + 1 })
    play('tap')
    say(
      ['Meo! Mochi thích được gãi cằm ♥', 'Rừ rừ… Thêm chút nữa nhé!', 'Mochi dụi đầu vào tay bạn ♥'][
        s.hearts % 3
      ],
    )
  }
  function commit(next: Board) {
    guide(false)
    if (free) save({ free: [...next, ...s.free.slice(next.length)] })
    else {
      const won = next.every(Boolean)
      save({
        drafts: { ...s.drafts, [s.level]: next },
        stars: won && !s.stars.includes(s.level) ? [...s.stars, s.level] : s.stars,
      })
      if (won) play('win')
    }
    lift(-1)
    choose('')
    say('')
    play('place')
  }
  function act(i: number, id = model) {
    if (i === -1) {
      pet()
      return
    }
    if (i >= board.length || done) return
    if (!flat && focus === -1) {
      setFocus(Math.floor(i / CAP))
      return
    }
    const next = [...board]
    if (board[i]) {
      if (!free) {
        say(COSMETIC.get(board[i]!)!.name + ' đã ở đúng chỗ.')
        return
      }
      if (source >= 0) {
        next[i] = board[source]
        next[source] = board[i]
        commit(next)
      } else {
        lift(i)
        choose('')
        say('Chọn ô để di chuyển hoặc đổi chỗ.')
        play('lift')
      }
      return
    }
    if (!id) {
      say('Chọn mỹ phẩm trong giỏ trước nhé!')
      return
    }
    if (!free && (!bag.includes(id) || !g.fits(i, id))) {
      say('Ô này cần ' + g.label(g.target[i]) + '.')
      return
    }
    if (source >= 0) next[source] = null
    next[i] = id
    commit(next)
  }
  const title = done
    ? 'Kệ xinh quá! Bạn đã hoàn thành màn này.'
    : msg ||
      (model
        ? COSMETIC.get(model)!.name + (free ? '' : ' · ' + g.label(model))
        : 'Chọn một món rồi chạm lên kệ')
  function select(id: string) {
    choose(id)
    lift(-1)
    say('')
    play('lift')
  }
  return (
    <main className="studio">
      <header>
        <button onClick={() => go('')} aria-label="Về phòng">
          ‹
        </button>
        <button
          aria-pressed={!free}
          onClick={() => {
            reset()
            setFree(false)
          }}
        >
          Thử thách
        </button>
        <button
          aria-pressed={free}
          onClick={() => {
            reset()
            setFree(true)
          }}
        >
          Tự do
        </button>
        <button onClick={pet} aria-label="Vuốt ve Mochi">
          ♥ {s.hearts}
        </button>
      </header>
      <section>
        {free ? (
          <select
            aria-label="Cỡ phòng"
            value={size}
            onChange={(e) => {
              reset()
              save({ size: +e.target.value })
            }}
          >
            {['Nhỏ', 'Vừa', 'Lớn'].map((t, i) => (
              <option key={t} value={i + 1}>
                {t} · {(i + 1) * CAP} ô
              </option>
            ))}
          </select>
        ) : (
          <select
            aria-label="Chọn màn"
            value={s.level}
            onChange={(e) => {
              reset()
              save({ level: +e.target.value })
            }}
          >
            {Array.from({ length: MAX }, (_, j) => (
              <option key={j} value={j + 1}>
                {s.stars.includes(j + 1) ? '★ ' : ''}Màn {j + 1} · {nameOf(j + 1)}
              </option>
            ))}
          </select>
        )}
        <strong>
          {free ? 'Phòng của Mây' : g.rule} · {board.filter(Boolean).length}/{board.length}
        </strong>
      </section>
      {preview && (
        <Dialog title={g.rule + ' · Màn ' + s.level} onClose={() => showPreview(false)}>
          <p>Đây là một cách xếp đúng. Chọn Gợi ý để Mochi chỉ ô cho món đang cầm.</p>
          {Array.from({ length: size }, (_, k) => (
            <div key={k}>
              <h3>Kệ {k + 1}</h3>
              <div className="flat">
                {g.target.slice(k * CAP, k * CAP + CAP).map((id, i) => (
                  <span key={i} title={g.label(id)}>
                    <CosmeticIcon model={id} size={0.54} />
                    <small>{g.label(id)}</small>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </Dialog>
      )}
      <Stage
        api={stage}
        board={board}
        size={size}
        chapter={chapter}
        focus={focus}
        onFocus={setFocus}
        angle={angle}
        onTurn={turn}
        calm={settings.calm}
        marks={marks}
        shelfHint={hint}
        pet={s.hearts}
        flat={flat}
        onFlat={setFlat}
        onCell={act}
      >
        {!free && (
          <button className="flatSwitch sample" onClick={() => showPreview(true)}>
            Xem mẫu
          </button>
        )}
      </Stage>
      <section aria-live="polite">
        <b>{title}</b>
        {source >= 0 ? (
          <button
            onClick={() => {
              const next = [...board]
              next[source] = null
              commit(next)
            }}
          >
            Cất đi
          </button>
        ) : (
          !done && (
            <button
              onClick={() => {
                if (hint.length) {
                  guide(true)
                  setFocus(Math.floor(hint[0] / CAP))
                  say('Chạm ô xanh để đặt đồ nhé!')
                } else if (!model) say('Chọn mỹ phẩm trong giỏ trước nhé!')
                else say('Kệ đầy rồi. Chạm vào món để cất đi.')
              }}
            >
              Gợi ý
            </button>
          )
        )}
      </section>
      {done ? (
        <footer>
          <button
            onClick={() => {
              reset()
              const drafts = { ...s.drafts }
              delete drafts[s.level]
              save({ drafts })
            }}
          >
            Chơi lại
          </button>
          <button
            aria-pressed="true"
            onClick={() => {
              reset()
              save({ level: (s.level % MAX) + 1 })
            }}
          >
            {s.level === MAX ? 'Về màn 1' : 'Màn tiếp theo'}
          </button>
        </footer>
      ) : (
        <Tray bag={bag} model={model} onSelect={select} onDrop={(x, y, id) => {
          const i = stage.current?.pick(x, y)
          if (i !== undefined) act(i, id)
        }} />
      )}
    </main>
  )
}
