// client/src/pages/QuizArena.jsx
import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  HelpCircle,
  Award,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Info
} from 'lucide-react';

export default function QuizArena({ onOpenAuth }) {
  const { isAuthenticated, refreshUser } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [quizResult, setQuizResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadQuizzes() {
      try {
        const res = await api.get('/quizzes');
        setQuizzes(res.quizzes || []);
      } catch (err) {
        console.error('Failed to load quizzes:', err);
      } finally {
        setLoading(false);
      }
    }
    loadQuizzes();
  }, []);

  const handleStartQuiz = async (quizId) => {
    try {
      const res = await api.get(`/quizzes/${quizId}`);
      setSelectedQuiz(res.quiz);
      setActiveQuestionIdx(0);
      setSelectedAnswers(new Array(res.quiz.questions.length).fill(null));
      setQuizResult(null);
    } catch (err) {
      alert('Error fetching quiz: ' + err.message);
    }
  };

  const handleSelectOption = (optionIndex) => {
    const updated = [...selectedAnswers];
    updated[activeQuestionIdx] = optionIndex;
    setSelectedAnswers(updated);
  };

  const handleSubmitQuiz = async () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/quizzes/submit', {
        quizId: selectedQuiz.id,
        answers: selectedAnswers
      });
      setQuizResult(res);
      if (res.percentage >= 80) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
      refreshUser();
    } catch (err) {
      alert(err.message || 'Error submitting quiz');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Quiz Catalog View */}
      {!selectedQuiz && (
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Knowledge Assessments</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
              Groundwater Science Quiz Arena
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Test your understanding of hydrogeology, recharge engineering, and water conservation policy to earn XP and rank up.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 shadow-xl transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-teal-400 bg-teal-500/10 px-2.5 py-0.5 rounded border border-teal-500/30 uppercase tracking-wider">
                      {quiz.topic}
                    </span>
                    <span className="text-xs text-slate-400">
                      {quiz._count?.questions || 4} Questions
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white mt-2.5">
                    {quiz.title}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {quiz.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                    <Award className="w-4 h-4" /> Earn up to +120 XP
                  </span>

                  <button
                    onClick={() => handleStartQuiz(quiz.id)}
                    className="px-4 py-1.5 rounded-xl text-xs font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 transition-all flex items-center gap-1.5 shadow-md shadow-teal-500/20"
                  >
                    Start Assessment <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Quiz Player */}
      {selectedQuiz && !quizResult && (
        <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                {selectedQuiz.topic} • Question {activeQuestionIdx + 1} of {selectedQuiz.questions.length}
              </span>
              <h3 className="text-lg font-bold text-white mt-0.5">{selectedQuiz.title}</h3>
            </div>

            <button
              onClick={() => setSelectedQuiz(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Exit Quiz
            </button>
          </div>

          {/* Current Question */}
          <div className="space-y-4">
            <h4 className="text-base sm:text-lg font-semibold text-white leading-relaxed">
              {selectedQuiz.questions[activeQuestionIdx]?.question}
            </h4>

            {/* Multiple Choice Options */}
            <div className="space-y-2.5">
              {selectedQuiz.questions[activeQuestionIdx]?.options.map((opt, optIdx) => {
                const isSelected = selectedAnswers[activeQuestionIdx] === optIdx;
                return (
                  <button
                    key={optIdx}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`w-full text-left p-3.5 rounded-xl border text-sm transition-all flex items-center gap-3 ${
                      isSelected
                        ? 'bg-teal-950/50 border-teal-500 text-white shadow-md shadow-teal-500/10'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border flex-shrink-0 ${
                      isSelected
                        ? 'bg-teal-500 text-slate-950 border-teal-400'
                        : 'border-slate-700 text-slate-400'
                    }`}>
                      {String.fromCharCode(65 + optIdx)}
                    </div>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <button
              disabled={activeQuestionIdx === 0}
              onClick={() => setActiveQuestionIdx(activeQuestionIdx - 1)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-30"
            >
              Previous
            </button>

            {activeQuestionIdx < selectedQuiz.questions.length - 1 ? (
              <button
                disabled={selectedAnswers[activeQuestionIdx] === null}
                onClick={() => setActiveQuestionIdx(activeQuestionIdx + 1)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 transition-all disabled:opacity-40"
              >
                Next Question
              </button>
            ) : (
              <button
                disabled={submitting || selectedAnswers.some((a) => a === null)}
                onClick={handleSubmitQuiz}
                className="px-6 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-md shadow-teal-500/20 transition-all disabled:opacity-40"
              >
                {submitting ? 'Evaluating...' : 'Submit & Grade Quiz'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quiz Results Review View */}
      {quizResult && (
        <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-6">
          <div className="text-center pb-6 border-b border-slate-800">
            <div className="w-16 h-16 mx-auto rounded-full bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 mb-3">
              <Award className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-extrabold text-white">Quiz Evaluation Completed</h3>
            <p className="text-sm text-slate-400 mt-1">
              You scored <strong className="text-teal-400 font-mono">{quizResult.score} / {quizResult.totalQuestions}</strong> ({quizResult.percentage}%)
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <span className={`text-xs font-bold px-3 py-1 rounded-full border ${
                quizResult.passed ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
              }`}>
                {quizResult.passed ? 'PASSED (Certification Level)' : 'RETRY RECOMMENDED'}
              </span>
              <span className="text-xs font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full">
                +{quizResult.netXpAward ?? quizResult.totalXpEarned} XP Earned
              </span>
            </div>
          </div>

          {/* Detailed Question Explanations */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300">Detailed Hydrogeological Feedback</h4>
            {quizResult.reviewDetails?.map((detail, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-xl border text-xs space-y-2 ${
                  detail.isCorrect ? 'bg-slate-950/80 border-slate-800' : 'bg-rose-950/20 border-rose-900/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-white">{idx + 1}. {detail.question}</span>
                  {detail.isCorrect ? (
                    <span className="flex items-center gap-1 text-emerald-400 font-bold flex-shrink-0">
                      <CheckCircle2 className="w-4 h-4" /> Correct
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-400 font-bold flex-shrink-0">
                      <XCircle className="w-4 h-4" /> Incorrect
                    </span>
                  )}
                </div>

                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
                  <strong className="text-teal-300">Scientific Rationale: </strong>
                  {detail.explanation}
                </div>

                {detail.practicalTip && (
                  <div className="text-[11px] text-amber-300/90 pl-1">
                    💡 <em>Field Tip: {detail.practicalTip}</em>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-between">
            <button
              onClick={() => setSelectedQuiz(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700"
            >
              Back to Quiz Arena
            </button>
            <button
              onClick={() => handleStartQuiz(selectedQuiz.id)}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-teal-500 text-slate-950 hover:bg-teal-400 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Retake Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

