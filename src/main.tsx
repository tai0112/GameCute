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
import { Album } from './screens/Album'
import { DecorRoute } from './screens/Decor'
import { Dress, Invites } from './screens/Dress'
import { Home } from './screens/Home'
import { Levels } from './screens/Levels'
import { Play } from './screens/Play'
import { initAudio } from './ui/audio'
import { openView } from './ui/view'
import { loadSave, useRoute, useSave } from './ui/store'

const Studio = lazy(() => import('./screens/Studio'))
const Online = lazy(() => import('./screens/Online'))
function App() {
  const [page, id] = useRoute().split('/')
  const { settings } = useSave()
  useEffect(() => { document.documentElement.classList.toggle('calm', settings.calm) }, [settings.calm])
  switch (page) {
    case 'studio': return <Suspense fallback={<p>Đang mở phòng 3D…</p>}><Studio /></Suspense>
    case 'choi-chung': case 'phong': case 'may-chu': return <Suspense fallback={<p>Đang mở sảnh…</p>}><Online page={page} code={id} /></Suspense>
    case 'man': return LEVEL.has(Number(id)) && Number(id) < 1000 ? <Play key={id} id={Number(id)} /> : <Levels />
    case 'trang-tri': return <DecorRoute id={id} />
    case 'tu-do': return <Dress />
    case 'thu-moi': { const i = INVITES.find((x) => x.id === id); return i ? <Dress key={i.id} invite={i} /> : <Invites /> }
    case 'album': return <Album />
    default: return <Home />
  }
}
void Promise.all([loadSave(), openView()]).then(() => { initAudio(); createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>) })
