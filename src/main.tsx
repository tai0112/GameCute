import { lazy, Suspense } from 'react'
import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/vietnamese-700.css'
import '@fontsource/baloo-2/latin-700.css'
import '@fontsource/nunito/vietnamese-600.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/vietnamese-800.css'
import '@fontsource/nunito/latin-800.css'
import './style.css'
import { INVITES } from './data/fashion'
import { LEVEL } from './data/levels'
import { Home } from './screens/Home'
import { initAudio } from './ui/audio'
import { openView } from './ui/view'
import { loadSave, useRoute, useSave } from './ui/store'

const Studio = lazy(() => import('./screens/Studio'))
const Online = lazy(() => import('./screens/Online'))
const Play = lazy(() => import('./screens/Play').then((m) => ({ default: m.Play })))
const Levels = lazy(() => import('./screens/Levels').then((m) => ({ default: m.Levels })))
const DecorRoute = lazy(() => import('./screens/Decor').then((m) => ({ default: m.DecorRoute })))
const Dress = lazy(() => import('./screens/Dress').then((m) => ({ default: m.Dress })))
const Invites = lazy(() => import('./screens/Dress').then((m) => ({ default: m.Invites })))
const Album = lazy(() => import('./screens/Album').then((m) => ({ default: m.Album })))
const Loading = ({ text = 'Đang mở…' }: { text?: string }) => <main className="pageLoading" role="status"><span>{text}</span></main>
const WAIT = <Loading />
function App() {
  const [page, id] = useRoute().split('/')
  const { settings } = useSave()
  useEffect(() => { document.documentElement.classList.toggle('calm', settings.calm) }, [settings.calm])
  switch (page) {
    case 'studio': return <Suspense fallback={<Loading text="Đang mở phòng…" />}><Studio /></Suspense>
    case 'choi-chung': case 'phong': case 'may-chu': return <Suspense fallback={<Loading text="Đang mở sảnh…" />}><Online page={page} code={id} /></Suspense>
    case 'man': return <Suspense fallback={WAIT}>{LEVEL.has(Number(id)) && Number(id) < 1000 ? <Play key={id} id={Number(id)} /> : <Levels />}</Suspense>
    case 'trang-tri': return <Suspense fallback={WAIT}><DecorRoute id={id} /></Suspense>
    case 'tu-do': return <Suspense fallback={WAIT}><Dress /></Suspense>
    case 'thu-moi': { const i = INVITES.find((x) => x.id === id); return <Suspense fallback={WAIT}>{i ? <Dress key={i.id} invite={i} /> : <Invites />}</Suspense> }
    case 'album': return <Suspense fallback={WAIT}><Album /></Suspense>
    default: return <Home />
  }
}
void Promise.all([loadSave(), openView()]).then(() => { initAudio(); createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>) })
