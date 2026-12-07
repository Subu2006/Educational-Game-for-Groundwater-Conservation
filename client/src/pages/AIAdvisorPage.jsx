// client/src/pages/AIAdvisorPage.jsx
// Unit VI: AquaMentor AI with Vector Embeddings RAG Retrieval & Cited Evidence Sources
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Bot, Send, Sparkles, Activity, BookOpen, Cpu, Info } from 'lucide-react';

const SAMPLE_BASIN_CONTEXT = {
  scenarioTitle: 'Sample Basin (Unlogged Guest View)',
  currentWaterTable: 24.5,
  stageOfExtraction: 92.0,
  budget: 45000,
  waterQualityTds: 520,
  turn: 3,
  isSampleContext: true
};

function renderInlineBoldAndItalics(line) {
  const parts = String(line).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((seg, i) => {
    if (seg.startsWith('**') && seg.endsWith('**')) {
      return <strong key={i} className="font-bold text-white">{seg.slice(2, -2)}</strong>;
    }
    if (seg.startsWith('*') && seg.endsWith('*')) {
      return <em key={i} className="italic text-cyan-200">{seg.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{seg}</React.Fragment>;
  });
}

function FormattedAdvisorText({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-sm sm:text-base font-extrabold text-teal-300 pt-1">
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-teal-400 font-bold">•</span>
              <span>{renderInlineBoldAndItalics(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBoldAndItalics(line)}</p>;
      })}
    </div>
  );
}

const SUGGESTED_PROMPTS = [
  "Explain Darcy's Law and how groundwater flows underground.",
  "Why does over-pumping cause fluoride and arsenic contamination?",
  "How does the Ghyben-Herzberg coastal saltwater wedge work?",
  "What were India's 2025 CGWB Dynamic Ground Water Assessment figures?",
  "How do grid-connected solar pumps reduce over-pumping?",
  "Does boiling remove high nitrate (NO3-) from well water?"
];

