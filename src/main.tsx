import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import './styles.css'
import './app/app.css'
import { AppRoot, Shell } from './app/shell/Shell'
import { Toasts } from './app/ui/kit'
import Home from './app/screens/Home'
import People from './app/screens/People'
import Ledger from './app/screens/Ledger'
import Ask from './app/screens/Ask'
import HelperPhone from './app/screens/HelperPhone'
import Landing from './pages/Landing'
import Stage from './pages/Stage'
import Listen from './pages/Listen'
import SlipPage from './pages/Slip'
import DoorPage from './pages/Door'

const app = (node: JSX.Element, welcome = false) => <AppRoot welcome={welcome}><Toasts>{node}</Toasts></AppRoot>

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/" element={Capacitor.isNativePlatform() ? <Navigate to="/app" replace /> : <Landing />} />
        <Route path="/app" element={app(<Shell />, true)}>
          <Route index element={<Home />} />
          <Route path="people" element={<People />} />
          <Route path="ledger" element={<Ledger />} />
          <Route path="ask" element={<Ask />} />
          {/* Older links keep working. */}
          <Route path="household" element={<Navigate to="/app" replace />} />
          <Route path="hisaab" element={<Navigate to="/app/ledger" replace />} />
          <Route path="helpers" element={<Navigate to="/app/people" replace />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>
        <Route path="/h/:id" element={app(<HelperPhone />)} />
        <Route path="/stage" element={<Stage />} />
        {/* Tap-to-listen page a helper opens from WhatsApp; the note is in the link's #. */}
        <Route path="/n" element={app(<Listen />)} />
        {/* The monthly pay slip a helper keeps; the slip is in the link's # too. */}
        <Route path="/p" element={app(<SlipPage />)} />
        <Route path="/d" element={app(<DoorPage />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
