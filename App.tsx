// import { Language, TestResult, TestType, UserProfile } from './types';
// import React, { Suspense, useEffect, useMemo, useState } from 'react';

// import { DataService } from './services/dataService';
// import { GeminiService } from './services/geminiService';
// import { IELTS_TIPS } from './constants';
// import { LoadingScreen } from './components/LoadingScreen';
// import { Logo } from './components/Logo';
// import { UserInfoModal } from './components/UserInfoModal';
// import { translations } from './translations';

// // --- Lazy Load Components for Performance Optimization ---
// // We use a small helper to handle named exports with React.lazy
// const ReadingTest = React.lazy(() => import('./components/ReadingTest').then(module => ({ default: module.ReadingTest })));
// const WritingTest = React.lazy(() => import('./components/WritingTest').then(module => ({ default: module.WritingTest })));
// const ListeningTest = React.lazy(() => import('./components/ListeningTest').then(module => ({ default: module.ListeningTest })));
// const SpeakingTest = React.lazy(() => import('./components/SpeakingTest').then(module => ({ default: module.SpeakingTest })));

// // --- Trend Chart Component (Memoized) ---
// const TrendChart: React.FC<{ history: TestResult[], lang: Language }> = React.memo(({ history, lang }) => {
//   const t = translations[lang];

//   // Memoize data processing to avoid recalculation on every render
//   const chartData = useMemo(() => {
//     const visibleHistory = history.filter(h => !h.resultsHidden);
//     if (visibleHistory.length < 2) return null;

//     const sortedHistory = [...visibleHistory].reverse();

//     const normalizeScore = (item: TestResult) => {
//       if (item.maxScore) {
//         return (item.score / item.maxScore) * 9;
//       }
//       return item.score;
//     };

//     const points = sortedHistory.map((item, index) => ({
//       index,
//       date: new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
//       score: normalizeScore(item),
//       type: item.type
//     }));

//     return { points, hasData: true };
//   }, [history]);

//   if (!chartData || !chartData.hasData) return null;

//   const { points: dataPoints } = chartData;

//   // Chart Dimensions & Config
//   const width = 800;
//   const height = 300;
//   const padding = { top: 20, right: 30, bottom: 40, left: 40 };
//   const graphWidth = width - padding.left - padding.right;
//   const graphHeight = height - padding.top - padding.bottom;

//   const types = [TestType.READING, TestType.WRITING, TestType.LISTENING, TestType.SPEAKING];
//   const colors: Record<string, string> = {
//     [TestType.READING]: '#2563eb',
//     [TestType.WRITING]: '#dc2626',
//     [TestType.LISTENING]: '#059669',
//     [TestType.SPEAKING]: '#7c3aed',
//   };

//   const getX = (index: number) => padding.left + (index / (dataPoints.length - 1 || 1)) * graphWidth;
//   const getY = (score: number) => padding.top + graphHeight - (score / 9) * graphHeight;




//   return (
//     <div className="w-full overflow-x-auto mb-8 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
//       <h3 className="font-bold text-slate-800 mb-4 ml-2">{t.scoreTrends}</h3>
//       <div className="min-w-[600px] relative">
//         <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
//           {[0, 3, 6, 9].map(val => (
//             <g key={val}>
//               <line x1={padding.left} y1={getY(val)} x2={width - padding.right} y2={getY(val)} stroke="#e2e8f0" strokeDasharray="4 4" />
//               <text x={padding.left - 10} y={getY(val) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{val}</text>
//             </g>
//           ))}

//           {types.map(type => {
//             const typePoints = dataPoints.filter(p => p.type === type);
//             if (typePoints.length === 0) return null;
//             const d = typePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(p.index)} ${getY(p.score)}`).join(' ');
//             return (
//               <g key={type}>
//                 <path d={d} fill="none" stroke={colors[type]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
//                 {typePoints.map((p, i) => (
//                   <circle key={i} cx={getX(p.index)} cy={getY(p.score)} r="4" fill="white" stroke={colors[type]} strokeWidth="2" className="hover:r-6 transition-all">
//                     <title>{`${type}: Band ${p.score.toFixed(1)} on ${p.date}`}</title>
//                   </circle>
//                 ))}
//               </g>
//             );
//           })}
//           {dataPoints.map((p, i) => {
//             if (dataPoints.length > 10 && i % Math.ceil(dataPoints.length / 10) !== 0) return null;
//             return <text key={i} x={getX(p.index)} y={height - 10} textAnchor="middle" fontSize="10" fill="#64748b">{p.date}</text>;
//           })}
//         </svg>
//         <div className="flex justify-center gap-6 mt-4">
//           {types.map(type => (
//             <div key={type} className="flex items-center gap-2">
//               <span className="w-3 h-3 rounded-full" style={{ backgroundColor: colors[type] }}></span>
//               <span className="text-xs font-bold text-slate-600 capitalize">{type.toLowerCase()}</span>
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// });

