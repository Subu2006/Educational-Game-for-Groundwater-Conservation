// client/src/components/Navbar.jsx
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Droplets,
  Layers,
  Award,
  HelpCircle,
  Users,
  Bot,
  Calculator,
  User,
  LogOut,
  BookOpen,
  Shield,
  Sparkles
} from 'lucide-react';

export default function Navbar({ onOpenAuth, onOpenSyllabus }) {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-400 p-0.5 shadow-lg shadow-teal-500/20 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Droplets className="w-5 h-5 text-teal-400 animate-pulse-slow" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-lg tracking-tight text-white">Aqua<span className="text-teal-400">Flow</span></span>
              <span className="text-[10px] font-semibold bg-teal-500/10 text-teal-300 border border-teal-500/30 px-1.5 py-0.5 rounded uppercase tracking-wider">AWD</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-none">Groundwater Simulator</p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            to="/simulator"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              isActive('/simulator')
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Layers className="w-4 h-4 text-teal-400" />
            Simulator
          </Link>

          <Link
            to="/missions"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              isActive('/missions')
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Shield className="w-4 h-4 text-cyan-400" />
            Missions
          </Link>

          <Link
            to="/quizzes"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              isActive('/quizzes')
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-amber-400" />
            Quiz Arena
          </Link>

          <Link
            to="/classroom"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              isActive('/classroom')
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Users className="w-4 h-4 text-indigo-400" />
            Live Cohort
          </Link>

          <Link
            to="/ai-advisor"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              isActive('/ai-advisor')
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Bot className="w-4 h-4 text-emerald-400" />
            AquaMentor AI
          </Link>

          <Link
            to="/water-audit"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              isActive('/water-audit')
                ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Calculator className="w-4 h-4 text-blue-400" />
            RWH Audit
          </Link>

          {user?.role === 'TEACHER' || user?.role === 'ADMIN' ? (
            <Link
              to="/teacher"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                isActive('/teacher')
                  ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                  : 'text-purple-300 hover:text-white hover:bg-purple-900/30'
              }`}
            >
              <Award className="w-4 h-4 text-purple-400" />
              Teacher Portal
            </Link>
          ) : null}
        </nav>

        {/* Action Controls & User Status */}
        <div className="flex items-center gap-2.5">
          {/* Syllabus Mapping Modal Trigger */}
          <button
            onClick={onOpenSyllabus}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-teal-300 border border-teal-500/30 transition-all shadow-sm hover:shadow-teal-500/20"
            title="AWD INT222 Syllabus Mapping & Viva Defense"
          >
            <BookOpen className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden sm:inline">AWD Syllabus</span>
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              {/* Gamification Level & XP Badge */}
              <div className="hidden lg:flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-2.5 py-1 rounded-lg">
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-medium">Lvl {user?.level || 1} • {user?.totalXp || 0} XP</div>
                  <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 rounded-full"
                      style={{ width: `${Math.min(100, ((user?.totalXp || 0) % 200) / 2)}%` }}
                    />
                  </div>
                </div>
                <div className="w-7 h-7 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center font-bold text-xs border border-teal-500/40">
                  {user?.waterConservationScore || 50}
                </div>
              </div>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sm font-medium transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-600 to-teal-500 flex items-center justify-center text-white font-bold text-xs">
                    {user?.fullName?.charAt(0) || 'U'}
                  </div>
                  <span className="hidden sm:inline text-xs font-medium text-slate-200">{user?.fullName?.split(' ')[0]}</span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl py-1.5 z-50 text-sm">
                    <div className="px-3 py-2 border-b border-slate-800">
                      <p className="font-semibold text-white">{user?.fullName}</p>
                      <p className="text-xs text-slate-400">{user?.email}</p>
                      <span className="inline-block mt-1 text-[10px] font-semibold bg-teal-500/10 text-teal-400 border border-teal-500/30 px-1.5 py-0.2 rounded uppercase">
                        {user?.role}
                      </span>
                    </div>

                    <Link
                      to="/dashboard"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-slate-800 text-slate-300 hover:text-white"
                    >
                      <User className="w-4 h-4 text-teal-400" />
                      Student Dashboard
                    </Link>

                    {user?.role === 'TEACHER' && (
                      <Link
                        to="/teacher"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 hover:bg-slate-800 text-purple-300 hover:text-white"
                      >
                        <Award className="w-4 h-4 text-purple-400" />
                        Teacher Portal
                      </Link>
                    )}

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 text-rose-400 hover:bg-rose-500/10 border-t border-slate-800 mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-md shadow-teal-500/20 transition-all hover:scale-105"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
