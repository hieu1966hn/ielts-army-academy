
import React from 'react';
import { Language } from '../types';
import { translations } from '../translations';

interface TestCompleteModalProps {
  isOpen: boolean;
  score: number;
  maxScore?: number;
  bandScore?: number; 
  timeTaken: string;
  onReview: () => void;
  onExit: () => void;
  type: 'Reading' | 'Listening' | 'Writing' | 'Speaking';
  lang: Language;
}

export const TestCompleteModal: React.FC<TestCompleteModalProps> = ({
  isOpen,
  onExit,
  type,
  lang
}) => {
  const t = translations[lang];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all scale-100 border border-slate-200 dark:border-slate-800">
        <div className="bg-green-600 dark:bg-green-700 p-6 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 via-blue-500 to-purple-600"></div>
          <h2 className="text-2xl font-bold text-white mb-1">{t.testSubmitted}</h2>
          <p className="text-green-100 text-sm">{type}</p>
        </div>
        
        <div className="p-8 text-center">
          <div className="flex justify-center mb-6">
             <div className="bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 w-16 h-16 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
             </div>
          </div>

          <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">{t.submissionSuccessful}</h3>
          
          <p className="text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
            {t.submissionMessage}
          </p>

          <div className="space-y-3">
             <button 
                onClick={onExit}
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 rounded-xl transition shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
             >
                {t.returnDashboard}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};