// const App: React.FC = () => {
//   const [user, setUser] = useState<UserProfile | null>(null);
//   const [activeTest, setActiveTest] = useState<TestType | null>(null);
//   const [testData, setTestData] = useState<any>(null);
//   const [showModal, setShowModal] = useState(false);
//   const [pendingTest, setPendingTest] = useState<TestType | null>(null);
//   const [isGenerating, setIsGenerating] = useState(false);
//   const [history, setHistory] = useState<TestResult[]>([]);
//   const [darkMode, setDarkMode] = useState(false);
//   const [dailyTip, setDailyTip] = useState("");
//   const [lang, setLang] = useState<Language>('vi');

//   const t = translations[lang];

//   // Load history from DataService (Firebase/LocalStorage)
//   useEffect(() => {
//     const loadData = async () => {
//       const data = await DataService.getHistory();
//       setHistory(data);
//     };
//     loadData();

//     const savedLang = localStorage.getItem('ielts_lang') as Language;
//     if (savedLang) setLang(savedLang);

//     setDailyTip(IELTS_TIPS[Math.floor(Math.random() * IELTS_TIPS.length)]);
//   }, []);

//   useEffect(() => {
//     if (darkMode) {
//       document.documentElement.classList.add('dark');
//     } else {
//       document.documentElement.classList.remove('dark');
//     }
//   }, [darkMode]);

//   const toggleLanguage = () => {
//     const newLang = lang === 'en' ? 'vi' : 'en';
//     setLang(newLang);
//     localStorage.setItem('ielts_lang', newLang);
//   };

//   const handleSaveResult = async (result: TestResult) => {
//     // Gộp thông tin User + Kết quả thi
//     const fullData = {
//       ...result,
//       userName: user?.name || "Khách",
//       email: user?.email || "",
//       phone: user?.phone || "",
//       targetBand: user?.targetBand || 0
//     };

//     // 1. Cập nhật State lịch sử (UI)
//     const newHistory = [result, ...history];
//     setHistory(newHistory);

//     // 2. Lưu vào Firebase (Lưu full data để sau này query dễ hơn)
//     // Lưu ý: Typescript có thể báo lỗi do TestResult không có field userName, 
//     // bạn có thể dùng 'as any' để bypass nhanh hoặc cập nhật interface TestResult.
//     await DataService.saveResult(fullData as any);

//     // 3. --- MỚI: Gửi kết quả về Google Sheet ---
//     let detailText = "";
//     if (result.type === TestType.WRITING) detailText = result.userEssay || "";
//     if (result.type === TestType.READING || result.type === TestType.LISTENING) detailText = `Đúng: ${result.score}/${result.maxScore}`;

//     postToGoogleSheet({
//       type: result.type, // READING, WRITING...
//       userName: user?.name,
//       email: user?.email,
//       phone: user?.phone,
//       targetBand: user?.targetBand,
//       score: result.score,
//       maxScore: result.maxScore,
//       detail: detailText
//     });
//     // ------------------------------------------
//   };

//   const startTest = async (type: TestType) => {
//     if (!user) {
//       setPendingTest(type);
//       setShowModal(true);
//     } else {
//       setIsGenerating(true);
//       try {
//         let data;
//         const band = user.targetBand || 6.5;

//         // Dynamic Generation Call
//         switch (type) {
//           case TestType.READING:
//             data = await GeminiService.generateReadingTest(band);
//             break;
//           case TestType.WRITING:
//             data = await GeminiService.generateWritingTest(band);
//             break;
//           case TestType.LISTENING:
//             data = await GeminiService.generateListeningTest(band);
//             break;
//           case TestType.SPEAKING:
//             data = await GeminiService.generateSpeakingTest(band);
//             break;
//         }

//         setTestData(data);
//         setActiveTest(type);
//       } catch (error) {
//         alert("Sorry, we couldn't generate a test right now. Please try again.");
//         console.error(error);
//       } finally {
//         setIsGenerating(false);
//       }
//     }
//   };



//   // 1. Thêm URL bạn vừa copy từ Google Apps Script vào đây
//   const GOOGLE_SHEET_URL = "https://script.google.com/macros/s/AKfycbzkxmJRhYg4g1zNCgNPzRLamOYsppSmy6xK_TQjOwGiZINrcFHFxdEOt-A3tbjjQyXJ/exec";

