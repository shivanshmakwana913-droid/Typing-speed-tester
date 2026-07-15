import React, { useState, useEffect, useRef } from 'react';
import {
  Keyboard,
  RotateCcw,
  Volume2,
  VolumeX,
  Settings,
  Trophy,
  Activity,
  Sparkles,
  Clock,
  CheckCircle,
  HelpCircle,
  Code,
  BookOpen,
  Eye,
  ShieldAlert
} from 'lucide-react';

// Audio Synthesizer using Web Audio API for Zero-asset latency-free mechanical sound effects
const synthSound = (type, volumeEnabled) => {
  if (!volumeEnabled) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'click') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(450, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.012);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.035);
    } else if (type === 'space') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.035);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(90, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.13);
    }
  } catch (error) {
    console.warn("Web Audio API is not supported or was blocked by browser", error);
  }
};

const CATEGORIES = {
  words: {
    name: 'Standard English',
    icon: BookOpen,
    data: "active design dynamic premium layout border focus shadow gradient color typography style speed test code streak commit node script variable object array function developer system performance accuracy timing cursor mechanical cherry cherrybrown blue".split(" ")
  },
  code: {
    name: 'JavaScript / React Code',
    icon: Code,
    data: [
      "const [state, setState] = useState(default);",
      "useEffect(() => { const sub = api.subscribe(); return () => sub.unsubscribe(); }, []);",
      "const fetchUser = async (id) => { const res = await fetch(`/api/user/${id}`); return res.json(); };",
      "const root = createRoot(document.getElementById('root')); root.render(<App />);",
      "export default function Button({ children, onClick }) { return <button onClick={onClick}>{children}</button>; }",
      "const debounce = (fn, delay) => { let id; return (...args) => { clearTimeout(id); id = setTimeout(() => fn(...args), delay); }; };",
      "const formatTime = (secs) => { const m = Math.floor(secs / 60); const s = secs % 60; return `${m}:${s < 10 ? '0' : ''}${s}`; };",
      "document.addEventListener('keydown', (e) => { if (e.key === 'Escape') handleReset(); });"
    ]
  },
  quotes: {
    name: 'Wisdom & Tech Quotes',
    icon: Sparkles,
    data: [
      "Talk is cheap. Show me the code.",
      "First, solve the problem. Then, write the code.",
      "Simplicity is the soul of efficiency.",
      "Make it work, make it right, make it fast.",
      "Knowledge is power. Information is liberating. Education is the premise of progress.",
      "Computers are good at following instructions, but not at reading your mind.",
      "Choose a job you love, and you will never have to work a day in your life.",
      "Code is like humor. When you have to explain it, it's bad.",
      "Experience is the name everyone gives to their mistakes.",
      "Fix the cause, not the symptom."
    ]
  }
};

const THEMES = [
  { id: 'indigo', name: 'Cobalt Space', class: 'theme-indigo', dotColor: '#6366f1' },
  { id: 'cyberpunk', name: 'Cyberpunk Neon', class: 'theme-cyberpunk', dotColor: '#ff007f' },
  { id: 'sakura', name: 'Sakura Dream', class: 'theme-sakura', dotColor: '#ff4d6d' },
  { id: 'charcoal', name: 'Carbon Charcoal', class: 'theme-charcoal', dotColor: '#c792ea' },
  { id: 'matrix', name: 'Matrix Digital', class: 'theme-matrix', dotColor: '#00ff00' }
];

