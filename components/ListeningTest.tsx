
import React, { useState, useEffect, useRef } from 'react';
import { ListeningTestContent, TestType, TestResult, Language } from '../types';
import { TestHeader } from './TestHeader';
import { TestCompleteModal } from './TestCompleteModal';
import { translations } from '../translations';

interface ListeningTestProps {
  data: ListeningTestContent;
  onComplete: () => void;
  onSaveResult?: (result: TestResult) => void;
  userName?: string;
  lang: Language;
}

export const ListeningTest: React.FC<ListeningTestProps> = ({ data, onComplete, onSaveResult, userName, lang }) => {
  const [currentPartIndex, setCurrentPartIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  
  const t = translations[lang];

  // Audio Controls
  const [volume, setVolume] = useState(1.0);
  const [speed, setSpeed] = useState(1.0); 
  
  // Timer: 30 minutes
  const initialTime = 30 * 60;
  const [secondsRemaining, setSecondsRemaining] = useState(initialTime);

  const savedRef = useRef(false);
  const currentPart = data.parts[currentPartIndex];
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);

  const totalQuestions = data.parts.reduce((acc, part) => acc + part.questions.length, 0);
  const answeredCount = Object.keys(answers).length;
  const progressPercent = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  const score = Object.keys(answers).filter(id => {
      for(const p of data.parts) {
          const q = p.questions.find(q => q.id === Number(id));
          if(q) return answers[Number(id)] === q.correctAnswer;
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

   useEffect(() => {
    if (submitted && !savedRef.current && onSaveResult) {
      savedRef.current = true;
      setShowSummary(true);
      onSaveResult({
        id: Date.now().toString(),
        date: new Date().toISOString(),
        type: TestType.LISTENING,
        score: score,
        maxScore: totalQuestions,
        userAnswers: answers, // Save user answers
        resultsHidden: true, // Hide results flag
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

  const togglePlayback = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setAudioProgress(0); // Reset for simplicity as TTS seek is hard
    } else {
      // Split text into chunks for better seek simulation (simple implementation)
      const utterance = new SpeechSynthesisUtterance(currentPart.audioScript);
      utterance.rate = speed;
      utterance.volume = volume;
      utterance.onend = () => {
        setIsPlaying(false);
        setAudioProgress(100);
      };
      utterance.onboundary = (e) => {
          const len = currentPart.audioScript.length;
          setAudioProgress(Math.min(100, (e.charIndex / len) * 100));
      };
      
      speechRef.current = utterance;
      window.speechSynthesis.speak(utterance);
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setAudioProgress(0);
    return () => window.speechSynthesis.cancel();
  }, [currentPartIndex]);

  const handleSelect = (questionId: number, option: string) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [questionId]: option }));
  };

  const isPartComplete = (part: typeof data.parts[0]) => {
     return part.questions.every(q => answers[q.id] !== undefined);
  };

  return (
    <div className="flex flex-col min-h-screen lg:h-screen lg:overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors">
      <TestHeader 
        title={`${t.listening} Test`}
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
        type="Listening"
        lang={lang}
      />

      {/* Tabs Navigation & Progress Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-16 md:top-20 lg:static z-40">
         {/* Tabs */}
         <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1 md:pb-0">
            {data.parts.map((part, idx) => {
               const isComplete = isPartComplete(part);
               return (
                 <button
                    key={part.id}
                    onClick={() => setCurrentPartIndex(idx)}
                    className={`px-4 py-2 rounded-lg font-bold text-sm whitespace-nowrap transition-all border flex items-center gap-2 ${
                       currentPartIndex === idx 
                       ? 'bg-slate-800 text-white border-slate-800 shadow-md transform scale-105' 
                       : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                 >
                    {t.part} {idx + 1}
                    {isComplete && !submitted && (
                      <svg className="w-4 h-4 text-green-500 bg-green-100 dark:bg-green-900 rounded-full p-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>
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

      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden animate-fade-in">
        {/* Audio Player Pane */}
        <div className="w-full lg:w-1/2 bg-slate-100 dark:bg-slate-900 p-4 md:p-8 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-300 dark:border-slate-800">
           <div className="bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex-1 flex flex-col justify-center items-center text-center">
              <div className="w-24 h-24 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path></svg>
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-800 dark:text-white mb-2">{currentPart.title}</h2>
              <p className="text-slate-500 dark:text-slate-400 mb-8">{t.clickPlay}</p>
              
              <div className="w-full max-w-md space-y-6">
                  {/* Progress Line */}
                  <div 
                    className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 cursor-pointer relative group"
                    onClick={(e) => {
                        if (!isPlaying && !submitted) {
                           // Simple seek simulation: calculate percentage
                           const rect = e.currentTarget.getBoundingClientRect();
                           const x = e.clientX - rect.left;
                           const p = Math.max(0, Math.min(100, (x / rect.width) * 100));
                           setAudioProgress(p);
                        }
                    }}
                  >
                     <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: `${audioProgress}%` }}></div>
                     <div className="absolute top-[-8px] opacity-0 group-hover:opacity-100 transition-opacity bg-black text-white text-xs px-2 py-1 rounded" style={{ left: `${audioProgress}%`, transform: 'translateX(-50%)' }}>
                        {Math.round(audioProgress)}%
                     </div>
                  </div>

                  {/* Main Controls */}
                  <button 
                    onClick={togglePlayback}
                    className={`w-20 h-20 rounded-full flex items-center justify-center text-white shadow-lg transition transform hover:scale-105 ${isPlaying ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-600 hover:bg-blue-700'}`}
                  >
                    {isPlaying ? (
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    ) : (
                        <svg className="w-8 h-8 translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    )}
                  </button>

                  {/* Volume and Speed Controls */}
                  <div className="grid grid-cols-2 gap-4 mt-4 w-full">
                      <div className="flex flex-col items-center p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-100 dark:border-slate-700">
                          <label className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase">{t.volume}</label>
                          <input 
                            type="range" 
                            min="0" max="1" step="0.1" 
                            value={volume} 
                            onChange={(e) => setVolume(parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
                          />
                      </div>
                      <div className="flex flex-col items-center p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-100 dark:border-slate-700">
                           <label className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase">{t.speed}: {speed}x</label>
                           <div className="flex gap-1">
                              {[0.75, 1, 1.25].map(rate => (
                                  <button 
                                    key={rate}
                                    onClick={() => setSpeed(rate)}
                                    className={`text-xs px-2 py-1 rounded border transition ${speed === rate ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700 font-bold' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-600 hover:bg-slate-50'}`}
                                  >
                                    {rate}x
                                  </button>
                              ))}
                           </div>
                      </div>
                  </div>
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
            {currentPart.questions.map((q, idx) => {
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