//   // 2. Hàm gửi dữ liệu sang Google Sheet
//   const postToGoogleSheet = async (data: any) => {
//     try {
//       // Sử dụng mode 'no-cors' để tránh lỗi chặn từ trình duyệt
//       await fetch(GOOGLE_SHEET_URL, {
//         method: "POST",
//         mode: "no-cors",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify(data),
//       });
//       console.log("Đã gửi dữ liệu về Google Sheet thành công");
//     } catch (error) {
//       console.error("Lỗi gửi Google Sheet:", error);
//     }
//   };


//   const handleUserSubmit = (profile: UserProfile) => {
//     setUser(profile);
//     setShowModal(false);

//     // --- MỚI: Gửi thông tin đăng nhập về Sheet ---
//     postToGoogleSheet({
//       type: "LOGIN",
//       userName: profile.name,
//       email: profile.email,
//       phone: profile.phone,
//       targetBand: profile.targetBand,
//       detail: "Học sinh bắt đầu phiên làm việc"
//     });
//     // ---------------------------------------------
//     if (pendingTest) {
//       startTest(pendingTest);
//       setPendingTest(null);
//     }
//   };

//   const handleTestComplete = () => {
//     setActiveTest(null);
//     setTestData(null);
//   };

//   if (isGenerating) {
//     return <LoadingScreen lang={lang} />;
//   }

//   // --- Main Render with Suspense for Lazy Components ---
//   return (
//     <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
//       <UserInfoModal isOpen={showModal} onSubmit={handleUserSubmit} lang={lang} />

//       {/* Header - Only show if NO active test */}
//       {!activeTest && (
//         <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 transition-colors">
//           <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
//             <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTest(null)}>
//               <Logo size="sm" />
//             </div>
//             <div className="flex items-center gap-4">
//               <button onClick={toggleLanguage} className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition font-bold text-sm">
//                 {lang === 'en' ? 'EN' : 'VI'}
//               </button>
//               <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition">
//                 {darkMode ? (
//                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
//                 ) : (
//                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>
//                 )}
//               </button>

//               {user ? (
//                 <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full transition-colors">
//                   <div className="w-6 h-6 bg-green-600 rounded-full text-white flex items-center justify-center text-xs font-bold">{user.name.charAt(0)}</div>
//                   <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{user.name}</span>
//                 </div>
//               ) : (
//                 <button onClick={() => setShowModal(true)} className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-green-700 dark:hover:text-green-500">{t.login}</button>
//               )}
//             </div>
//           </div>
//         </header>
//       )}

//       {/* Main Content Area */}
//       <main className="flex-1">
//         {activeTest ? (
//           <Suspense fallback={<LoadingScreen lang={lang} />}>
//             {activeTest === TestType.READING && testData && <ReadingTest data={testData} onComplete={handleTestComplete} onSaveResult={handleSaveResult} userName={user?.name} lang={lang} />}
//             {activeTest === TestType.WRITING && testData && <WritingTest data={testData} onComplete={handleTestComplete} onSaveResult={handleSaveResult} userName={user?.name} lang={lang} />}
//             {activeTest === TestType.LISTENING && testData && <ListeningTest data={testData} onComplete={handleTestComplete} onSaveResult={handleSaveResult} userName={user?.name} lang={lang} />}
//             {activeTest === TestType.SPEAKING && testData && <SpeakingTest data={testData} onComplete={handleTestComplete} onSaveResult={handleSaveResult} userName={user?.name} lang={lang} />}
//           </Suspense>
//         ) : (
//           <>
//             <div className="bg-white dark:bg-slate-900 pb-16 pt-12 lg:pt-20 border-b border-slate-100 dark:border-slate-800 transition-colors">
//               <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
//                 <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-6">
//                   {t.heroTitle} <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-600">{t.heroHighlight}</span>
//                 </h1>
//                 <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-10">{t.heroSubtitle}</p>

//                 {dailyTip && (
//                   <div className="max-w-2xl mx-auto mb-12 p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl flex items-start gap-3 text-left animate-fade-in-up">
//                     <div className="bg-indigo-100 dark:bg-indigo-800 p-2 rounded-full text-indigo-600 dark:text-indigo-300 flex-shrink-0">
//                       <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
//                     </div>
//                     <div>
//                       <span className="block text-xs font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wide mb-1">{t.tipOfTheDay}</span>
//                       <p className="text-slate-700 dark:text-slate-300 text-sm font-medium">{dailyTip}</p>
//                     </div>
//                   </div>
//                 )}

