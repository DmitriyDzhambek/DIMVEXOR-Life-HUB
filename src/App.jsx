import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { BlogEditorProvider } from './context/BlogEditorContext.jsx'
import Contact from './pages/Contact.jsx'
import Development from './pages/Development.jsx'
import DirectionDetails from './pages/DirectionDetails.jsx'
import Home from './pages/Home.jsx'
import ImplementationDetails from './pages/ImplementationDetails.jsx'
import Implementations from './pages/Implementations.jsx'
import Ideas from './pages/Ideas.jsx'
import OwnerLogin from './pages/OwnerLogin.jsx'
import ProjectDetails from './pages/ProjectDetails.jsx'
import Roadmap from './pages/Roadmap.jsx'
import Studio from './pages/Studio.jsx'

/*
 * Порядок важен: сначала токены и общий каркас,
 * затем стили конкретных разделов, которые их уточняют.
 */
import './styles/tokens.css'
import './styles/controls.css'
import './styles/page.css'
import './styles/site-header.css'
import './App.css'
import './styles/development.css'
import './styles/editor.css'
import './styles/roadmap.css'
import './styles/implementations.css'
import './styles/ideas.css'
import './styles/contact.css'
import './styles/modern-home.css'
import './styles/directions.css'

function App() {
  return (
    <BrowserRouter>
      <BlogEditorProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/development" element={<Development />} />
          <Route path="/development/direction/:directionSlug" element={<DirectionDetails />} />
          <Route path="/development/:projectId" element={<ProjectDetails />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/roadmap" element={<Roadmap />} />
          <Route path="/implementation" element={<Implementations />} />
          <Route path="/implementation/:implementationId" element={<ImplementationDetails />} />
          <Route path="/ideas" element={<Ideas />} />
          {/* Скрытый служебный раздел: нет ссылок в меню, закрыт в robots.txt */}
          <Route path="/owner" element={<OwnerLogin />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BlogEditorProvider>
    </BrowserRouter>
  )
}

export default App
