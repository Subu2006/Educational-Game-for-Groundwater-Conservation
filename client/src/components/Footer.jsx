// client/src/components/Footer.jsx
import React from 'react';
import { Droplets, Heart, Github, BookOpen } from 'lucide-react';

export default function Footer({ onOpenSyllabus }) {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-400 py-10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Column */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400">
                <Droplets className="w-4 h-4" />
              </div>
              <span className="font-bold text-white text-base">Aqua<span className="text-teal-400">Flow</span></span>
            </div>
            <p className="text-xs text-slate-400 max-w-md leading-relaxed">
              Educational Game for Groundwater Conservation, Management, and Sustainable Water Usage. 
              Designed and engineered for Advanced Web Development (INT222) capstone portfolio.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Scientific baseline: Central Ground Water Board (CGWB) & UNESCO IHP</span>
            </div>
          </div>

          {/* 4-Member Collaboration */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2.5">
              Team Work Breakdown
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li className="text-slate-300"><strong>Member 1:</strong> Frontend & UI/UX</li>
              <li className="text-slate-300"><strong>Member 2:</strong> Backend & API Services</li>
              <li className="text-slate-300"><strong>Member 3:</strong> Database & Data Layer</li>
              <li className="text-slate-300"><strong>Member 4:</strong> Simulation Engine & AI</li>
            </ul>
          </div>

          {/* Quick Academic Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-2.5">
              Academic Resources
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <button
                  onClick={onOpenSyllabus}
                  className="hover:text-teal-400 flex items-center gap-1.5 text-left transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Syllabus Mapping (Unit I - VI)
                </button>
              </li>
              <li>
                <a
                  href="/api/v1/health"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-teal-400 transition-colors"
                >
                  REST API Health Check
                </a>
              </li>
              <li>
                <span className="text-slate-500">Node v24 + Prisma + Mongoose + Socket.IO</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© 2026 AquaFlow Educational Project. Built for AWD INT222 Capstone Submission.</p>
          <div className="flex items-center gap-1 text-slate-400">
            <span>Engineered with precision for real-world environmental impact</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

