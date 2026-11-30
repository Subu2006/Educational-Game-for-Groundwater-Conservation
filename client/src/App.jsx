// client/src/App.jsx
import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import SyllabusModal from './components/SyllabusModal';

import Home from './pages/Home';
import GameSimulator from './pages/GameSimulator';
import DropByDropPage from './pages/DropByDropPage';
import AquaSanctumPage from './pages/AquaSanctumPage';
import Missions from './pages/Missions';
import HydroLabPage from './pages/HydroLabPage';
import Village3DPage from './pages/Village3DPage';
import QuizArena from './pages/QuizArena';
import LiveClassroom from './pages/LiveClassroom';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AIAdvisorPage from './pages/AIAdvisorPage';
import WaterAuditPage from './pages/WaterAuditPage';

export default function App() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syllabusModalOpen, setSyllabusModalOpen] = useState(false);

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenSyllabus={() => setSyllabusModalOpen(true)}
      />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home onOpenAuth={() => setAuthModalOpen(true)} onOpenSyllabus={() => setSyllabusModalOpen(true)} />} />
          <Route path="/simulator" element={<GameSimulator onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/drop-by-drop" element={<DropByDropPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/sanctuary" element={<AquaSanctumPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/missions" element={<Missions onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/hydro-lab" element={<HydroLabPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/village-3d" element={<Village3DPage />} />
          <Route path="/quizzes" element={<QuizArena onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/classroom" element={<LiveClassroom onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/dashboard" element={<StudentDashboard onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/teacher" element={<TeacherDashboard onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/admin" element={<AdminDashboard onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/ai-advisor" element={<AIAdvisorPage />} />
          <Route path="/water-audit" element={<WaterAuditPage onOpenAuth={() => setAuthModalOpen(true)} />} />
        </Routes>
      </main>

      <Footer onOpenSyllabus={() => setSyllabusModalOpen(true)} />

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
      <SyllabusModal isOpen={syllabusModalOpen} onClose={() => setSyllabusModalOpen(false)} />
    </div>
  );
}
