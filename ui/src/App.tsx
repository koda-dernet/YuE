import { Route, Routes } from 'react-router-dom'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import Generate from '@/pages/Generate'
import Finetune from '@/pages/Finetune'
import Evaluate from '@/pages/Evaluate'
import Settings from '@/pages/Settings'

export default function App() {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto px-8 py-6">
          <Routes>
            <Route path="/" element={<Generate />} />
            <Route path="/finetune" element={<Finetune />} />
            <Route path="/evaluate" element={<Evaluate />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
