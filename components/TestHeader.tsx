
import React from 'react';
import { Logo } from './Logo';
import { Language } from '../types';
import { translations } from '../translations';

interface TestHeaderProps {
  title: string;
  onExit: () => void;
  onSubmit?: () => void;
  isSubmitted?: boolean;
  timeLeft?: string;
  userName?: string;
  lang: Language;
}

export const TestHeader: React.FC<TestHeaderProps> = ({ 
  title, 
  onExit, 
  onSubmit, 
  isSubmitted = false,
  timeLeft = "40:00",
  userName = "Guest Candidate",
  lang
}) => {
  const t = translations[lang];

  return (
    <header className="h-16 md:h-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-3 md:px-6 shadow-sm z-50 sticky top-0 flex-shrink-0 transition-colors">
      <div className="flex items-center gap-2 md:gap-4">
        <div className="flex-shrink-0 cursor-pointer" onClick={onExit}>
          <Logo size="sm" />
        </div>
        
        <div className="hidden md:block max-w-[200px] lg:max-w-none truncate pl-2">
           <h1 className="font-bold text-slate-800 dark:text-white text-sm md:text-lg truncate">{title}</h1>
           <p className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">IELTS Academic</p>
        </div>
      </div>
      
      <div className="flex items-center gap-2 md:gap-6">
        <div className="hidden lg:flex flex-col items-end">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{userName}</span>
          <span className="text-xs text-slate-500 dark:text-slate-500">ID: {Math.floor(Math.random() * 900000) + 100000}</span>
        </div>
        
        {/* Timer */}
        <div className="flex items-center gap-1 md:gap-2 bg-slate-100 dark:bg-slate-800 px-2 py-1 md:px-3 md:py-2 rounded-lg border border-slate-200 dark:border-slate-700">
           <svg className="w-4 h-4 md:w-5 md:h-5 text-slate-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
           <span className="font-mono font-bold text-slate-700 dark:text-slate-200 text-sm md:text-lg min-w-[45px] md:min-w-[60px] text-center">{timeLeft}</span>
        </div>

        {onSubmit && !isSubmitted && (
             <button 
                type="button"
                onClick={onSubmit}
                className="bg-red-600 text-white px-3 py-1.5 md:px-6 md:py-2 rounded-lg font-bold hover:bg-red-700 transition shadow-sm text-xs md:text-sm uppercase tracking-wide active:scale-95 whitespace-nowrap"
             >
               {t.submit}
             </button>
        )}
        
        {isSubmitted && (
             <button 
               type="button"
               onClick={onExit} 
               className="bg-slate-800 dark:bg-slate-700 text-white px-3 py-1.5 md:px-6 md:py-2 rounded-lg font-bold hover:bg-slate-900 dark:hover:bg-slate-600 transition shadow-sm text-xs md:text-sm uppercase tracking-wide"
             >
               {t.exit}
             </button>
        )}
        
        {!onSubmit && !isSubmitted && (
           <button 
             type="button"
             onClick={onExit} 
             className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-medium text-xs md:text-sm whitespace-nowrap"
           >
             {t.quit}
           </button>
        )}
      </div>
    </header>
  );
};