//                 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
//                   <button onClick={() => startTest(TestType.WRITING)} className="flex flex-col items-center justify-center gap-2 bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 p-6 rounded-2xl transition-all hover:-translate-y-1 shadow-sm group">
//                     <div className="group-hover:scale-110 transition-transform duration-200">
//                       <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
//                     </div>
//                     <span className="font-bold">{t.writing}</span>
//                   </button>
//                   <button onClick={() => startTest(TestType.READING)} className="flex flex-col items-center justify-center gap-2 bg-blue-50 dark:bg-blue-900/10 hover:bg-blue-100 dark:hover:bg-blue-900/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 p-6 rounded-2xl transition-all hover:-translate-y-1 shadow-sm group">
//                     <div className="group-hover:scale-110 transition-transform duration-200">
//                       <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
//                     </div>
//                     <span className="font-bold">{t.reading}</span>
//                   </button>
//                   <button onClick={() => startTest(TestType.LISTENING)} className="flex flex-col items-center justify-center gap-2 bg-emerald-50 dark:bg-emerald-900/10 hover:bg-emerald-100 dark:hover:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 p-6 rounded-2xl transition-all hover:-translate-y-1 shadow-sm group">
//                     <div className="group-hover:scale-110 transition-transform duration-200">
//                       <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path></svg>
//                     </div>
//                     <span className="font-bold">{t.listening}</span>
//                   </button>
//                   <button onClick={() => startTest(TestType.SPEAKING)} className="flex flex-col items-center justify-center gap-2 bg-purple-50 dark:bg-purple-900/10 hover:bg-purple-100 dark:hover:bg-purple-900/20 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800 p-6 rounded-2xl transition-all hover:-translate-y-1 shadow-sm group">
//                     <div className="group-hover:scale-110 transition-transform duration-200">
//                       <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
//                     </div>
//                     <span className="font-bold">{t.speaking}</span>
//                   </button>
//                 </div>
//               </div>
//             </div>

//             {history.length > 0 && (
//               <div className="py-12 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 transition-colors">
//                 <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
//                   <div className="flex items-center justify-between mb-6">
//                     <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{t.yourActivity}</h2>
//                     <button onClick={async () => { await DataService.clearHistory(); setHistory([]); }} className="text-sm text-red-500 hover:text-red-700 dark:hover:text-red-400">{t.clearHistory}</button>
//                   </div>
//                   <TrendChart history={history} lang={lang} />
//                   <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
//                     <div className="overflow-x-auto">
//                       <table className="w-full text-left">
//                         <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 text-xs uppercase font-bold">
//                           <tr>
//                             <th className="px-6 py-4">{t.date}</th>
//                             <th className="px-6 py-4">{t.testType}</th>
//                             <th className="px-6 py-4">{t.statusScore}</th>
//                             <th className="px-6 py-4 hidden md:table-cell">{t.details}</th>
//                           </tr>
//                         </thead>
//                         <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
//                           {history.map((item) => (
//                             <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
//                               <td className="px-6 py-4 text-slate-600 dark:text-slate-300 text-sm">{new Date(item.date).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
//                               <td className="px-6 py-4">
//                                 <div className="flex flex-col">
//                                   <span className="font-bold text-slate-800 dark:text-white text-sm">{item.type}</span>
//                                   {item.subType && <span className="text-xs text-slate-400">{item.subType}</span>}
//                                 </div>
//                               </td>
//                               <td className="px-6 py-4">
//                                 {item.resultsHidden ? (
//                                   <span className="px-3 py-1 rounded-full text-sm font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-600">{t.contactCenter}</span>
//                                 ) : (
//                                   <span className={`px-3 py-1 rounded-full text-sm font-bold ${item.maxScore ? (item.score / item.maxScore >= 0.6 ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50') : 'text-blue-600 bg-blue-50'}`}>
//                                     {item.maxScore ? `${item.score}/${item.maxScore}` : `Band ${item.score}`}
//                                   </span>
//                                 )}
//                               </td>
//                               <td className="px-6 py-4 hidden md:table-cell text-sm text-slate-500 dark:text-slate-400 max-w-xs truncate">{item.resultsHidden ? t.resultPending : (item.feedback || t.noFeedback)}</td>
//                             </tr>
//                           ))}
//                         </tbody>
//                       </table>
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             )}
//             <div className="py-20 bg-slate-50 dark:bg-slate-950 transition-colors">
//               <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//                 <div className="text-center mb-16"><h2 className="text-3xl font-bold text-slate-800 dark:text-white">{t.whyChoose}</h2></div>
//                 <div className="grid md:grid-cols-3 gap-8">
//                   <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:shadow-md transition">
//                     <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl flex items-center justify-center mb-6"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg></div>
//                     <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-3">{t.feature1Title}</h3>
//                     <p className="text-slate-600 dark:text-slate-400">{t.feature1Desc}</p>
//                   </div>
//                   <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:shadow-md transition">
//                     <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-xl flex items-center justify-center mb-6"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>
//                     <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-3">{t.feature2Title}</h3>
//                     <p className="text-slate-600 dark:text-slate-400">{t.feature2Desc}</p>
//                   </div>
//                   <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:shadow-md transition">
//                     <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center mb-6"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg></div>
//                     <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-3">{t.feature3Title}</h3>
//                     <p className="text-slate-600 dark:text-slate-400">{t.feature3Desc}</p>
//                   </div>
//                 </div>
//               </div>
//             </div>
//           </>
//         )}
//       </main>

