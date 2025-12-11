
import React, { useState, useEffect } from 'react';
import { WritingTestContent, WritingEvaluation, TestType, TestResult, Language } from '../types';
import { GeminiService } from '../services/geminiService';
import { TestHeader } from './TestHeader';
import { TestCompleteModal } from './TestCompleteModal';
import { translations } from '../translations';

interface WritingTestProps {
  data: WritingTestContent;
  onComplete: () => void;
  onSaveResult?: (result: TestResult) => void;
  userName?: string;
  lang: Language;
}

// Custom simple chart component to replace Recharts (which caused loading errors)
const SimpleChart: React.FC<{ data: any; type: 'bar' | 'line'; seriesKeys: string[]; xAxisLabel: string; yAxisLabel: string }> = ({ data, type, seriesKeys, xAxisLabel, yAxisLabel }) => {
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  const height = 300;
  const width = 600;
  const padding = { top: 20, right: 20, bottom: 40, left: 50 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Find max value for scaling
  let maxValue = 0;
  data.forEach((item: any) => {
    seriesKeys.forEach(key => {
      const val = Number(item[key] || 0);
      if (val > maxValue) maxValue = val;
    });
  });
  maxValue = maxValue * 1.1; // Add 10% headroom

  const getX = (index: number) => (index / (data.length - 1 || 1)) * chartWidth; // For line
  const getBarX = (index: number) => (index / data.length) * chartWidth;
  const barSlotWidth = chartWidth / data.length;
  const getY = (value: number) => chartHeight - (value / maxValue) * chartHeight;

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[500px] relative" style={{ height: height + 'px' }}>
        <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="overflow-visible">
          {/* Y Axis Line */}
          <line x1={padding.left} y1={padding.top} x2={padding.left} y2={height - padding.bottom} stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" className="text-slate-400" />
          {/* X Axis Line */}
          <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" className="text-slate-400" />

          {/* Y Axis Labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
             const val = Math.round(maxValue * tick);
             const y = getY(val) + padding.top;
             return (
               <g key={tick}>
                 <line x1={padding.left - 5} y1={y} x2={padding.left} y2={y} stroke="currentColor" className="text-slate-400" />
                 <text x={padding.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="currentColor" className="text-slate-500 dark:text-slate-400">{val}</text>
               </g>
             );
          })}
          <text x={10} y={height/2} transform={`rotate(-90, 10, ${height/2})`} textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="bold" className="text-slate-600 dark:text-slate-300">{yAxisLabel}</text>

          {/* X Axis Labels */}
          {data.map((item: any, i: number) => {
            const x = type === 'bar' 
              ? padding.left + getBarX(i) + barSlotWidth/2 
              : padding.left + getX(i);
            return (
              <text key={i} x={x} y={height - 10} textAnchor="middle" fontSize="10" fill="currentColor" className="text-slate-500 dark:text-slate-400">{item.name}</text>
            );
          })}
           <text x={width/2} y={height - 5} textAnchor="middle" fontSize="12" fill="currentColor" fontWeight="bold" className="text-slate-600 dark:text-slate-300">{xAxisLabel}</text>

          {/* Data */}
          <g transform={`translate(${padding.left}, ${padding.top})`}>
            {type === 'bar' && data.map((item: any, i: number) => {
               return seriesKeys.map((key, k) => {
                 const val = Number(item[key] || 0);
                 const barW = (barSlotWidth * 0.8) / seriesKeys.length;
                 const x = getBarX(i) + (barSlotWidth * 0.1) + (k * barW);
                 const y = getY(val);
                 const h = chartHeight - y;
                 return (
                   <rect key={`${i}-${k}`} x={x} y={y} width={barW} height={h} fill={colors[k % colors.length]} opacity="0.9" />
                 );
               });
            })}

            {type === 'line' && seriesKeys.map((key, k) => {
              const points = data.map((item: any, i: number) => {
                 const x = getX(i);
                 const y = getY(Number(item[key] || 0));
                 return `${x},${y}`;
              }).join(' ');
              return (
                <polyline key={k} points={points} fill="none" stroke={colors[k % colors.length]} strokeWidth="3" />
              );
            })}
          </g>
        </svg>

        {/* Legend */}
        <div className="absolute top-0 right-0 flex gap-4 text-xs">
          {seriesKeys.map((key, i) => (
            <div key={key} className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: colors[i % colors.length] }}></span>
              <span className="text-slate-600 dark:text-slate-300">{key}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const WritingTest: React.FC<WritingTestProps> = ({ data, onComplete, onSaveResult, userName, lang }) => {
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [essays, setEssays] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  
  const t = translations[lang];

  // Timer: 60 minutes for both tasks
  const [secondsRemaining, setSecondsRemaining] = useState(60 * 60);

  const currentTask = data.tasks[currentTaskIndex];
  const currentEssay = essays[currentTask.id] || "";

  useEffect(() => {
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
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const wordCount = currentEssay.trim().split(/\s+/).filter(w => w.length > 0).length;

  const handleEssayChange = (val: string) => {
      setEssays(prev => ({ ...prev, [currentTask.id]: val }));
      if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (wordCount < 5) {
        setErrorMsg(t.essayTooShort);
        return;
    }

    setIsSubmitting(true);
    // Mimic API call delay without grading for student view
    setTimeout(() => {
        setIsSubmitting(false);
        setShowSummary(true);
        if (onSaveResult) {
            onSaveResult({
                id: Date.now().toString(),
                date: new Date().toISOString(),
                type: TestType.WRITING,
                subType: currentTask.type,
                score: 0, // Score hidden
                userEssay: currentEssay, // Save essay content
                resultsHidden: true,
                feedback: "Contact center for results."
            });
        }
    }, 1500);
  };

  const renderTask1Chart = () => {
    if (!currentTask.chartData) return null;
    
    const { type, data, seriesKeys, xAxisLabel, yAxisLabel, title } = currentTask.chartData;

    return (
      <div className="mb-6 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
         <h5 className="font-bold text-slate-800 dark:text-white text-center mb-4 text-sm">{title}</h5>
         <SimpleChart 
            data={data} 
            type={type} 
            seriesKeys={seriesKeys} 
            xAxisLabel={xAxisLabel} 
            yAxisLabel={yAxisLabel} 
         />
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen lg:h-screen lg:overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors">
      <TestHeader 
        title={`${t.writing} Test - ${currentTask.type}`}
        onExit={onComplete}
        onSubmit={handleSubmit}
        isSubmitted={showSummary}
        timeLeft={formatTime(secondsRemaining)}
        userName={userName}
        lang={lang}
      />

       <TestCompleteModal 
        isOpen={showSummary}
        score={0}
        timeTaken={formatTime(60*60 - secondsRemaining)}
        onReview={() => setShowSummary(false)}
        onExit={onComplete}
        type="Writing"
        lang={lang}
      />

       {/* Tabs Synchronized with Status Indicators */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 py-2 flex items-center gap-4">
         {data.tasks.map((task, idx) => {
            return (
            <button
               key={task.id}
               onClick={() => setCurrentTaskIndex(idx)}
               className={`px-4 py-2 rounded-lg font-bold text-sm md:text-base transition-all flex items-center gap-2 ${
                  currentTaskIndex === idx 
                  ? 'bg-slate-800 text-white shadow-md transform scale-105' 
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
               }`}
            >
               {task.type}
            </button>
            );
         })}
      </div>

      <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden relative animate-fade-in">
        {errorMsg && (
            <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50 bg-red-100 border border-red-400 text-red-700 px-6 py-3 rounded-full shadow-xl flex items-center gap-3 animate-bounce w-[90%] md:w-auto">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                <span className="font-medium text-sm md:text-base">{errorMsg}</span>
                <button onClick={() => setErrorMsg(null)} className="ml-auto hover:bg-red-200 rounded-full p-1"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
            </div>
        )}

        {/* Prompt Pane - Adjusted Width to 40% on Desktop */}
        <div className="w-full lg:w-[40%] bg-slate-100 dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-300 dark:border-slate-800 p-4 md:p-8 lg:overflow-y-auto h-auto lg:h-full">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                <span className="inline-block bg-slate-800 text-white px-3 py-1 rounded text-xs font-bold uppercase tracking-wide mb-4">
                    {currentTask.type}
                </span>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4">IELTS Academic Writing {currentTask.type}</h3>
                
                {/* VISUAL CHART RENDERER FOR TASK 1 */}
                {currentTask.type === 'Task 1' && renderTask1Chart()}

                <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line text-base md:text-lg">
                    {currentTask.prompt}
                </p>
            </div>
            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <h4 className="font-bold text-blue-800 dark:text-blue-300 text-sm mb-2">{t.instructions}</h4>
                <ul className="list-disc list-inside text-sm text-blue-700 dark:text-blue-400 space-y-1">
                    <li>{t.minWords.replace('{n}', currentTask.minWords.toString())}</li>
                    <li>{t.timeAllocated.replace('{n}', currentTask.type === 'Task 1' ? '20' : '40')}</li>
                    {currentTask.type === 'Task 1' && <li>{t.task1Instr}</li>}
                    {currentTask.type === 'Task 2' && <li>{t.task2Instr}</li>}
                </ul>
            </div>
        </div>

        {/* Editor Pane - Adjusted Width to 60% on Desktop */}
        <div className="w-full lg:w-[60%] bg-slate-100 dark:bg-slate-900 flex flex-col p-4 md:p-6 relative min-h-[500px] lg:min-h-0 lg:h-full">
            <textarea
                className="w-full h-full p-4 md:p-6 border border-slate-300 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 focus:border-blue-500 outline-none resize-none text-base md:text-lg leading-relaxed text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 placeholder:text-slate-400 shadow-sm min-h-[400px]"
                placeholder={t.startTyping.replace('{type}', currentTask.type)}
                value={currentEssay}
                onChange={(e) => handleEssayChange(e.target.value)}
                disabled={isSubmitting}
                spellCheck={false}
            />
            
            <div className="absolute bottom-4 right-6 md:right-8 bg-white/90 dark:bg-slate-800/90 backdrop-blur border border-slate-200 dark:border-slate-700 px-3 py-1 rounded-full text-xs md:text-sm text-slate-600 dark:text-slate-400 shadow-sm">
                <span>{t.words}: <strong className={wordCount < currentTask.minWords ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}>{wordCount}</strong> / {currentTask.minWords}</span>
            </div>

            {isSubmitting && (
                <div className="absolute inset-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center z-20 rounded-2xl">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mb-4"></div>
                    <p className="text-purple-800 dark:text-purple-300 font-medium">{t.submittingEssay}</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