export default function App() {
  // Config state
  const [selectedTheme, setSelectedTheme] = useState('indigo');
  const [category, setCategory] = useState('quotes');
  const [limitType, setLimitType] = useState('time'); // 'time' or 'words'
  const [timeLimit, setTimeLimit] = useState(30); // 15, 30, 60, 120
  const [wordLimit, setWordLimit] = useState(25); // 10, 25, 50, 100
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [caretStyle, setCaretStyle] = useState('line'); // line, block, underline

  // Test Running State
  const [targetText, setTargetText] = useState("");
  const [userInput, setUserInput] = useState("");
  const [correctKeyCount, setCorrectKeyCount] = useState(0);
  const [totalKeyCount, setTotalKeyCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [status, setStatus] = useState("waiting"); // waiting, running, finished
  const [pressedKey, setPressedKey] = useState(null);

  // Statistics and Analytics
  const [chartData, setChartData] = useState([]); // Array of { time, wpm, rawWpm }
  const [errorsList, setErrorsList] = useState({}); // { 'a': 3, 's': 1 }
  const [activeTab, setActiveTab] = useState('stats'); // 'stats' or 'incorrect'

  const inputRef = useRef(null);
  const scrollRef = useRef(null);

  // Generate target text based on category and settings
  const generateTargetText = () => {
    let result = "";
    if (category === 'words') {
      const list = CATEGORIES.words.data;
      const count = limitType === 'words' ? wordLimit : 80;
      const words = Array.from({ length: count }, () => list[Math.floor(Math.random() * list.length)]);
      result = words.join(" ");
    } else if (category === 'code') {
      const list = CATEGORIES.code.data;
      const count = limitType === 'words' ? Math.ceil(wordLimit / 15) : 3;
      const selected = Array.from({ length: count }, () => list[Math.floor(Math.random() * list.length)]);
      result = selected.join("  ");
    } else {
      // quotes
      const list = CATEGORIES.quotes.data;
      if (limitType === 'words') {
        let textArr = [];
        while (textArr.join(" ").split(" ").length < wordLimit) {
          textArr.push(list[Math.floor(Math.random() * list.length)]);
        }
        result = textArr.join(" ").split(" ").slice(0, wordLimit).join(" ");
      } else {
        result = list[Math.floor(Math.random() * list.length)];
      }
    }
    return result;
  };

  // Reset function
  const resetTest = () => {
    const newText = generateTargetText();
    setTargetText(newText);
    setUserInput("");
    setCorrectKeyCount(0);
    setTotalKeyCount(0);
    setTimeLeft(limitType === 'time' ? timeLimit : 0);
    setStatus("waiting");
    setChartData([]);
    setErrorsList({});
    setPressedKey(null);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  // Trigger generator when configuration changes
  useEffect(() => {
    resetTest();
  }, [category, limitType, timeLimit, wordLimit]);

  // Focus layout logic
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      // Auto focus input when user clicks or starts typing anywhere except input elements
      const isInput = document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA';
      if (!isInput && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && status !== 'finished') {
        inputRef.current?.focus();
      }
      // Light up the virtual keyboard
      setPressedKey(e.key.toUpperCase());
    };

    const handleGlobalKeyUp = () => {
      setPressedKey(null);
    };

    document.addEventListener("keydown", handleGlobalKeyDown);
    document.addEventListener("keyup", handleGlobalKeyUp);
    return () => {
      document.removeEventListener("keydown", handleGlobalKeyDown);
      document.removeEventListener("keyup", handleGlobalKeyUp);
    };
  }, [status]);

  // Timer loop
  useEffect(() => {
    let timerId;
    if (status === 'running') {
      const interval = 1000;
      let durationElapsed = 0;

      timerId = setInterval(() => {
        durationElapsed += 1;

        // Calculate dynamic properties at this second
        setTimeLeft((prev) => {
          if (limitType === 'time') {
            if (prev <= 1) {
              setStatus('finished');
              clearInterval(timerId);
              return 0;
            }
            return prev - 1;
          } else {
            // Under word limit mode, count time upwards
            return prev + 1;
          }
        });

        // Track stats for the chart
        // Calculate WPM at current block
        setChartData((prevData) => {
          const currentTypingSecs = limitType === 'time' ? (timeLimit - timeLeft + 1) : (durationElapsed);
          if (currentTypingSecs <= 0) return prevData;

          // Temp correct character calculations
          const currentInput = inputRef.current?.value || "";
          let tempCorrect = 0;
          for (let i = 0; i < currentInput.length; i++) {
            if (currentInput[i] === targetText[i]) tempCorrect++;
          }

          const currentWpm = Math.round((tempCorrect / 5) / (currentTypingSecs / 60));
          const currentRawWpm = Math.round((currentInput.length / 5) / (currentTypingSecs / 60));

          return [
            ...prevData,
            {
              time: currentTypingSecs,
              wpm: isNaN(currentWpm) ? 0 : currentWpm,
              rawWpm: isNaN(currentRawWpm) ? 0 : currentRawWpm
            }
          ];
        });
      }, interval);
    }

    return () => clearInterval(timerId);
  }, [status, timeLeft, targetText, limitType, timeLimit]);

  // Handle typing input changes
  const handleInputChange = (e) => {
    const val = e.target.value;

    // Safety check if typing is finished
    if (status === 'finished') return;

    // Start timer on first keystroke
    let newStatus = status;
    if (status === 'waiting') {
      newStatus = 'running';
      setStatus('running');
    }

    // Play synthesized mechanical keyboard sound effects
    const lastChar = val[val.length - 1];
    const prevVal = userInput;

    if (val.length > prevVal.length) {
      // Keystroke typed
      setTotalKeyCount(prev => prev + 1);
      const targetChar = targetText[val.length - 1];

      if (lastChar === targetChar) {
        setCorrectKeyCount(prev => prev + 1);
        if (lastChar === " ") {
          synthSound('space', soundEnabled);
        } else {
          synthSound('click', soundEnabled);
        }
      } else {
        // Track error character in dictionary
        if (targetChar) {
          setErrorsList(prev => ({
            ...prev,
            [targetChar]: (prev[targetChar] || 0) + 1
          }));
        }
        synthSound('error', soundEnabled);
      }
    } else if (val.length < prevVal.length) {
      // Backspace
      // Synthesize soft click
      synthSound('click', soundEnabled);
    }

    setUserInput(val);

    // Auto-complete check for word Mode or when text fully typed
    if (val.length >= targetText.length) {
      setStatus('finished');
    } else if (limitType === 'words') {
      // Check if correct number of words typed
      const typedWordsCount = val.trim().split(/\s+/).length;
      const targetWordsCount = targetText.trim().split(/\s+/).length;
      if (typedWordsCount >= targetWordsCount && val[val.length - 1] === ' ') {
        setStatus('finished');
      }
    }
  };

  // Prevent paste event to keep tests authentic
  const handlePaste = (e) => {
    e.preventDefault();
  };

  // Stat calculation for dashboard
  const timeTakenSecs = limitType === 'time'
    ? (timeLimit - timeLeft)
    : timeLeft;

  const activeDuration = timeTakenSecs || 1;
  const correctCount = userInput.split("").filter((char, i) => char === targetText[i]).length;
  const netWpm = Math.round((correctCount / 5) / (activeDuration / 60)) || 0;
  const rawWpm = Math.round((userInput.length / 5) / (activeDuration / 60)) || 0;
  const accuracy = totalKeyCount > 0 ? Math.round((correctKeyCount / totalKeyCount) * 100) : 100;

  // Words breakdown representation
  const wordStatus = () => {
    if (netWpm < 30) return { rank: "Turtle 🐢", desc: "Keep practicing, focus on finger placement!" };
    if (netWpm < 50) return { rank: "Rabbit 🐇", desc: "Good pace! Try to improve accuracy above 90%." };
    if (netWpm < 85) return { rank: "Cheetah 🐆", desc: "Fast Typist! Excellent coordination." };
    if (netWpm < 120) return { rank: "Fighter Jet ✈️", desc: "Elite speed! You write code at lightspeed!" };
    return { rank: "Antigravity Master 🌌", desc: "Extraordinary speed! You broke the sound barrier!" };
  };

  // Keyboard Rows layout representation
  const rows = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", ";"],
    ["Z", "X", "C", "V", "B", "N", "M", ",", ".", "/"],
    ["SPACE"]
  ];

  // SVG Chart path compiler
  const compileChartSVGPaths = () => {
    if (chartData.length < 2) return { wpmLine: "", rawWpmLine: "", fillArea: "" };

    // Width and height of charting box
    const chartW = 760;
    const chartH = 180;
    const padding = 20;

    const maxWpmVal = Math.max(...chartData.map(d => Math.max(d.wpm, d.rawWpm)), 80);
    const timeArray = chartData.map(d => d.time);
    const maxTimeVal = Math.max(...timeArray, 1);

    const getX = (t) => padding + ((t / maxTimeVal) * (chartW - padding * 2));
    const getY = (w) => chartH - padding - ((w / maxWpmVal) * (chartH - padding * 2));

    let wpmLine = `M ${getX(chartData[0].time)} ${getY(chartData[0].wpm)}`;
    let rawWpmLine = `M ${getX(chartData[0].time)} ${getY(chartData[0].rawWpm)}`;
    let fillArea = `M ${getX(chartData[0].time)} ${chartH - padding}`;

    chartData.forEach((point) => {
      const cx = getX(point.time);
      wpmLine += ` L ${cx} ${getY(point.wpm)}`;
      rawWpmLine += ` L ${cx} ${getY(point.rawWpm)}`;
    });

    // Make polygon path for gradient background
    chartData.forEach((point) => {
      fillArea += ` L ${getX(point.time)} ${getY(point.wpm)}`;
    });
    fillArea += ` L ${getX(chartData[chartData.length - 1].time)} ${chartH - padding} Z`;

    return { wpmLine, rawWpmLine, fillArea };
  };

  const svgPaths = compileChartSVGPaths();

  // Scroll current line into view
  useEffect(() => {
    if (scrollRef.current) {
      const activeChar = scrollRef.current.querySelector(".caret-active-marker");
      if (activeChar) {
        activeChar.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [userInput]);

  return (
    <div className={`min-h-screen ${THEMES.find(t => t.id === selectedTheme)?.class} flex flex-col justify-between transition-colors duration-500 pb-10 bg-bg-base font-sans`}>

      {/* Header bar */}
      <header className="w-full max-w-5xl mx-auto px-6 py-6 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-text-accent/15 flex items-center justify-center border border-text-accent/30 neon-glow animate-pulse">
            <Keyboard className="text-text-accent w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-main tracking-tight font-sans m-0 flex items-center gap-2">
              SwiftTyper <span className="text-xs bg-text-accent/20 text-text-accent px-2 py-0.5 rounded-full font-mono">100DaysCode</span>
            </h1>
            <p className="text-xs text-text-muted">Mastering Speed & Rhythm in style</p>
          </div>
        </div>

        {/* Global Toolbar and Themes */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Sounds */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-panel border border-text-muted/15 text-text-main hover:border-text-accent/50 transition-all text-xs"
            title="Toggle mechanical typing keyboard sounds"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-text-accent animate-bounce" />
                <span className="opacity-90 font-mono text-[10px]">SOUND ON</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-text-muted" />
                <span className="opacity-60 font-mono text-[10px]">MUTED</span>
              </>
            )}
          </button>

          {/* Theme custom pill list */}
          <div className="flex items-center gap-1 bg-bg-panel border border-text-muted/10 p-1.5 rounded-xl">
            {THEMES.map(theme => (
              <button
                key={theme.id}
                onClick={() => setSelectedTheme(theme.id)}
                className={`w-5 h-5 rounded-full border transition-all flex items-center justify-center`}
                style={{
                  backgroundColor: theme.dotColor,
                  borderColor: selectedTheme === theme.id ? '#ffffff' : 'transparent',
                  transform: selectedTheme === theme.id ? 'scale(1.15)' : 'scale(0.95)'
                }}
                title={theme.name}
              >
                {selectedTheme === theme.id && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Context container */}
      <main className="w-full max-w-5xl mx-auto px-6 flex-grow flex flex-col justify-center gap-8">

        {/* Settings Glassmorphic Toolbar (Select Category, Modes, Customizers) */}
        {status === 'waiting' && (
          <div className="w-full rounded-2xl glassmorphism-dark p-4 flex flex-col md:flex-row items-center justify-between gap-4 border border-text-muted/10 animate-fade-in">
            {/* Category selection */}
            <div className="flex items-center gap-1 bg-bg-base/60 p-1 rounded-xl w-full md:w-auto">
              {Object.entries(CATEGORIES).map(([key, cat]) => {
                const IconComponent = cat.icon;
                return (
                  <button
                    key={key}
                    onClick={() => setCategory(key)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all flex-1 md:flex-none ${category === key ? 'bg-text-accent text-white shadow-md' : 'text-text-muted hover:text-text-main'}`}
                  >
                    <IconComponent className="w-3.5 h-3.5" />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Test Limit Options */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              {/* Type toggle */}
              <div className="flex items-center bg-bg-base/60 p-1 rounded-xl w-full sm:w-auto">
                <button
                  onClick={() => setLimitType('time')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${limitType === 'time' ? 'bg-bg-panel text-text-accent shadow-sm border border-text-accent/15' : 'text-text-muted'}`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Time Trial
                </button>
                <button
                  onClick={() => setLimitType('words')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${limitType === 'words' ? 'bg-bg-panel text-text-accent shadow-sm border border-text-accent/15' : 'text-text-muted'}`}
                >
                  <FileTextIcon className="w-3.5 h-3.5" />
                  Words Goal
                </button>
              </div>

              {/* Intervals selection */}
              <div className="flex items-center bg-bg-base/60 p-1 rounded-xl w-full sm:w-auto overflow-hidden">
                {limitType === 'time' ? (
                  [15, 30, 60, 120].map((t) => (
                    <button
                      key={t}
                      onClick={() => setTimeLimit(t)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all flex-1 ${timeLimit === t ? 'bg-text-accent text-white font-bold' : 'text-text-muted hover:text-text-main'}`}
                    >
                      {t}s
                    </button>
                  ))
                ) : (
                  [10, 25, 50, 100].map((w) => (
                    <button
                      key={w}
                      onClick={() => setWordLimit(w)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all flex-1 ${wordLimit === w ? 'bg-text-accent text-white font-bold' : 'text-text-muted hover:text-text-main'}`}
                    >
                      {w}w
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Caret customizer */}
            <div className="hidden lg:flex items-center gap-1 bg-bg-base/60 p-1.5 rounded-xl">
              <span className="text-[10px] text-text-muted px-2 font-mono uppercase tracking-wider">Caret:</span>
              {['line', 'block', 'underline'].map((style) => (
                <button
                  key={style}
                  onClick={() => setCaretStyle(style)}
                  className={`px-2 py-1 rounded text-xs font-mono capitalize transition-all ${caretStyle === style ? 'bg-bg-panel text-text-accent border border-text-accent/10' : 'text-text-muted hover:text-text-main'}`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TYPING BLOCK & STATUS */}
        {status !== 'finished' ? (
          <div className="w-full relative">
            {/* Realtime Stats / Countdown */}
            <div className="flex justify-between items-center mb-5 px-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-text-accent animate-ping"></span>
                <span className="text-xs uppercase text-text-muted tracking-widest font-mono">STATUS: {status.toUpperCase()}</span>
                {status === 'running' && (
                  <span className="text-xs bg-text-accent/10 text-text-accent border border-text-accent/20 px-2.5 py-0.5 rounded-full font-mono">
                    Typing...
                  </span>
                )}
              </div>

              {/* Dynamic counter */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-text-accent" />
                  <span className="text-xl font-bold font-mono text-text-accent">
                    {limitType === 'time' ? `${timeLeft}s` : `${timeTakenSecs}s`}
                  </span>
                </div>

                {/* Progress bar */}
                {limitType === 'words' && (
                  <div className="text-xs text-text-muted font-mono leading-none bg-bg-panel border border-text-muted/15 px-3 py-1.5 rounded-lg">
                    Words: <span className="text-text-main font-bold">{userInput.trim() ? userInput.trim().split(/\s+/).length : 0}</span> / {wordLimit}
                  </div>
                )}
              </div>
            </div>

            {/* Glassmorphic typing arena */}
            <div
              className="w-full min-h-[180px] rounded-3xl p-8 glassmorphism border border-text-muted/10 relative overflow-hidden transition-all duration-300 shadow-xl cursor-text"
              onClick={() => inputRef.current?.focus()}
            >
              {/* Fake hidden input */}
              <input
                ref={inputRef}
                type="text"
                className="absolute opacity-0 top-0 left-0 -z-50 w-0 h-0"
                value={userInput}
                onChange={handleInputChange}
                onPaste={handlePaste}
                autoFocus
              />

              {/* Blur backdrop overlay if not active */}
              {status === 'waiting' && (
                <div className="absolute inset-0 bg-bg-panel/40 backdrop-blur-[2px] flex items-center justify-center z-10 select-none animate-fade-in pointer-events-none">
                  <div className="flex flex-col items-center gap-2 bg-bg-base/90 border border-text-accent/15 px-6 py-3 rounded-2xl shadow-lg pulse-ring-animate">
                    <span className="text-sm font-semibold text-text-main flex items-center gap-1.5 whitespace-nowrap">
                      <Sparkles className="w-4 h-4 text-text-accent animate-spin" />
                      Press any key or click here to start typing
                    </span>
                  </div>
                </div>
              )}

              {/* Text Layout */}
              <div
                ref={scrollRef}
                className="max-h-[140px] overflow-y-auto text-xl md:text-2xl font-mono leading-relaxed tracking-wide transition-all duration-200 select-none p-1"
                style={{ scrollbarWidth: 'none' }}
              >
                {targetText.split("").map((char, index) => {
                  let color = "text-text-muted"; // Unseen character
                  let isCurrent = index === userInput.length;
                  let isExtra = false;

                  if (index < userInput.length) {
                    const typedChar = userInput[index];
                    color = typedChar === char ? "text-text-main font-medium" : "text-incorrect bg-incorrect-bg rounded px-0.5 border-b border-incorrect";
                  }

                  // Active caret classes based on selected style
                  let caretClass = "";
                  if (isCurrent && status !== "finished") {
                    if (caretStyle === 'line') {
                      caretClass = "border-l-2 border-caret caret-animate caret-active-marker";
                    } else if (caretStyle === 'block') {
                      caretClass = "bg-caret text-bg-base caret-animate caret-active-marker rounded px-0.5";
                    } else if (caretStyle === 'underline') {
                      caretClass = "border-b-2 border-caret caret-animate caret-active-marker";
                    }
                  }

                  return (
                    <span
                      key={index}
                      className={`${color} ${caretClass} transition-colors duration-150 inline-block`}
                    >
                      {char}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Quick reset visual control */}
            <div className="mt-6 flex justify-center items-center gap-4">
              <button
                onClick={resetTest}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-bg-panel border border-text-muted/15 text-text-muted hover:text-text-main hover:border-text-accent/50 transition-all font-semibold text-sm group"
              >
                <RotateCcw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-300 text-text-accent" />
                <span>Restart Session</span>
              </button>
            </div>
          </div>
        ) : (
          /* DETAILED STATISTICS PANEL (FINISHED TEST) */
          <div className="w-full glassmorphism-dark rounded-3xl p-6 md:p-8 border border-text-accent/15 shadow-2xl relative overflow-hidden animate-fade-in">

            {/* Top Badge of rank */}
            <div className="flex flex-col sm:flex-row items-center justify-between border-b border-text-muted/15 pb-6 mb-6 gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-text-accent/20 flex items-center justify-center border border-text-accent/35">
                  <Trophy className="text-text-accent w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-main font-sans">Performance Report</h3>
                  <p className="text-xs text-text-accent italic font-mono">{wordStatus().rank}</p>
                </div>
              </div>

              {/* Interactive Tabs */}
              <div className="flex items-center bg-bg-base/60 p-1 rounded-xl">
                <button
                  onClick={() => setActiveTab('stats')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab === 'stats' ? 'bg-text-accent text-white' : 'text-text-muted hover:text-text-main'}`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  Speed Analytics
                </button>
                <button
                  onClick={() => setActiveTab('incorrect')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab === 'incorrect' ? 'bg-text-accent text-white' : 'text-text-muted hover:text-text-main'}`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Missed Characters
                </button>
              </div>
            </div>

            {activeTab === 'stats' ? (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                {/* WPM */}
                <div className="bg-bg-panel/40 border border-text-muted/10 p-5 rounded-2xl flex flex-col justify-center items-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-text-accent to-caret"></div>
                  <span className="text-[10px] text-text-accent font-semibold uppercase tracking-widest font-mono mb-1">Net Speed</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl md:text-5xl font-extrabold font-mono text-text-main">{netWpm}</span>
                    <span className="text-xs text-text-muted font-bold font-mono">WPM</span>
                  </div>
                  <p className="text-[10px] text-text-muted mt-2 font-mono">Raw speed: {rawWpm} WPM</p>
                </div>

                {/* ACCURACY */}
                <div className="bg-bg-panel/40 border border-text-muted/10 p-5 rounded-2xl flex flex-col justify-center items-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-[3px] bg-green-500"></div>
                  <span className="text-[10px] text-green-500 font-semibold uppercase tracking-widest font-mono mb-1">Accuracy</span>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-4xl md:text-5xl font-extrabold font-mono text-text-main">{accuracy}</span>
                    <span className="text-xs text-text-muted font-bold font-mono">%</span>
                  </div>
                  <p className="text-[10px] text-text-muted mt-2 font-mono">Keys: {correctKeyCount} / {totalKeyCount}</p>
                </div>

                {/* DURATION */}
                <div className="bg-bg-panel/40 border border-text-muted/10 p-5 rounded-2xl flex flex-col justify-center items-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-[3px] bg-indigo-400"></div>
                  <span className="text-[10px] text-indigo-400 font-semibold uppercase tracking-widest font-mono mb-1">Duration</span>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-4xl md:text-5xl font-extrabold font-mono text-text-main">{timeTakenSecs}</span>
                    <span className="text-xs text-text-muted font-bold font-mono">Sec</span>
                  </div>
                  <p className="text-[10px] text-text-muted mt-2 font-mono">Limit mode: {limitType}</p>
                </div>

                {/* VERDICT SUMMARY */}
                <div className="bg-bg-panel/40 border border-text-muted/10 p-5 rounded-2xl flex flex-col justify-center relative overflow-hidden md:col-span-1">
                  <span className="text-[10px] text-text-main font-semibold uppercase tracking-widest font-mono mb-1">Verdict</span>
                  <p className="text-xs text-text-main font-medium mt-1 leading-relaxed">{wordStatus().desc}</p>
                </div>
              </div>
            ) : (
              /* Heatmap & Mistake Tracker */
              <div className="bg-bg-panel/30 border border-text-muted/10 p-6 rounded-2xl mb-8 flex flex-col items-center justify-center min-h-[140px]">
                <h4 className="text-xs font-semibold font-mono uppercase text-text-muted tracking-widest mb-4">Error Breakdown by Character</h4>

                {Object.keys(errorsList).length > 0 ? (
                  <div className="flex flex-wrap justify-center gap-3">
                    {Object.entries(errorsList).sort((a, b) => b[1] - a[1]).map(([char, count]) => (
                      <div
                        key={char}
                        className="bg-incorrect-bg border border-incorrect/30 rounded-xl p-3 flex flex-col items-center min-w-[50px] shadow-sm relative"
                      >
                        <span className="text-lg font-bold font-mono text-incorrect">{char === " " ? "␣" : char}</span>
                        <span className="text-[10px] mt-1 bg-incorrect/15 text-incorrect px-1.5 py-0.5 rounded-full font-mono font-bold">
                          {count} {count === 1 ? 'miss' : 'misses'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-text-muted text-xs text-center py-4">
                    <CheckCircle className="w-10 h-10 text-green-500 animate-bounce" />
                    <span>0 errors recorded! Flawless keyboard accuracy!</span>
                  </div>
                )}
              </div>
            )}

            {/* REALTIME SVG PROGRESS CHART */}
            {chartData.length >= 2 && activeTab === 'stats' && (
              <div className="bg-bg-panel/30 border border-text-muted/10 p-4 rounded-2xl mb-6 relative">
                <h4 className="text-[10px] font-semibold font-mono uppercase text-text-muted tracking-widest mb-3 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-text-accent" /> Speed Progression (Seconds vs WPM)</h4>

                {/* Custom SVG Line Chart */}
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 760 180"
                    className="w-full min-w-[600px] h-[160px] select-none"
                  >
                    {/* Gradients */}
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent-color)" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="var(--accent-color)" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Gridlines */}
                    <line x1="20" y1="20" x2="740" y2="20" stroke="var(--text-muted)" strokeOpacity="0.08" strokeDasharray="3,3" />
                    <line x1="20" y1="75" x2="740" y2="75" stroke="var(--text-muted)" strokeOpacity="0.08" strokeDasharray="3,3" />
                    <line x1="20" y1="130" x2="740" y2="130" stroke="var(--text-muted)" strokeOpacity="0.08" strokeDasharray="3,3" />

                    {/* Gradient Area under curve */}
                    <path
                      d={svgPaths.fillArea}
                      fill="url(#chartGradient)"
                    />

                    {/* Line paths */}
                    <path
                      d={svgPaths.wpmLine}
                      fill="none"
                      stroke="var(--accent-color)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-all duration-300"
                    />
                    <path
                      d={svgPaths.rawWpmLine}
                      fill="none"
                      stroke="var(--text-muted)"
                      strokeWidth="1.5"
                      strokeDasharray="4,4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="opacity-70 transition-all duration-300"
                    />

                    {/* Key dots overlay */}
                    {chartData.map((d, i) => {
                      const chartW = 760;
                      const chartH = 180;
                      const padding = 20;
                      const maxWpmVal = Math.max(...chartData.map(pt => Math.max(pt.wpm, pt.rawWpm)), 80);
                      const maxTimeVal = Math.max(...chartData.map(pt => pt.time), 1);
                      const getX = (t) => padding + ((t / maxTimeVal) * (chartW - padding * 2));
                      const getY = (w) => chartH - padding - ((w / maxWpmVal) * (chartH - padding * 2));

                      return (
                        <g key={i} className="group/dot cursor-pointer">
                          <circle
                            cx={getX(d.time)}
                            cy={getY(d.wpm)}
                            r="4.5"
                            fill="var(--bg-color)"
                            stroke="var(--accent-color)"
                            strokeWidth="2.5"
                          />
                          {/* Tooltip elements on hover */}
                          <rect
                            x={getX(d.time) - 30}
                            y={getY(d.wpm) - 35}
                            width="60"
                            height="22"
                            rx="5"
                            fill="var(--panel-color)"
                            stroke="var(--accent-color)"
                            strokeWidth="0.8"
                            className="opacity-0 group-hover/dot:opacity-100 transition-opacity duration-150 pointer-events-none"
                          />
                          <text
                            x={getX(d.time)}
                            y={getY(d.wpm) - 20}
                            fill="var(--text-main)"
                            fontSize="9"
                            fontWeight="bold"
                            fontFamily="monospace"
                            textAnchor="middle"
                            className="opacity-0 group-hover/dot:opacity-100 transition-opacity duration-150 pointer-events-none"
                          >
                            {d.wpm} WPM
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {/* Chart Legend info */}
                  <div className="flex items-center justify-center gap-6 mt-2 text-[10px] filter opacity-80 font-mono">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-1 bg-text-accent rounded-full"></span>
                      <span className="text-text-main">Net WPM (Speed)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-1 bg-text-muted border-t border-dashed rounded-full"></span>
                      <span className="text-text-muted">Raw WPM (Total keys)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Actions restart */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={resetTest}
                className="w-full sm:w-auto px-8 py-3 rounded-2xl bg-text-accent hover:opacity-90 active:scale-95 text-white font-bold transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-text-accent/20"
              >
                <RotateCcw className="w-4 h-4 animate-spin-reverse" />
                <span>Start New Test</span>
              </button>
            </div>
          </div>
        )}

        {/* VIRTUAL KEYBOARD GRAPHIC DISPLAY */}
        {status !== 'finished' && (
          <div className="w-full max-w-3xl mx-auto mt-2 select-none animate-fade-in opacity-80 hover:opacity-100 transition-opacity duration-300">
            <div className="bg-bg-panel/40 border border-text-muted/10 p-4 rounded-2xl flex flex-col gap-1.5">
              {rows.map((row, rIndex) => (
                <div key={rIndex} className="flex justify-center gap-1">
                  {row.map((key) => {
                    const isActive = pressedKey === key;
                    const isSpace = key === 'SPACE';

                    return (
                      <div
                        key={key}
                        className={`
                          text-[10px] md:text-xs font-mono font-bold rounded-lg border transition-all duration-75 flex items-center justify-center
                          ${isSpace ? 'w-48 h-8 md:h-10' : 'w-7 h-7 md:w-9 md:h-9'}
                          ${isActive
                            ? 'bg-text-accent text-white scale-95 border-text-accent shadow-[0_0_10px_rgba(var(--accent-color),0.5)]'
                            : 'bg-bg-base/70 border-text-muted/15 text-text-muted'
                          }
                        `}
                      >
                        {isSpace ? '' : key}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Guide Info */}
            <div className="text-[10px] text-text-muted flex justify-center gap-6 mt-3 font-mono leading-none">
              <span>Shift: Autoguard</span>
              <span>Backspace: Enabled</span>
              <span>Caps Lock: Ignored</span>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER BAR */}
      <footer className="w-full max-w-5xl mx-auto px-6 mt-12 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-mono text-text-muted">
        <div>
          <span>Press <kbd className="px-1.5 py-0.5 rounded bg-bg-panel border border-text-muted/15 font-bold">Esc</kbd> or click the key graphic anytime to restart test.</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span>Aesthetic Dark Mode active</span>
          <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
        </div>
      </footer>
    </div>
  );
}

// Inline FileTextIcon SVG component declaration (for icons fallback)
function FileTextIcon(props) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </svg>
  );
}
