
import React, { useState, useEffect, useRef } from 'react';
import { ReadingTestContent, TestType, TestResult, Language } from '../types';
import { GeminiService } from '../services/geminiService';
import { TestHeader } from './TestHeader';
import { TestCompleteModal } from './TestCompleteModal';
import { translations } from '../translations';

interface ReadingTestProps {
  data: ReadingTestContent;
  onComplete: () => void;
  onSaveResult?: (result: TestResult) => void;
  userName?: string;
  lang: Language;
}

export const ReadingTest: React.FC<ReadingTestProps> = ({ data, onComplete, onSaveResult, userName, lang }) => {
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [explanations, setExplanations] = useState<Record<number, string>>({});
  const [loadingExplanation, setLoadingExplanation] = useState<number | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  const t = translations[lang];

  // Timer: 60 minutes for 3 sections
  const initialTime = 60 * 60;
  const [secondsRemaining, setSecondsRemaining] = useState(initialTime);
  
  // Ref to ensure we only save once
  const savedRef = useRef(false);

  const currentSection = data.sections[currentSectionIndex];

  // Calculate scores (internal only)
  const totalQuestions = data.sections.reduce((acc, sec) => acc + sec.questions.length, 0);
  const answeredCount = Object.keys(answers).length;
  const progressPercent = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  const score = Object.keys(answers).filter(id => {
    for (const sec of data.sections) {
      const q = sec.questions.find(q => q.id === Number(id));
      if (q) return answers[Number(id)] === q.correctAnswer;
    }
    return false;
  }).length;

  useEffect(() => {
    if (submitted) return;

    const timer = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setSubmitted(true); 
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [submitted]);

  // Handle saving result when submitted changes to true
  useEffect(() => {
    if (submitted && !savedRef.current && onSaveResult) {
      savedRef.current = true;
      setShowSummary(true); // Show modal on submission
      onSaveResult({
        id: Date.now().toString(),
        date: new Date().toISOString(),
        type: TestType.READING,
        score: score,
        maxScore: totalQuestions,
        userAnswers: answers, // Save answers
        resultsHidden: true, // Hide results
        feedback: "Contact center for results."
      });
    }
  }, [submitted, onSaveResult, score, totalQuestions, answers]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getTimeTaken = () => {
    const taken = initialTime - secondsRemaining;
    return formatTime(taken);
  };

  const handleSelect = (questionId: number, option: string) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [questionId]: option }));
  };

  // Check if a section is fully completed
  const isSectionComplete = (section: typeof data.sections[0]) => {
    if (section.questions.length === 0) return false;
    return section.questions.every(q => answers[q.id] !== undefined);
  };

  return (
    <div className="flex flex-col min-h-screen lg:h-screen lg:overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors">
      <TestHeader 
        title={`${t.reading} Test`}
        onExit={onComplete}
        onSubmit={() => setSubmitted(true)}
        isSubmitted={submitted}
        timeLeft={formatTime(secondsRemaining)}
        userName={userName}
        lang={lang}
      />
      
      <TestCompleteModal 
        isOpen={showSummary}
        score={score}
        maxScore={totalQuestions}
        timeTaken={getTimeTaken()}
        onReview={() => setShowSummary(false)}
        onExit={onComplete}
        type="Reading"
        lang={lang}
      />

      {/* Tabs Navigation & Progress Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-16 md:top-20 lg:static z-40 shadow-sm lg:shadow-none transition-colors">
         {/* Tabs */}
         <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1 md:pb-0">
            {data.sections.map((sec, idx) => {
               const isComplete = isSectionComplete(sec);
               return (
                 <button
                    key={sec.id}
                    onClick={() => setCurrentSectionIndex(idx)}
                    className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-all border flex items-center gap-2 ${
                       currentSectionIndex === idx 
                       ? 'bg-slate-800 dark:bg-slate-700 text-white border-slate-800 dark:border-slate-700 shadow-md transform scale-105' 
                       : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                 >
                    {t.passage} {idx + 1}
                    {isComplete && !submitted && (
                      <svg className="w-4 h-4 text-green-500 bg-green-100 dark:bg-green-900/40 rounded-full p-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
                    )}
                 </button>
               );
            })}
         </div>

         {/* Progress Bar */}
         <div className="flex items-center gap-3 w-full md:w-auto min-w-[200px] md:max-w-xs">
            <div className="flex-1">
                <div className="flex justify-between mb-1">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{t.totalProgress}</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{answeredCount}/{totalQuestions} ({Math.round(progressPercent)}%)</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 border border-slate-100 dark:border-slate-700 overflow-hidden">
                    <div 
                        className="bg-green-500 h-2.5 rounded-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(34,197,94,0.3)] relative" 
                        style={{ width: `${progressPercent}%` }}
                    >
                       <div className="absolute top-0 left-0 right-0 bottom-0 bg-white/20 animate-pulse"></div>
                    </div>
                </div>
            </div>
         </div>
      </div>

      {/* Main Content: Column on Mobile, Row on Desktop */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden animate-fade-in">
        
        {/* Passage Pane */}
        <div className="w-full lg:w-1/2 bg-slate-100 dark:bg-slate-900 p-4 md:p-8 lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-slate-300 dark:border-slate-800">
          <div className="bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">{currentSection.title}</h2>
            <div className="prose prose-slate dark:prose-invert max-w-none text-lg leading-loose text-slate-800 dark:text-slate-300 font-serif">
                {currentSection.passage.split('\n').map((para, idx) => (
                  <p key={idx} className="mb-4">{para}</p>
                ))}
            </div>
          </div>
        </div>

        {/* Questions Pane */}
        <div className="w-full lg:w-1/2 bg-white dark:bg-slate-900 p-4 md:p-8 lg:overflow-y-auto">
          {submitted && (
             <div className="mb-8 p-4 bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-600 rounded-r flex justify-between items-center shadow-sm">
                <div>
                    <span className="font-bold text-yellow-900 dark:text-yellow-300 text-lg block">{t.testSubmitted}</span>
                    <span className="text-sm text-yellow-700 dark:text-yellow-400">{t.visitCenter}</span>
                </div>
             </div>
          )}

          <div className="max-w-2xl mx-auto space-y-8 pb-12">
            {currentSection.questions.map((q, idx) => {
              const userAnswer = answers[q.id];

              return (
                <div key={q.id} className="p-4 md:p-6 rounded-xl border-2 transition-all border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700">
                  <p className="font-bold text-slate-800 dark:text-slate-200 mb-4 text-base md:text-lg"><span className="bg-slate-800 dark:bg-slate-700 text-white px-2 py-0.5 rounded mr-3 text-sm">{q.id}</span>{q.text}</p>
                  <div className="space-y-3 pl-0 md:pl-11">
                    {q.options?.map(opt => (
                      <button
                        key={opt}
                        onClick={() => handleSelect(q.id, opt)}
                        disabled={submitted}
                        className={`w-full text-left px-4 py-3 md:px-5 rounded-lg border transition text-sm md:text-base relative
                          ${submitted 
                            ? (userAnswer === opt ? 'bg-slate-200 dark:bg-slate-700 border-slate-400 text-slate-900 dark:text-slate-200 font-semibold' : 'border-slate-100 dark:border-slate-800 opacity-50')
                            : (userAnswer === opt ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 text-blue-800 dark:text-blue-200 shadow-sm' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300')
                          }
                        `}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