//       {/* Footer - Only show if NO active test */}
//       {!activeTest && (
//         <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
//           <div className="max-w-7xl mx-auto px-4 text-center">
//             <p className="mb-4 text-slate-200 font-bold text-lg">IELTS Army Academy</p>
//             <p className="text-sm">{t.footerText}</p>
//             <p className="text-xs mt-8 opacity-50">{t.footerDisclaimer}</p>
//           </div>
//         </footer>
//       )}
//     </div>
//   );
// };

// export default App;

import { Language, TestResult, TestType, UserProfile } from './types';
import React, { Suspense, useEffect, useMemo, useState } from 'react';

import { DataService } from './services/dataService';
import { GeminiService } from './services/geminiService';
import { IELTS_TIPS } from './constants';
import { LoadingScreen } from './components/LoadingScreen';
import { Logo } from './components/Logo';
import { UserInfoModal } from './components/UserInfoModal';
import { translations } from './translations';

// --- Lazy Load Components ---
const ReadingTest = React.lazy(() => import('./components/ReadingTest').then(module => ({ default: module.ReadingTest })));
const WritingTest = React.lazy(() => import('./components/WritingTest').then(module => ({ default: module.WritingTest })));
const ListeningTest = React.lazy(() => import('./components/ListeningTest').then(module => ({ default: module.ListeningTest })));
const SpeakingTest = React.lazy(() => import('./components/SpeakingTest').then(module => ({ default: module.SpeakingTest })));

// --- Constants ---
const GOOGLE_SHEET_URL = "https://script.google.com/macros/s/AKfycbzkxmJRhYg4g1zNCgNPzRLamOYsppSmy6xK_TQjOwGiZINrcFHFxdEOt-A3tbjjQyXJ/exec";

