
import React from 'react';
import { Logo } from './Logo';
import { Language } from '../types';
import { translations } from '../translations';

interface LoadingScreenProps {
  lang: Language;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ lang }) => {
  const t = translations[lang];

  return (
    <div className="fixed inset-0 bg-white dark:bg-slate-950 z-50 flex flex-col items-center justify-center p-4 transition-colors">
      <div className="animate-pulse">
        <Logo size="lg" />
      </div>
      <div className="mt-8 flex flex-col items-center">
        <div className="w-12 h-12 border-4 border-green-200 dark:border-green-900 border-t-green-600 dark:border-t-green-500 rounded-full animate-spin mb-4"></div>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white text-center">{t.craftingTest}</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2 text-center max-w-md">
          {t.generatingDesc}
        </p>
      </div>
    </div>
  );
};
