
import React, { useState, useRef, useEffect } from 'react';
import { SpeakingTestContent, SpeakingEvaluation, TestType, TestResult, Language } from '../types';
import { GeminiService } from '../services/geminiService';
import { TestHeader } from './TestHeader';
import { TestCompleteModal } from './TestCompleteModal';
import { translations } from '../translations';

interface SpeakingTestProps {
  data: SpeakingTestContent;
  onComplete: () => void;
  onSaveResult?: (result: TestResult) => void;
  userName?: string;
  lang: Language;
}

enum SpeakingPhase {
  INTRO = 'INTRO',
  PART1 = 'PART1',
  PART2 = 'PART2',
  PART3 = 'PART3',
  EVALUATION = 'EVALUATION'
}

export const SpeakingTest: React.FC<SpeakingTestProps> = ({ data, onComplete, onSaveResult, userName, lang }) => {
  const [phase, setPhase] = useState<SpeakingPhase>(SpeakingPhase.INTRO);
  const [isRecording, setIsRecording] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  
  const t = translations[lang];

  // Store Blobs for each part
  const [part1Blob, setPart1Blob] = useState<Blob | null>(null);
  const [part2Blob, setPart2Blob] = useState<Blob | null>(null);
  const [part3Blob, setPart3Blob] = useState<Blob | null>(null);
  
  const [part1Url, setPart1Url] = useState<string | null>(null);
  const [part2Url, setPart2Url] = useState<string | null>(null);
  const [part3Url, setPart3Url] = useState<string | null>(null);

  const [isGrading, setIsGrading] = useState(false);
  
  // Timer: 15 minutes overall
  const [secondsRemaining, setSecondsRemaining] = useState(15 * 60);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (phase === SpeakingPhase.EVALUATION) return;

    const timer = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        
        if (phase === SpeakingPhase.PART1) {
            setPart1Blob(blob);
            setPart1Url(url);
        } else if (phase === SpeakingPhase.PART2) {
            setPart2Blob(blob);
            setPart2Url(url);
        } else if (phase === SpeakingPhase.PART3) {
            setPart3Blob(blob);
            setPart3Url(url);
        }
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      // Clear previous recording for this phase on start
      if (phase === SpeakingPhase.PART1) setPart1Blob(null);
      if (phase === SpeakingPhase.PART2) setPart2Blob(null);
      if (phase === SpeakingPhase.PART3) setPart3Blob(null);

    } catch (err) {
      alert("Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSubmit = async () => {
    if (!part2Blob) {
        alert(t.part2Required);
        return;
    }
    
    setIsGrading(true);
    // Simulate submitting logic without AI grading for student view
    setTimeout(() => {
        setIsGrading(false);
        setPhase(SpeakingPhase.EVALUATION);
        setShowSummary(true);

        if (onSaveResult) {
            onSaveResult({
                id: Date.now().toString(),
                date: new Date().toISOString(),
                type: TestType.SPEAKING,
                score: 0, // Hidden
                resultsHidden: true,
                feedback: "Contact center for evaluation."
            });
        }
    }, 1500);
  };

  const renderRecorder = (currentUrl: string | null, blob: Blob | null) => {
      return (
        <div className="mt-8 flex flex-col items-center">
            {isRecording ? (
                <div className="relative">
                    <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-25"></div>
                    <button onClick={stopRecording} className="relative z-10 w-20 h-20 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition shadow-lg"><div className="w-6 h-6 bg-white rounded-sm"></div></button>
                    <p className="mt-4 text-red-500 font-bold animate-pulse">{t.recording}</p>
                </div>
            ) : (
                <>
                    {!currentUrl ? (
                        <button onClick={startRecording} className="w-20 h-20 bg-blue-600 hover:bg-blue-700 rounded-full flex items-center justify-center text-white transition shadow-lg transform hover:scale-105">
                           <svg className="w-8 h-8 translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                        </button>
                    ) : (
                        <div className="w-full space-y-4">
                            <audio src={currentUrl} controls className="w-full" />
                            <div className="flex gap-4 justify-center">
                                <button onClick={() => { if(phase===SpeakingPhase.PART1) setPart1Url(null); if(phase===SpeakingPhase.PART2) setPart2Url(null); if(phase===SpeakingPhase.PART3) setPart3Url(null); }} className="px-4 py-2 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">{t.reRecord}</button>
                            </div>
                        </div>
                    )}
                </>
            )}
            {!isRecording && !currentUrl && <p className="mt-4 text-slate-500 dark:text-slate-400 font-medium">{t.recordAnswer}</p>}
        </div>
      );
  };

  const renderContent = () => {
    switch(phase) {
      case SpeakingPhase.INTRO:
        return (
          <div className="text-center space-y-6 animate-fade-in">
             <h2 className="text-3xl font-bold text-slate-800 dark:text-white">{t.speakingWelcome}</h2>
             <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">{t.speakingIntro}</p>
             <div className="flex flex-col gap-4 max-w-md mx-auto text-left bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-100 dark:border-blue-800">
               <div className="flex items-center gap-3">
                 <span className="bg-blue-600 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold">1</span>
                 <p className="text-slate-800 dark:text-slate-200"><strong>{t.part} 1:</strong> {t.introInterview} (4-5 min)</p>
               </div>
               <div className="flex items-center gap-3">
                 <span className="bg-blue-600 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold">2</span>
                 <p className="text-slate-800 dark:text-slate-200"><strong>{t.part} 2:</strong> {t.longTurn} (3-4 min)</p>
               </div>
               <div className="flex items-center gap-3">
                 <span className="bg-blue-600 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold">3</span>
                 <p className="text-slate-800 dark:text-slate-200"><strong>{t.part} 3:</strong> {t.discussion} (4-5 min)</p>
               </div>
             </div>
             <button onClick={() => setPhase(SpeakingPhase.PART1)} className="px-8 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition">{t.startPart1}</button>
          </div>
        );

      case SpeakingPhase.PART1:
        return (
          <div className="flex flex-col items-center justify-center p-2 animate-fade-in">
             <div className="w-full max-w-2xl bg-white dark:bg-slate-900 p-6 md:p-12 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 text-center relative">
                 <span className="absolute top-6 left-6 text-xs font-bold text-slate-400 uppercase tracking-widest">{t.part} 1</span>
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 mt-2">{t.introInterview}</h2>
                 <p className="text-slate-600 dark:text-slate-400 mb-6">Answer the following questions naturally, as if in a conversation.</p>
                 
                 <div className="space-y-4 text-left mb-6 bg-slate-50 dark:bg-slate-800 p-4 rounded-xl">
                    {data.part1Questions.map((q, idx) => (
                      <div key={idx} className="flex gap-2">
                         <span className="text-blue-500 font-bold min-w-[24px]">{idx+1}.</span> 
                         <span className="text-slate-800 dark:text-slate-200">{q}</span>
                      </div>
                    ))}
                 </div>
                 
                 {renderRecorder(part1Url, part1Blob)}
                 
                 {part1Blob && !isRecording && (
                    <div className="mt-8 border-t border-slate-100 dark:border-slate-800 pt-6">
                        <button onClick={() => setPhase(SpeakingPhase.PART2)} className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition w-full md:w-auto">
                            {t.proceedPart2}
                        </button>
                    </div>
                 )}
                 {!part1Blob && !isRecording && <p className="text-sm text-yellow-600 mt-4">{t.recordRequired}</p>}
             </div>
          </div>
        );

      case SpeakingPhase.PART2:
        return (
          <div className="flex flex-col items-center justify-center p-2 animate-fade-in">
             <div className="w-full max-w-2xl bg-white dark:bg-slate-900 p-6 md:p-12 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 text-center relative">
                 <span className="absolute top-6 left-6 text-xs font-bold text-slate-400 uppercase tracking-widest">{t.part} 2</span>
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 mt-2">{data.part2Topic}</h2>
                 
                 <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 p-6 my-6 text-left rounded-r-lg">
                    <p className="text-yellow-900 dark:text-yellow-100 font-medium whitespace-pre-line leading-relaxed text-base md:text-lg">{data.part2CueCard}</p>
                 </div>

                 {renderRecorder(part2Url, part2Blob)}

                 {part2Blob && !isRecording && (
                    <div className="mt-8 border-t border-slate-100 dark:border-slate-800 pt-6">
                        <button onClick={() => setPhase(SpeakingPhase.PART3)} className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition w-full md:w-auto">
                            {t.proceedPart3}
                        </button>
                    </div>
                 )}
             </div>
          </div>
        );

      case SpeakingPhase.PART3:
         return (
          <div className="flex flex-col items-center justify-center p-2 animate-fade-in">
             <div className="w-full max-w-2xl bg-white dark:bg-slate-900 p-6 md:p-12 rounded-3xl shadow-xl border border-slate-100 dark:border-slate-800 text-center relative">
                 <span className="absolute top-6 left-6 text-xs font-bold text-slate-400 uppercase tracking-widest">{t.part} 3</span>
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 mt-2">{t.discussion}</h2>
                 <p className="text-slate-600 dark:text-slate-400 mb-6">Answer these follow-up questions in detail.</p>

                 <div className="space-y-4 text-left mb-6 bg-slate-50 dark:bg-slate-800 p-4 rounded-xl">
                    {data.part3Questions.map((q, idx) => (
                      <div key={idx} className="flex gap-2">
                         <span className="text-blue-500 font-bold min-w-[24px]">{idx+1}.</span> 
                         <span className="text-slate-800 dark:text-slate-200">{q}</span>
                      </div>
                    ))}
                 </div>

                 {renderRecorder(part3Url, part3Blob)}
                 
                 <div className="mt-8 flex flex-col items-center gap-4">
                     <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                        {t.recordingsSaved}
                     </p>
                     
                     <button 
                        onClick={handleSubmit} 
                        disabled={isGrading || isRecording || !part3Blob}
                        className={`px-8 py-4 rounded-xl font-bold transition shadow-lg flex items-center gap-2 transform hover:scale-105 ${
                           !part3Blob ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-red-600 text-white hover:bg-red-700'
                        }`}
                      >
                        {isGrading ? t.submittingEssay : t.finishTest}
                      </button>
                 </div>
             </div>
          </div>
        );

      case SpeakingPhase.EVALUATION:
         return null;
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <TestHeader 
        title={`${t.speaking} Test - ${phase}`}
        onExit={onComplete}
        timeLeft={formatTime(secondsRemaining)}
        userName={userName}
        lang={lang}
      />
      
      <TestCompleteModal 
        isOpen={showSummary}
        score={0}
        timeTaken={formatTime(15*60 - secondsRemaining)}
        onReview={() => setShowSummary(false)}
        onExit={onComplete}
        type="Speaking"
        lang={lang}
      />

      {/* Stepper Navigation */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-2 flex justify-center sticky top-16 md:top-20 z-40 transition-colors">
         <div className="flex items-center gap-1 md:gap-4">
            {[SpeakingPhase.INTRO, SpeakingPhase.PART1, SpeakingPhase.PART2, SpeakingPhase.PART3].map((p, i) => {
               const isActive = phase === p;
               const isPast = [SpeakingPhase.INTRO, SpeakingPhase.PART1, SpeakingPhase.PART2, SpeakingPhase.PART3].indexOf(phase) > i;
               let label = "Intro";
               if (p === SpeakingPhase.PART1) label = "Part 1";
               if (p === SpeakingPhase.PART2) label = "Part 2";
               if (p === SpeakingPhase.PART3) label = "Part 3";

               return (
                  <div key={p} className="flex items-center">
                     <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs md:text-sm font-bold transition-all ${isActive ? 'bg-slate-800 dark:bg-slate-700 text-white shadow-md' : isPast ? 'text-green-600 dark:text-green-400' : 'text-slate-300 dark:text-slate-600'}`}>
                        <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400' : isPast ? 'bg-green-600' : 'bg-slate-300'}`}></div>
                        {label}
                     </div>
                     {i < 3 && <div className={`w-4 md:w-8 h-0.5 mx-1 md:mx-2 ${isPast ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-800'}`}></div>}
                  </div>
               );
            })}
         </div>
      </div>

      <div className="flex-1 p-6 md:p-12 overflow-y-auto">
         {renderContent()}
      </div>
    </div>
  );
};