// --- Trend Chart Component (Memoized) ---
const TrendChart: React.FC<{ history: TestResult[], lang: Language }> = React.memo(({ history, lang }) => {
  const t = translations[lang];

  const chartData = useMemo(() => {
    const visibleHistory = history.filter(h => !h.resultsHidden);
    if (visibleHistory.length < 2) return null;

    const sortedHistory = [...visibleHistory].reverse();

    const normalizeScore = (item: TestResult) => {
      if (item.maxScore) {
        return (item.score / item.maxScore) * 9;
      }
      return item.score;
    };

    const points = sortedHistory.map((item, index) => ({
      index,
      date: new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      score: normalizeScore(item),
      type: item.type
    }));

    return { points, hasData: true };
  }, [history]);

  if (!chartData || !chartData.hasData) return null;

  const { points: dataPoints } = chartData;
  const width = 800;
  const height = 300;
  const padding = { top: 20, right: 30, bottom: 40, left: 40 };
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;

  const types = [TestType.READING, TestType.WRITING, TestType.LISTENING, TestType.SPEAKING];
  const colors: Record<string, string> = {
    [TestType.READING]: '#2563eb',
    [TestType.WRITING]: '#dc2626',
    [TestType.LISTENING]: '#059669',
    [TestType.SPEAKING]: '#7c3aed',
  };

  const getX = (index: number) => padding.left + (index / (dataPoints.length - 1 || 1)) * graphWidth;
  const getY = (score: number) => padding.top + graphHeight - (score / 9) * graphHeight;

  return (
    <div className="w-full overflow-x-auto mb-8 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
      <h3 className="font-bold text-slate-800 mb-4 ml-2">{t.scoreTrends}</h3>
      <div className="min-w-[600px] relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          {[0, 3, 6, 9].map(val => (
            <g key={val}>
              <line x1={padding.left} y1={getY(val)} x2={width - padding.right} y2={getY(val)} stroke="#e2e8f0" strokeDasharray="4 4" />
              <text x={padding.left - 10} y={getY(val) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{val}</text>
            </g>
          ))}
          {types.map(type => {
            const typePoints = dataPoints.filter(p => p.type === type);
            if (typePoints.length === 0) return null;
            const d = typePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(p.index)} ${getY(p.score)}`).join(' ');
            return (
              <g key={type}>
                <path d={d} fill="none" stroke={colors[type]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                {typePoints.map((p, i) => (
                  <circle key={i} cx={getX(p.index)} cy={getY(p.score)} r="4" fill="white" stroke={colors[type]} strokeWidth="2" className="hover:r-6 transition-all">
                    <title>{`${type}: Band ${p.score.toFixed(1)} on ${p.date}`}</title>
                  </circle>
                ))}
              </g>
            );
          })}
          {dataPoints.map((p, i) => {
            if (dataPoints.length > 10 && i % Math.ceil(dataPoints.length / 10) !== 0) return null;
            return <text key={i} x={getX(p.index)} y={height - 10} textAnchor="middle" fontSize="10" fill="#64748b">{p.date}</text>;
          })}
        </svg>
        <div className="flex justify-center gap-6 mt-4">
          {types.map(type => (
            <div key={type} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: colors[type] }}></span>
              <span className="text-xs font-bold text-slate-600 capitalize">{type.toLowerCase()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTest, setActiveTest] = useState<TestType | null>(null);
  const [testData, setTestData] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [pendingTest, setPendingTest] = useState<TestType | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<TestResult[]>([]);
  const [darkMode, setDarkMode] = useState(false);
  const [dailyTip, setDailyTip] = useState("");
  const [lang, setLang] = useState<Language>('vi');

  const t = translations[lang];

  // --- Initial Load ---
  useEffect(() => {
    const loadData = async () => {
      const data = await DataService.getHistory();
      setHistory(data);
    };
    loadData();

    const savedLang = localStorage.getItem('ielts_lang') as Language;
    if (savedLang) setLang(savedLang);

    setDailyTip(IELTS_TIPS[Math.floor(Math.random() * IELTS_TIPS.length)]);
  }, []);

  // --- Dark Mode ---
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // --- Helper Functions ---
  const toggleLanguage = () => {
    const newLang = lang === 'en' ? 'vi' : 'en';
    setLang(newLang);
    localStorage.setItem('ielts_lang', newLang);
  };

  // --- Google Sheet Integrations ---
  const postToGoogleSheet = async (data: any) => {
    try {
      await fetch(GOOGLE_SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      console.log("Data sent to Google Sheet successfully");
    } catch (error) {
      console.error("Error sending to Google Sheet:", error);
    }
  };

  // Hàm đồng bộ dữ liệu cũ (Migration Tool)
  const migrateDataToSheet = async () => {
    if (!confirm("Bạn có chắc chắn muốn đồng bộ toàn bộ lịch sử cũ sang Google Sheet? Việc này có thể mất vài giây.")) return;
    
    const oldHistory = await DataService.getHistory();
    if (oldHistory.length === 0) {
      alert("Không có dữ liệu lịch sử để đồng bộ.");
      return;
    }

    alert(`Đang bắt đầu đồng bộ ${oldHistory.length} bản ghi... Vui lòng không tắt trình duyệt.`);
    
    let count = 0;
    for (const item of oldHistory) {
      let detailText = item.feedback || "Đồng bộ từ lịch sử";
      // Cố gắng tái tạo lại detail text nếu có thể
      if (item.type === TestType.READING || item.type === TestType.LISTENING) {
         if (item.maxScore) detailText = `Đúng: ${item.score}/${item.maxScore}`;
      }

      await postToGoogleSheet({
        type: item.type,
        userName: (item as any).userName || user?.name || "Lịch sử cũ",
        email: (item as any).email || user?.email || "N/A",
        phone: (item as any).phone || user?.phone || "N/A",
        targetBand: (item as any).targetBand || user?.targetBand || 0,
        score: item.score,
        maxScore: item.maxScore,
        detail: detailText
      });
      
      count++;
      // Delay nhẹ để tránh bị Google block spam
      await new Promise(r => setTimeout(r, 200));
    }
    alert(`Đã hoàn tất đồng bộ ${count} bản ghi!`);
  };

  // --- Event Handlers ---
  const handleUserSubmit = (profile: UserProfile) => {
    setUser(profile);
    setShowModal(false);

    // Gửi thông tin Login về Sheet
    postToGoogleSheet({
      type: "LOGIN",
      userName: profile.name,
      email: profile.email,
      phone: profile.phone,
      targetBand: profile.targetBand,
      detail: "Học sinh bắt đầu phiên làm việc"
    });

    if (pendingTest) {
      startTest(pendingTest);
      setPendingTest(null);
    }
  };

  const handleSaveResult = async (result: TestResult) => {
    // 1. Chuẩn bị Full Data
    const fullData = {
      ...result,
      userName: user?.name || "Khách",
      email: user?.email || "",
      phone: user?.phone || "",
      targetBand: user?.targetBand || 0
    };

    // 2. Cập nhật UI ngay lập tức
    const newHistory = [result, ...history];
    setHistory(newHistory);

    // 3. Lưu vào Database (Firebase/LocalStorage)
    await DataService.saveResult(fullData as any);

    // 4. Gửi về Google Sheet
    let detailText = "";
    if (result.type === TestType.WRITING) detailText = result.userEssay || "";
    if (result.type === TestType.READING || result.type === TestType.LISTENING) detailText = `Đúng: ${result.score}/${result.maxScore}`;
    
    postToGoogleSheet({
      type: result.type,
      userName: user?.name,
      email: user?.email,
      phone: user?.phone,
      targetBand: user?.targetBand,
      score: result.score,
      maxScore: result.maxScore,
      detail: detailText
    });
  };

  const startTest = async (type: TestType) => {
    if (!user) {
      setPendingTest(type);
      setShowModal(true);
    } else {
      setIsGenerating(true);
      try {
        let data;
        const band = user.targetBand || 6.5;

        // Dynamic Generation Call
        switch (type) {
          case TestType.READING:
            data = await GeminiService.generateReadingTest(band);
            break;
          case TestType.WRITING:
            data = await GeminiService.generateWritingTest(band);
            break;
          case TestType.LISTENING:
            data = await GeminiService.generateListeningTest(band);
            break;
          case TestType.SPEAKING:
            data = await GeminiService.generateSpeakingTest(band);
            break;
        }

        setTestData(data);
        setActiveTest(type);
      } catch (error) {
        alert("Sorry, we couldn't generate a test right now. Please try again.");
        console.error(error);
      } finally {
        setIsGenerating(false);
      }
    }
  };

  const handleTestComplete = () => {
    setActiveTest(null);
    setTestData(null);
  };

  if (isGenerating) {
    return <LoadingScreen lang={lang} />;
  }

  // --- Render ---
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300 relative">
      <UserInfoModal isOpen={showModal} onSubmit={handleUserSubmit} lang={lang} />

      {/* Header - Only show if NO active test */}
      {!activeTest && (
        <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTest(null)}>
              <Logo size="sm" />
            </div>
            <div className="flex items-center gap-4">
              <button onClick={toggleLanguage} className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition font-bold text-sm">
                {lang === 'en' ? 'EN' : 'VI'}
              </button>
              <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition">
                {darkMode ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>
                )}
              </button>

              {user ? (
                <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full transition-colors">
                  <div className="w-6 h-6 bg-green-600 rounded-full text-white flex items-center justify-center text-xs font-bold">{user.name.charAt(0)}</div>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{user.name}</span>
                </div>
              ) : (
                <button onClick={() => setShowModal(true)} className="text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-green-700 dark:hover:text-green-500">{t.login}</button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTest ? (
          <Suspense fallback={<LoadingScreen lang={lang} />}>
            {activeTest === TestType.READING && testData && <ReadingTest data={testData} onComplete={handleTestComplete} onSaveResult={handleSaveResult} userName={user?.name} lang={lang} />}
            {activeTest === TestType.WRITING && testData && <WritingTest data={testData} onComplete={handleTestComplete} onSaveResult={handleSaveResult} userName={user?.name} lang={lang} />}
            {activeTest === TestType.LISTENING && testData && <ListeningTest data={testData} onComplete={handleTestComplete} onSaveResult={handleSaveResult} userName={user?.name} lang={lang} />}
            {activeTest === TestType.SPEAKING && testData && <SpeakingTest data={testData} onComplete={handleTestComplete} onSaveResult={handleSaveResult} userName={user?.name} lang={lang} />}
          </Suspense>
        ) : (
          <>
            <div className="bg-white dark:bg-slate-900 pb-16 pt-12 lg:pt-20 border-b border-slate-100 dark:border-slate-800 transition-colors">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-6">
                  {t.heroTitle} <br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-600">{t.heroHighlight}</span>
                </h1>
                <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mb-10">{t.heroSubtitle}</p>

                {dailyTip && (
                  <div className="max-w-2xl mx-auto mb-12 p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl flex items-start gap-3 text-left animate-fade-in-up">
                    <div className="bg-indigo-100 dark:bg-indigo-800 p-2 rounded-full text-indigo-600 dark:text-indigo-300 flex-shrink-0">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-wide mb-1">{t.tipOfTheDay}</span>
                      <p className="text-slate-700 dark:text-slate-300 text-sm font-medium">{dailyTip}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
                  <button onClick={() => startTest(TestType.WRITING)} className="flex flex-col items-center justify-center gap-2 bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 p-6 rounded-2xl transition-all hover:-translate-y-1 shadow-sm group">
                    <div className="group-hover:scale-110 transition-transform duration-200">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                    </div>
                    <span className="font-bold">{t.writing}</span>
                  </button>
                  <button onClick={() => startTest(TestType.READING)} className="flex flex-col items-center justify-center gap-2 bg-blue-50 dark:bg-blue-900/10 hover:bg-blue-100 dark:hover:bg-blue-900/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 p-6 rounded-2xl transition-all hover:-translate-y-1 shadow-sm group">
                    <div className="group-hover:scale-110 transition-transform duration-200">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
                    </div>
                    <span className="font-bold">{t.reading}</span>
                  </button>
                  <button onClick={() => startTest(TestType.LISTENING)} className="flex flex-col items-center justify-center gap-2 bg-emerald-50 dark:bg-emerald-900/10 hover:bg-emerald-100 dark:hover:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 p-6 rounded-2xl transition-all hover:-translate-y-1 shadow-sm group">
                    <div className="group-hover:scale-110 transition-transform duration-200">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path></svg>
                    </div>
                    <span className="font-bold">{t.listening}</span>
                  </button>
                  <button onClick={() => startTest(TestType.SPEAKING)} className="flex flex-col items-center justify-center gap-2 bg-purple-50 dark:bg-purple-900/10 hover:bg-purple-100 dark:hover:bg-purple-900/20 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800 p-6 rounded-2xl transition-all hover:-translate-y-1 shadow-sm group">
                    <div className="group-hover:scale-110 transition-transform duration-200">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                    </div>
                    <span className="font-bold">{t.speaking}</span>
                  </button>
                </div>
              </div>
            </div>

            {history.length > 0 && (
              <div className="py-12 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 transition-colors">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{t.yourActivity}</h2>
                    <button onClick={async () => { await DataService.clearHistory(); setHistory([]); }} className="text-sm text-red-500 hover:text-red-700 dark:hover:text-red-400">{t.clearHistory}</button>
                  </div>
                  <TrendChart history={history} lang={lang} />
                  <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 text-xs uppercase font-bold">
                          <tr>
                            <th className="px-6 py-4">{t.date}</th>
                            <th className="px-6 py-4">{t.testType}</th>
                            <th className="px-6 py-4">{t.statusScore}</th>
                            <th className="px-6 py-4 hidden md:table-cell">{t.details}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                          {history.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                              <td className="px-6 py-4 text-slate-600 dark:text-slate-300 text-sm">{new Date(item.date).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                              <td className="px-6 py-4">
                                <div className="flex flex-col">
                                  <span className="font-bold text-slate-800 dark:text-white text-sm">{item.type}</span>
                                  {item.subType && <span className="text-xs text-slate-400">{item.subType}</span>}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                {item.resultsHidden ? (
                                  <span className="px-3 py-1 rounded-full text-sm font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-600">{t.contactCenter}</span>
                                ) : (
                                  <span className={`px-3 py-1 rounded-full text-sm font-bold ${item.maxScore ? (item.score / item.maxScore >= 0.6 ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50') : 'text-blue-600 bg-blue-50'}`}>
                                    {item.maxScore ? `${item.score}/${item.maxScore}` : `Band ${item.score}`}
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 hidden md:table-cell text-sm text-slate-500 dark:text-slate-400 max-w-xs truncate">{item.resultsHidden ? t.resultPending : (item.feedback || t.noFeedback)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div className="py-20 bg-slate-50 dark:bg-slate-950 transition-colors">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16"><h2 className="text-3xl font-bold text-slate-800 dark:text-white">{t.whyChoose}</h2></div>
                <div className="grid md:grid-cols-3 gap-8">
                  <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:shadow-md transition">
                    <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl flex items-center justify-center mb-6"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg></div>
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-3">{t.feature1Title}</h3>
                    <p className="text-slate-600 dark:text-slate-400">{t.feature1Desc}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:shadow-md transition">
                    <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-xl flex items-center justify-center mb-6"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></div>
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-3">{t.feature2Title}</h3>
                    <p className="text-slate-600 dark:text-slate-400">{t.feature2Desc}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:shadow-md transition">
                    <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center mb-6"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg></div>
                    <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-3">{t.feature3Title}</h3>
                    <p className="text-slate-600 dark:text-slate-400">{t.feature3Desc}</p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer - Only show if NO active test */}
      {!activeTest && (
        <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800 relative">
          <div className="max-w-7xl mx-auto px-4 text-center">
            <p className="mb-4 text-slate-200 font-bold text-lg">IELTS Army Academy</p>
            <p className="text-sm">{t.footerText}</p>
            <p className="text-xs mt-8 opacity-50">{t.footerDisclaimer}</p>
          </div>
          

        </footer>
      )}
    </div>
  );
};

export default App;