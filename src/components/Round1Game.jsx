import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2, AlertCircle, Timer, Award, Flag, User, Calendar,
  ArrowRight, Layers, Landmark, RotateCcw, BookOpen, ChevronDown, ChevronUp
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/audio';
import { stationStore } from '../services/store';
import Round1CardArt from './Round1CardArt';

const CARD_THEMES = {
  orange: { frame: 'bg-[#fff5eb] border-[#f97316]', badge: 'bg-[#f97316] text-white' },
  emerald: { frame: 'bg-[#ecfdf5] border-[#10b981]', badge: 'bg-[#10b981] text-white' },
  pink: { frame: 'bg-[#fdf2f8] border-[#ec4899]', badge: 'bg-[#ec4899] text-white' },
  purple: { frame: 'bg-[#f5f3ff] border-[#8b5cf6]', badge: 'bg-[#8b5cf6] text-white' },
  lime: { frame: 'bg-[#f7fee7] border-[#84cc16]', badge: 'bg-[#65a30d] text-white' },
  violet: { frame: 'bg-[#f3e8ff] border-[#9333ea]', badge: 'bg-[#9333ea] text-white' },
  blue: { frame: 'bg-[#eff6ff] border-[#3b82f6]', badge: 'bg-[#2563eb] text-white' },
  amber: { frame: 'bg-[#fffbeb] border-[#f59e0b]', badge: 'bg-[#d97706] text-white' },
  green: { frame: 'bg-[#f0fdf4] border-[#22c55e]', badge: 'bg-[#16a34a] text-white' },
  rose: { frame: 'bg-[#fff1f2] border-[#f43f5e]', badge: 'bg-[#e11d48] text-white' }
};

