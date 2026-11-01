// client/src/pages/AIAdvisorPage.jsx
// Unit VI: AI Groundwater Learning Assistant (AquaMentor AI)
import React, { useState } from 'react';
import { api } from '../services/api';
import {
  Bot,
  Send,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Droplets,
  Layers,
  Activity
} from 'lucide-react';

const SUGGESTED_PROMPTS = [
  "Explain Darcy's Law and how groundwater flows underground.",
  "Why does over-pumping cause fluoride and arsenic contamination?",
  "How does precision drip irrigation save 50% water compared to flood irrigation?",
  "What is the difference between an unconfined and a confined aquifer?",
  "What does Central Ground Water Board (CGWB) Over-Exploited status mean?",
  "What is an artificial recharge shaft and when should it be constructed?"
];

export default function AIAdvisorPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      source: 'AQUAMENTOR_EXPERT_SYSTEM',
      content: `Hello! I am **AquaMentor AI**, your dedicated groundwater hydrology and environmental engineering guide.

I can explain the scientific equations behind groundwater movement, diagnose trade-offs in your simulation turns, or clarify why deep aquifer mining causes geogenic fluoride leaching.

Select one of the suggested topics below or ask any question about groundwater conservation!`,
      topic: 'Welcome to AquaMentor AI'
    }
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async (queryText) => {
    const textToSend = queryText || input;
    if (!textToSend.trim() || loading) return;

    const userMsg = { role: 'user', content: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai-advisor/ask', {
        question: textToSend,
        context: {
          currentWaterTable: 24.5,
          stageOfExtraction: 92.0,
          budget: 45000,
          turn: 3
        }
      });

      const assistantMsg = {
        role: 'assistant',
        content: res.answer,
        topic: res.topic,
        source: res.source,
        scenarioReview: res.scenarioReview
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, I encountered an issue processing your query. Please try again.',
          error: true
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-teal-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
            AWD Unit VI: LLM & Heuristic Expert Integration
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
          <Bot className="w-8 h-8 text-teal-400" />
          AquaMentor AI Hydrology Guide
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Intelligent conversational tutor trained on hydrogeological physics, Central Ground Water Board guidelines, and sustainable watershed management.
        </p>
      </div>

      {/* Suggested Prompt Chips */}
      <div className="flex flex-wrap gap-2 pt-2">
        {SUGGESTED_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            className="text-left text-xs px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-all flex items-center gap-1.5"
          >
            <Sparkles className="w-3 h-3 text-teal-400 flex-shrink-0" />
            <span>{prompt}</span>
          </button>
        ))}
      </div>

      {/* Chat Messages Log */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl min-h-[460px] max-h-[560px] overflow-y-auto space-y-4">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={idx}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
            >
              <div className="flex items-center gap-2 text-[10px] text-slate-400 px-1">
                {isUser ? (
                  <span>You</span>
                ) : (
                  <>
                    <span className="font-bold text-teal-400">AquaMentor</span>
                    <span className="text-slate-600">•</span>
                    <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 font-mono text-[9px] text-cyan-300">
                      {m.source || 'HYDROLOGY_ENGINE'}
                    </span>
                  </>
                )}
              </div>

              <div
                className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed max-w-[85%] whitespace-pre-wrap ${
                  isUser
                    ? 'bg-teal-500 text-slate-950 font-medium rounded-br-none shadow-md'
                    : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none shadow-md'
                }`}
              >
                {m.content}

                {/* Scenario Review Diagnosis Callout */}
                {m.scenarioReview && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-900 border border-teal-500/30 text-xs text-slate-300 space-y-1">
                    <div className="font-bold text-teal-300 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5" /> Simulation Diagnostic:
                    </div>
                    <div>{m.scenarioReview}</div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-teal-400 p-2">
            <div className="w-4 h-4 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
            <span>Consulting hydrogeological knowledge base...</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about aquifers, recharge shafts, Darcy's law, or crop water footprints..."
          className="flex-1 px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 shadow-md"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-bold transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-teal-500/20"
        >
          <Send className="w-4 h-4" />
          <span>Ask</span>
        </button>
      </form>
    </div>
  );
}
