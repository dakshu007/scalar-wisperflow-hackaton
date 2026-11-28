import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, Navigate, Outlet } from 'react-router-dom'
import './styles.css'
import './workspace.css'
import { Capacitor } from '@capacitor/core'
import Assistant, { Tasks, Studio } from './pages/Assistant'
import { ToastProvider } from './components/ui'
import Landing from './pages/Landing'
import Home from './pages/Home'
import Hisaab from './pages/Hisaab'
import Helpers from './pages/Helpers'
import HelperPhone from './pages/HelperPhone'
import Stage from './pages/Stage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <ToastProvider>
        <Routes>
          <Route path="/" element={Capacitor.isNativePlatform() ? <Navigate to="/app" replace /> : <Landing />} />
          <Route path="/app" element={<div className="ghar-app"><Outlet /></div>}>
            <Route index element={<Assistant />} />
            <Route path="household" element={<Home />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="studio" element={<Studio />} />
            <Route path="hisaab" element={<Hisaab />} />
            <Route path="helpers" element={<Helpers />} />
          </Route>
          <Route path="/h/:id" element={<div className="ghar-app"><HelperPhone /></div>} />
          <Route path="/stage" element={<Stage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
)
