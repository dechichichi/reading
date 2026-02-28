import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import ProjectDetail from './pages/ProjectDetail'
import ChapterView from './pages/ChapterView'
import Settings from './pages/Settings'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/project/:id" element={<ProjectDetail />} />
        <Route path="/project/:id/chapter/:chapterId" element={<ChapterView />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