export default function AIAdvisorPage() {
  const { isAuthenticated } = useAuth();
  const [aiStatus, setAiStatus] = useState(null);
  const [basinContext, setBasinContext] = useState(SAMPLE_BASIN_CONTEXT);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      source: 'RAG_VECTOR_EXPERT_ENGINE',
      content: `Hello! I am **AquaMentor (Neer AI)**, grounded in a curated CGWB & UNESCO Hydrogeology Knowledge Corpus via Vector Embeddings + Cosine Similarity Retrieval (RAG).

Ask any question about aquifers, Darcy's Law, coastal saltwater intrusion, BIS IS 10500 limits, or irrigation policy!`,
      topic: 'Welcome to AquaMentor AI'
    }
  ]);

  const [input, setInput] = useState('');
  const [mentorMode, setMentorMode] = useState('detailed'); // 'detailed' | 'socratic'
  const [preferredProvider, setPreferredProvider] = useState('auto'); // 'auto' | 'gemini' | 'openai' | 'local'
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/ai-advisor/status').then((res) => setAiStatus(res)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setBasinContext(SAMPLE_BASIN_CONTEXT);
      return;
    }
    api
      .get('/simulation/active')
      .then((res) => {
        if (res?.state) {
          setBasinContext({
            scenarioTitle: res.state.scenarioTitle || res.state.regionName || 'Active Basin Session',
            currentWaterTable: res.state.currentWaterTable,
            stageOfExtraction: res.state.stageOfExtraction,
            budget: res.state.budget,
            waterQualityTds: res.state.waterQualityTds,
            turn: res.state.turn,
            isSampleContext: false
          });
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleSend = async (queryText) => {
    const textToSend = queryText || input;
    if (!textToSend.trim() || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: textToSend }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai-advisor/ask', {
        question: textToSend,
        mode: mentorMode,
        preferredProvider,
        context: basinContext
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.answer,
          topic: res.topic,
          source: res.source,
          mentorPersona: res.mentorPersona,
          scenarioReview: res.scenarioReview,
          fallbackNotice: res.providerMeta?.fallbackNotice || null,
          retrievedSources: res.retrievedSources || []
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Error retrieving grounded explanation. Please retry.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
            AWD Unit VI: OpenAI / Gemini LLM + Vector Embeddings RAG
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <Bot className="w-8 h-8 text-teal-400" />
            AquaMentor (Neer AI) Grounded Tutor
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Retrieves top-matching hydrogeology &amp; CGWB reference chunks via semantic vector similarity before generating answers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setMentorMode('detailed')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                mentorMode === 'detailed' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Detailed RAG Tutor
            </button>
            <button
              type="button"
              onClick={() => setMentorMode('socratic')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                mentorMode === 'socratic' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Dr. Jal Socratic Mode
            </button>
          </div>

          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px]">
            {[
              { id: 'auto', label: 'Auto' },
              { id: 'gemini', label: 'Gemini' },
              { id: 'openai', label: 'OpenAI' },
              { id: 'local', label: 'Local RAG' }
            ].map((eng) => (
              <button
                key={eng.id}
                type="button"
                onClick={() => setPreferredProvider(eng.id)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition ${
                  preferredProvider === eng.id ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {eng.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 font-semibold text-teal-300">
            <Cpu className="w-4 h-4" /> AI Pipeline:
          </span>
          <span className={`px-2 py-0.5 rounded font-mono text-[11px] border ${aiStatus?.openaiConfigured ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-slate-950 text-slate-400 border-slate-800'}`}>
            OpenAI ({aiStatus?.openaiModel || 'gpt-4o-mini'}): {aiStatus?.openaiConfigured ? 'CONNECTED' : 'NOT SET'}
          </span>
          <span className={`px-2 py-0.5 rounded font-mono text-[11px] border ${aiStatus?.geminiConfigured ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-slate-950 text-slate-400 border-slate-800'}`}>
            Gemini ({aiStatus?.geminiModel || 'gemini-3.5-flash-lite'}): {aiStatus?.geminiConfigured ? 'CONNECTED' : 'NOT SET'}
          </span>
          <span className="px-2 py-0.5 rounded font-mono text-[11px] bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
            RAG Engine: ACTIVE
          </span>
        </div>
        <span className="text-[11px] text-slate-400 flex items-center gap-1">
          <Info className="w-3.5 h-3.5 text-cyan-400" />
          Context: <strong className="text-slate-200">{basinContext.scenarioTitle}</strong> ({basinContext.currentWaterTable} mbgl, {basinContext.stageOfExtraction}% SOE)
        </span>
      </div>

      {aiStatus && !aiStatus.externalLlmAvailable && (
        <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/30 text-[11px] text-amber-200">
          External LLM keys (`GEMINI_API_KEY` / `OPENAI_API_KEY`) are optional and currently unconfigured on this server. AquaMentor is serving verified answers from the built-in grounded TF-IDF Vector RAG engine.
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            className="text-left text-xs px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 flex items-center gap-1.5"
          >
            <Sparkles className="w-3 h-3 text-teal-400 flex-shrink-0" />
            <span>{prompt}</span>
          </button>
        ))}
      </div>

      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl min-h-[440px] max-h-[560px] overflow-y-auto space-y-4">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div key={idx} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}>
              <div className="flex items-center gap-2 text-[10px] text-slate-400 px-1">
                {isUser ? (
                  <span>You</span>
                ) : (
                  <>
                    <span className="font-bold text-teal-400">{m.mentorPersona || 'Neer AI'}</span>
                    <span>•</span>
                    <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 font-mono text-[9px] text-cyan-300">
                      {m.source}
                    </span>
                  </>
                )}
              </div>

              <div
                className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed max-w-[88%] ${
                  isUser
                    ? 'bg-teal-500 text-slate-950 font-medium rounded-br-none whitespace-pre-wrap'
                    : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                }`}
              >
                {isUser ? m.content : <FormattedAdvisorText text={m.content} />}

                {m.fallbackNotice && (
                  <div className="mt-2.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
                    Provider notice: {m.fallbackNotice}
                  </div>
                )}

                {m.retrievedSources?.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-800 space-y-1.5">
                    <div className="text-[11px] font-bold text-cyan-300 flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" /> Retrieved RAG Evidence Chunks:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {m.retrievedSources.map((src) => (
                        <span
                          key={src.id}
                          className="text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-300 px-2 py-0.5 rounded"
                        >
                          {src.title} ({src.source} • sim {src.similarity})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {m.scenarioReview && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-900 border border-teal-500/30 text-xs text-slate-300 space-y-1">
                    <div className="font-bold text-teal-300 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5" /> Basin Diagnostic Context:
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
            <span>Computing vector similarity & grounding response...</span>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about aquifers, coastal salinity, BIS nitrate limits, or CGWB 2025..."
          className="flex-1 px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 font-bold flex items-center gap-2 disabled:opacity-50"
        >
          <Send className="w-4 h-4" /> Ask
        </button>
      </form>
    </div>
  );
}