export default function Round1Game({ teamInfo, onRoundComplete }) {
  const settings = stationStore.getSettings();
  const allQuestions = stationStore.getRound1Questions();

  const totalTimeLimit = settings.totalTimeLimit || 180;
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [solvedSets, setSolvedSets] = useState([]);
  const [score, setScore] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [timeLeft, setTimeLeft] = useState(totalTimeLimit);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showTheory, setShowTheory] = useState(true);
  const round2TheoryCards = stationStore.getRound2Cards();

  // Active Category Tab: 'event' | 'character' | 'time' | 'location'
  const [activeTab, setActiveTab] = useState('event');

  // 4 slots in the active 2x2 assembly board
  const [selectedSlots, setSelectedSlots] = useState({
    event: null,
    character: null,
    time: null,
    location: null
  });

  // Instant feedback state ('idle' | 'correct' | 'wrong')
  const [feedback, setFeedback] = useState({ status: 'idle', message: '', wrongSlots: [] });
  const evalTimerRef = useRef(null);

  // Shuffled card pools
  const [poolEvents, setPoolEvents] = useState([]);
  const [poolCharacters, setPoolCharacters] = useState([]);
  const [poolTimes, setPoolTimes] = useState([]);
  const [poolLocations, setPoolLocations] = useState([]);

  useEffect(() => {
    const count = Math.min(settings.round1QuestionCount || 4, allQuestions.length || 4);
    const chosen = [...allQuestions].sort(() => 0.5 - Math.random()).slice(0, count);
    setSelectedQuestions(chosen);
    setSolvedSets([]);
    setScore(0);
    setElapsedTime(0);
    setTimeLeft(totalTimeLimit);
    setIsCompleted(false);

    setPoolEvents(chosen.map(q => ({ id: q.id, text: q.event, imageUrl: q.imageUrl, themeColor: q.themeColor })).sort(() => 0.5 - Math.random()));
    setPoolCharacters(chosen.map(q => ({ id: q.id, text: q.character })).sort(() => 0.5 - Math.random()));
    setPoolTimes(chosen.map(q => ({ id: q.id, text: q.time })).sort(() => 0.5 - Math.random()));
    setPoolLocations(chosen.map(q => ({ id: q.id, text: q.location })).sort(() => 0.5 - Math.random()));

    return () => {
      if (evalTimerRef.current) clearTimeout(evalTimerRef.current);
    };
  }, []);

  // Shared 180s countdown timer across both rounds
  useEffect(() => {
    if (isCompleted) return;
    const timer = setInterval(() => {
      setElapsedTime(prev => prev + 1);
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsCompleted(true);
          sound.playError();
          return 0;
        }
        if (prev <= 15) sound.playTick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isCompleted]);

  // Evaluate immediately when all 4 slots are filled ("ra đáp án liền")
  const evaluateInstantMatch = (slots) => {
    if (!slots.event || !slots.character || !slots.time || !slots.location) return;

    const targetId = slots.event.id;
    const wrongSlots = [];
    if (slots.character.id !== targetId) wrongSlots.push('character');
    if (slots.time.id !== targetId) wrongSlots.push('time');
    if (slots.location.id !== targetId) wrongSlots.push('location');

    if (wrongSlots.length === 0) {
      // Matched 4-card set!
      sound.playMatch();
      const matchedQuestion = selectedQuestions.find(q => q.id === targetId);
      const pts = settings.round1ScorePerMatch || 25;
      setScore(prev => prev + pts);
      setFeedback({
        status: 'correct',
        message: `Chính xác! Đã ghép xong bộ "${slots.event.text}" (+${pts}đ)`,
        wrongSlots: []
      });

      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.6 }
      });

      evalTimerRef.current = setTimeout(() => {
        // Remove solved cards from pools
        setPoolEvents(prev => prev.filter(x => x.id !== targetId));
        setPoolCharacters(prev => prev.filter(x => x.id !== targetId));
        setPoolTimes(prev => prev.filter(x => x.id !== targetId));
        setPoolLocations(prev => prev.filter(x => x.id !== targetId));

        setSolvedSets(prev => {
          const nextSolved = matchedQuestion ? [matchedQuestion, ...prev] : prev;
          if (nextSolved.length >= selectedQuestions.length) {
            setIsCompleted(true);
            sound.playVictory();
          }
          return nextSolved;
        });

        setSelectedSlots({ event: null, character: null, time: null, location: null });
        setFeedback({ status: 'idle', message: '', wrongSlots: [] });
        setActiveTab('event');
      }, 650);
    } else {
      // Instant mismatch feedback
      sound.playError();
      const labelMap = { character: 'Nhân vật', time: 'Thời gian', location: 'Địa điểm' };
      setFeedback({
        status: 'wrong',
        message: `Chưa khớp ở: ${wrongSlots.map(s => labelMap[s]).join(', ')}. Chạm thẻ sai để đổi ngay!`,
        wrongSlots
      });
    }
  };

  const handleSelect = (category, item) => {
    if (feedback.status === 'correct' || isCompleted) return;
    sound.playClick();

    const nextSlots = {
      ...selectedSlots,
      [category]: item
    };
    setSelectedSlots(nextSlots);
    setFeedback({ status: 'idle', message: '', wrongSlots: [] });

    // Check if all 4 slots are filled -> instant answer evaluation!
    if (nextSlots.event && nextSlots.character && nextSlots.time && nextSlots.location) {
      evaluateInstantMatch(nextSlots);
      return;
    }

    // Auto-advance to the next empty slot
    const order = ['event', 'character', 'time', 'location'];
    const nextEmpty = order.find(key => key !== category && !nextSlots[key]);
    if (nextEmpty) {
      setActiveTab(nextEmpty);
    }
  };

  const handleClearSlot = (category) => {
    if (feedback.status === 'correct') return;
    sound.playClick();
    setSelectedSlots(prev => ({ ...prev, [category]: null }));
    setFeedback({ status: 'idle', message: '', wrongSlots: [] });
    setActiveTab(category);
  };

  const handleResetBoard = () => {
    if (feedback.status === 'correct') return;
    sound.playClick();
    setSelectedSlots({ event: null, character: null, time: null, location: null });
    setFeedback({ status: 'idle', message: '', wrongSlots: [] });
    setActiveTab('event');
  };

  const handleProceedToRound2 = () => {
    sound.playClick();
    const isRound1Passed = solvedSets.length >= selectedQuestions.length && timeLeft > 0;
    onRoundComplete({
      score,
      baseScore: score,
      speedBonus: 0,
      time: elapsedTime,
      remainingTime: timeLeft,
      round1Passed: isRound1Passed,
      solvedCount: solvedSets.length,
      totalCount: selectedQuestions.length
    });
  };

  if (!selectedQuestions.length) {
    return (
      <div className="min-h-[calc(100dvh-56px)] bg-[#fffdf7] flex items-center justify-center p-8 text-center text-slate-800 font-heading font-bold">
        Đang chuẩn bị các bộ thẻ...
      </div>
    );
  }

  const activeTheme = selectedSlots.event?.themeColor
    ? (CARD_THEMES[selectedSlots.event.themeColor] || CARD_THEMES.orange)
    : CARD_THEMES.amber;

  return (
    <div className="min-h-[calc(100dvh-56px)] bg-gradient-to-b from-[#fffdf7] via-[#fef7ea] to-[#f6efe2] text-slate-900 p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4 flex flex-col justify-between">
      <div className="w-full max-w-4xl mx-auto">
        {/* Top HUD */}
        <div className="flex items-center justify-between bg-white/95 border-2 border-amber-200 rounded-2xl p-2 sm:p-2.5 mb-2.5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-orange-600 uppercase font-heading font-black tracking-wider block leading-tight">
                Vòng 1 • Ghép Bộ Thẻ
              </span>
              <div className="text-xs sm:text-sm font-heading font-black text-slate-900">
                Đã ghép: {solvedSets.length} / {selectedQuestions.length} bộ
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border-2 font-mono font-extrabold text-xs sm:text-sm ${
              timeLeft <= 20
                ? 'bg-rose-50 border-rose-400 text-rose-600 animate-pulse'
                : 'bg-sky-50 border-sky-200 text-sky-800'
            }`}>
              <Timer className="w-3.5 h-3.5 text-sky-600" />
              <span>{Math.floor(timeLeft / 60)}:{('0' + (timeLeft % 60)).slice(-2)}</span>
            </div>

            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 border-2 border-amber-300 font-heading font-black text-xs sm:text-sm text-amber-800">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>{score} đ</span>
            </div>
          </div>
        </div>

        {/* Active 2x2 Card Set Assembly Board */}
        <div className={`rounded-3xl border-[3px] p-2.5 sm:p-3 mb-2.5 shadow-md transition-all ${
          feedback.status === 'correct'
            ? 'bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200'
            : feedback.status === 'wrong'
            ? 'bg-rose-50/80 border-rose-400 animate-shake'
            : activeTheme.frame
        }`}>
          <div className="flex items-center justify-between mb-2 px-1">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-heading font-black uppercase tracking-wide ${
              feedback.status === 'correct' ? 'bg-emerald-600 text-white' : activeTheme.badge
            }`}>
              Bàn ghép bộ thẻ (4 ảnh)
            </span>
            {(selectedSlots.event || selectedSlots.character || selectedSlots.time || selectedSlots.location) && (
              <button
                onClick={handleResetBoard}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-rose-600 bg-white/80 px-2 py-0.5 rounded-lg border border-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Chọn lại
              </button>
            )}
          </div>

          {/* 4 Illustrated Slots (2x2 on mobile, 4-col on desktop for ultra-clean visibility) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Slot 1: Event */}
            <div
              onClick={() => setActiveTab('event')}
              className={`rounded-2xl border-2 p-2 cursor-pointer transition-all bg-white flex flex-col justify-between min-h-[96px] ${
                activeTab === 'event'
                  ? 'border-orange-500 ring-2 ring-orange-200'
                  : selectedSlots.event
                  ? 'border-emerald-500'
                  : 'border-dashed border-orange-300 bg-white/70'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-heading font-extrabold text-orange-700 uppercase">
                <span className="flex items-center gap-1"><Flag className="w-3 h-3" /> 1. Sự kiện</span>
                {selectedSlots.event && (
                  <button onClick={(e) => { e.stopPropagation(); handleClearSlot('event'); }} className="text-slate-400 hover:text-rose-600 px-1 font-bold">✕</button>
                )}
              </div>
              {selectedSlots.event ? (
                <div className="my-auto text-center pt-1">
                  <Round1CardArt type="event" questionId={selectedSlots.event.id} label={selectedSlots.event.text} customImageUrl={selectedSlots.event.imageUrl} size="slot" />
                  <div className="text-[11px] sm:text-xs font-heading font-extrabold text-slate-900 leading-tight line-clamp-2 mt-1">
                    {selectedSlots.event.text}
                  </div>
                </div>
              ) : (
                <div className="my-auto text-center text-[11px] text-slate-400 font-medium">Chạm chọn ảnh</div>
              )}
            </div>

            {/* Slot 2: Character */}
            <div
              onClick={() => setActiveTab('character')}
              className={`rounded-2xl border-2 p-2 cursor-pointer transition-all bg-white flex flex-col justify-between min-h-[96px] ${
                feedback.wrongSlots.includes('character')
                  ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300'
                  : activeTab === 'character'
                  ? 'border-purple-500 ring-2 ring-purple-200'
                  : selectedSlots.character
                  ? 'border-emerald-500'
                  : 'border-dashed border-purple-300 bg-white/70'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-heading font-extrabold text-purple-700 uppercase">
                <span className="flex items-center gap-1"><User className="w-3 h-3" /> 2. Nhân vật</span>
                {selectedSlots.character && (
                  <button onClick={(e) => { e.stopPropagation(); handleClearSlot('character'); }} className="text-slate-400 hover:text-rose-600 px-1 font-bold">✕</button>
                )}
              </div>
              {selectedSlots.character ? (
                <div className="my-auto text-center pt-1">
                  <Round1CardArt type="character" questionId={selectedSlots.character.id} label={selectedSlots.character.text} size="slot" />
                  <div className="text-[11px] sm:text-xs font-heading font-extrabold text-slate-900 leading-tight line-clamp-2 mt-1">
                    {selectedSlots.character.text}
                  </div>
                </div>
              ) : (
                <div className="my-auto text-center text-[11px] text-slate-400 font-medium">Chạm chọn ảnh</div>
              )}
            </div>

            {/* Slot 3: Time */}
            <div
              onClick={() => setActiveTab('time')}
              className={`rounded-2xl border-2 p-2 cursor-pointer transition-all bg-white flex flex-col justify-between min-h-[96px] ${
                feedback.wrongSlots.includes('time')
                  ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300'
                  : activeTab === 'time'
                  ? 'border-sky-500 ring-2 ring-sky-200'
                  : selectedSlots.time
                  ? 'border-emerald-500'
                  : 'border-dashed border-sky-300 bg-white/70'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-heading font-extrabold text-sky-700 uppercase">
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> 3. Thời gian</span>
                {selectedSlots.time && (
                  <button onClick={(e) => { e.stopPropagation(); handleClearSlot('time'); }} className="text-slate-400 hover:text-rose-600 px-1 font-bold">✕</button>
                )}
              </div>
              {selectedSlots.time ? (
                <div className="my-auto text-center pt-1">
                  <Round1CardArt type="time" questionId={selectedSlots.time.id} label={selectedSlots.time.text} size="slot" />
                  <div className="text-[11px] sm:text-xs font-mono font-extrabold text-slate-900 leading-tight line-clamp-2 mt-1">
                    {selectedSlots.time.text}
                  </div>
                </div>
              ) : (
                <div className="my-auto text-center text-[11px] text-slate-400 font-medium">Chạm chọn ảnh</div>
              )}
            </div>

            {/* Slot 4: Location */}
            <div
              onClick={() => setActiveTab('location')}
              className={`rounded-2xl border-2 p-2 cursor-pointer transition-all bg-white flex flex-col justify-between min-h-[96px] ${
                feedback.wrongSlots.includes('location')
                  ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300'
                  : activeTab === 'location'
                  ? 'border-pink-500 ring-2 ring-pink-200'
                  : selectedSlots.location
                  ? 'border-emerald-500'
                  : 'border-dashed border-pink-300 bg-white/70'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-heading font-extrabold text-pink-700 uppercase">
                <span className="flex items-center gap-1"><Landmark className="w-3 h-3" /> 4. Địa điểm</span>
                {selectedSlots.location && (
                  <button onClick={(e) => { e.stopPropagation(); handleClearSlot('location'); }} className="text-slate-400 hover:text-rose-600 px-1 font-bold">✕</button>
                )}
              </div>
              {selectedSlots.location ? (
                <div className="my-auto text-center pt-1">
                  <Round1CardArt type="location" questionId={selectedSlots.location.id} label={selectedSlots.location.text} size="slot" />
                  <div className="text-[11px] sm:text-xs font-heading font-extrabold text-slate-900 leading-tight line-clamp-2 mt-1">
                    {selectedSlots.location.text}
                  </div>
                </div>
              ) : (
                <div className="my-auto text-center text-[11px] text-slate-400 font-medium">Chạm chọn ảnh</div>
              )}
            </div>
          </div>

          {/* Instant Feedback Banner */}
          {feedback.status !== 'idle' && (
            <div className={`mt-2 p-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
              feedback.status === 'correct'
                ? 'bg-emerald-600 text-white'
                : 'bg-rose-100 text-rose-800 border border-rose-300'
            }`}>
              {feedback.status === 'correct' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}
        </div>

        {/* 4 Category Tabs */}
        <div className="grid grid-cols-4 gap-1.5 mb-2">
          <button
            onClick={() => { sound.playClick(); setActiveTab('event'); }}
            className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-heading font-extrabold transition-all flex items-center justify-center gap-1 cursor-pointer border-2 ${
              activeTab === 'event'
                ? 'bg-orange-500 text-white border-orange-600 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300'
            }`}
          >
            <Flag className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Sự kiện ({poolEvents.length})</span>
          </button>

          <button
            onClick={() => { sound.playClick(); setActiveTab('character'); }}
            className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-heading font-extrabold transition-all flex items-center justify-center gap-1 cursor-pointer border-2 ${
              activeTab === 'character'
                ? 'bg-purple-600 text-white border-purple-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Nhân vật ({poolCharacters.length})</span>
          </button>

          <button
            onClick={() => { sound.playClick(); setActiveTab('time'); }}
            className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-heading font-extrabold transition-all flex items-center justify-center gap-1 cursor-pointer border-2 ${
              activeTab === 'time'
                ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Thời gian ({poolTimes.length})</span>
          </button>

          <button
            onClick={() => { sound.playClick(); setActiveTab('location'); }}
            className={`py-2 px-1 rounded-xl text-[11px] sm:text-xs font-heading font-extrabold transition-all flex items-center justify-center gap-1 cursor-pointer border-2 ${
              activeTab === 'location'
                ? 'bg-pink-600 text-white border-pink-700 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-pink-300'
            }`}
          >
            <Landmark className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Địa điểm ({poolLocations.length})</span>
          </button>
        </div>

        {/* Illustrated Card Deck (Every card is an image, zero hints!) */}
        <div className="bg-white/95 border-2 border-amber-200/80 rounded-2xl p-2 sm:p-3 mb-2.5 shadow-inner">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {activeTab === 'event' && poolEvents.map((item) => {
              const isSelected = selectedSlots.event?.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect('event', item)}
                  className={`p-2 rounded-2xl text-center border-2 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50 border-orange-500 ring-2 ring-orange-200'
                      : 'bg-white border-slate-200 hover:border-orange-300'
                  }`}
                >
                  <Round1CardArt type="event" questionId={item.id} label={item.text} customImageUrl={item.imageUrl} />
                  <div className="font-heading font-extrabold text-[11px] sm:text-xs text-slate-900 leading-tight line-clamp-2">
                    {item.text}
                  </div>
                </button>
              );
            })}

            {activeTab === 'character' && poolCharacters.map((item) => {
              const isSelected = selectedSlots.character?.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect('character', item)}
                  className={`p-2 rounded-2xl text-center border-2 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-200'
                      : 'bg-white border-slate-200 hover:border-purple-300'
                  }`}
                >
                  <Round1CardArt type="character" questionId={item.id} label={item.text} />
                  <div className="font-heading font-extrabold text-[11px] sm:text-xs text-slate-900 leading-tight line-clamp-2">
                    {item.text}
                  </div>
                </button>
              );
            })}

            {activeTab === 'time' && poolTimes.map((item) => {
              const isSelected = selectedSlots.time?.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect('time', item)}
                  className={`p-2 rounded-2xl text-center border-2 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-200'
                      : 'bg-white border-slate-200 hover:border-sky-300'
                  }`}
                >
                  <Round1CardArt type="time" questionId={item.id} label={item.text} />
                  <div className="font-mono font-extrabold text-[11px] sm:text-xs text-sky-900 leading-tight">
                    {item.text}
                  </div>
                </button>
              );
            })}

            {activeTab === 'location' && poolLocations.map((item) => {
              const isSelected = selectedSlots.location?.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect('location', item)}
                  className={`p-2 rounded-2xl text-center border-2 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-pink-50 border-pink-500 ring-2 ring-pink-200'
                      : 'bg-white border-slate-200 hover:border-pink-300'
                  }`}
                >
                  <Round1CardArt type="location" questionId={item.id} label={item.text} />
                  <div className="font-heading font-extrabold text-[11px] sm:text-xs text-slate-900 leading-tight line-clamp-2">
                    {item.text}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Solved Sets Strip (Mini preview of completed sets) */}
      {solvedSets.length > 0 && (
        <div className="w-full max-w-4xl mx-auto">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {solvedSets.map((s) => {
              const t = CARD_THEMES[s.themeColor] || CARD_THEMES.emerald;
              return (
                <div
                  key={s.id}
                  className={`shrink-0 px-2.5 py-1 rounded-xl border-2 text-[11px] font-heading font-bold text-slate-800 flex items-center gap-1.5 ${t.frame}`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{s.event}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bright Completion Modal with Round 2 Law Theory Review */}
      {isCompleted && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-lg bg-white border-4 border-amber-400 rounded-3xl p-4 sm:p-6 text-center shadow-2xl max-h-[92dvh] flex flex-col">
            <div className="overflow-y-auto pr-1 flex-1">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-tr from-amber-400 to-orange-500 mx-auto flex items-center justify-center shadow-md mb-2">
                <Award className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>

              <span className="text-[10px] sm:text-[11px] font-heading font-black text-amber-700 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-full border border-amber-300">
                Hoàn Thành Vòng 1
              </span>

              <h2 className="font-heading text-lg sm:text-xl font-black text-slate-900 mt-2 mb-0.5">
                {solvedSets.length >= selectedQuestions.length && timeLeft > 0 ? 'XUẤT SẮC! GHÉP SỬ CHUẨN' : 'HẾT GIỜ 180s'}
              </h2>
              <p className="text-xs text-slate-600 mb-3 font-medium">
                Thí sinh <span className="text-orange-600 font-bold">{teamInfo?.studentName || teamInfo?.teamName}</span> đã ghép được {solvedSets.length}/{selectedQuestions.length} bộ thẻ!
              </p>

              <div className="grid grid-cols-2 gap-2 mb-3 bg-amber-50 p-2.5 rounded-2xl border-2 border-amber-200">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-heading font-bold">Điểm số</div>
                  <div className="text-lg font-heading font-black text-amber-600">{score} đ</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-heading font-bold">Thời gian còn lại</div>
                  <div className="text-lg font-heading font-black text-sky-700 font-mono">{timeLeft}s</div>
                </div>
              </div>

              {/* Law Theory Review Section before Round 2 */}
              {solvedSets.length >= selectedQuestions.length && timeLeft > 0 && (
                <div className="text-left mb-3 bg-sky-50/80 border-2 border-sky-200 rounded-2xl p-3">
                  <button
                    type="button"
                    onClick={() => { sound.playClick(); setShowTheory(!showTheory); }}
                    className="w-full flex items-center justify-between text-xs font-heading font-black text-sky-900 uppercase tracking-wide cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
                      Ôn Nhanh Lý Thuyết Vòng 2 ({round2TheoryCards.length} Điều Luật)
                    </span>
                    {showTheory ? <ChevronUp className="w-4 h-4 text-sky-700" /> : <ChevronDown className="w-4 h-4 text-sky-700" />}
                  </button>

                  {showTheory && (
                    <div className="mt-2.5 space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                      {round2TheoryCards.map((law, idx) => (
                        <div
                          key={law.id || idx}
                          className="bg-white border border-sky-200 rounded-xl p-2 text-xs shadow-2xs"
                        >
                          <div className="font-heading font-extrabold text-amber-700">
                            {idx + 1}. {law.lawArticle}
                          </div>
                          <div className="text-slate-800 font-medium leading-snug mt-0.5">
                            {law.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={handleProceedToRound2}
              className="w-full btn-3d-cyan py-3 sm:py-3.5 rounded-2xl text-slate-950 text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg cursor-pointer shrink-0 mt-1"
            >
              {solvedSets.length >= selectedQuestions.length && timeLeft > 0 ? 'TIẾN VÀO VÒNG 2: LẬT THẺ PHÁP LUẬT' : 'HẾT 180s • XEM KẾT QUẢ'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
