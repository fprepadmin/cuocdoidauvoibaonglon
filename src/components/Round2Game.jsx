import React, { useState, useEffect } from 'react';
import {
  Sparkles, Timer, Award, Scale, CheckCircle, ArrowRight,
  BookOpen, X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/audio';
import { stationStore } from '../services/store';

export default function Round2Game({ teamInfo, round1Result, onGameFinished }) {
  const settings = stationStore.getSettings();
  const allCards = stationStore.getRound2Cards();

  const [cards, setCards] = useState([]);
  const [flippedIndices, setFlippedIndices] = useState([]);
  const [matchedPairIds, setMatchedPairIds] = useState(new Set());
  const [score, setScore] = useState(0);
  const [flipsCount, setFlipsCount] = useState(0);

  // Shared 180s countdown (continues from remainingTime of Round 1)
  const initialRemaining = round1Result?.remainingTime ?? (settings.totalTimeLimit || 180);
  const [timeLeft, setTimeLeft] = useState(initialRemaining);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  // Active matched modal popup
  const [activeMatchedInfo, setActiveMatchedInfo] = useState(null);

  useEffect(() => {
    const pairCount = Math.min(settings.round2PairCount || 4, allCards.length || 4);
    const shuffledPairs = [...allCards].sort(() => 0.5 - Math.random()).slice(0, pairCount);

    const deck = [];
    shuffledPairs.forEach(pair => {
      deck.push({
        uid: `${pair.id}_article`,
        pairId: pair.id,
        type: 'ARTICLE',
        title: pair.lawType || 'ĐIỀU LUẬT',
        content: pair.lawArticle,
        explanation: pair.explanation
      });
      deck.push({
        uid: `${pair.id}_content`,
        pairId: pair.id,
        type: 'CONTENT',
        title: 'NỘI DUNG QUY ĐỊNH',
        content: pair.content,
        explanation: pair.explanation
      });
    });

    setCards(deck.sort(() => 0.5 - Math.random()));
    setFlippedIndices([]);
    setMatchedPairIds(new Set());
    setScore(0);
    setFlipsCount(0);
    setTimeLeft(initialRemaining);
    setElapsedTime(0);
    setIsCompleted(false);
  }, []);

  // Shared 180s countdown timer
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

  const handleCardClick = (index) => {
    if (
      flippedIndices.includes(index) ||
      matchedPairIds.has(cards[index]?.pairId) ||
      flippedIndices.length >= 2 ||
      isCompleted
    ) {
      return;
    }

    sound.playFlip();
    const newFlipped = [...flippedIndices, index];
    setFlippedIndices(newFlipped);

    if (newFlipped.length === 2) {
      setFlipsCount(prev => prev + 1);
      const [idx1, idx2] = newFlipped;
      const card1 = cards[idx1];
      const card2 = cards[idx2];

      if (card1.pairId === card2.pairId && card1.type !== card2.type) {
        setTimeout(() => {
          sound.playMatch();
          const nextMatched = new Set(matchedPairIds);
          nextMatched.add(card1.pairId);
          setMatchedPairIds(nextMatched);
          setFlippedIndices([]);
          setScore(prev => prev + (settings.round2ScorePerPair || 25));

          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 }
          });

          setActiveMatchedInfo({
            article: card1.type === 'ARTICLE' ? card1.content : card2.content,
            content: card1.type === 'CONTENT' ? card1.content : card2.content,
            explanation: card1.explanation
          });

          if (nextMatched.size >= cards.length / 2) {
            setTimeout(() => {
              setIsCompleted(true);
              sound.playVictory();
            }, 800);
          }
        }, 400);
      } else {
        setTimeout(() => {
          sound.playError();
        }, 500);
        setTimeout(() => {
          setFlippedIndices([]);
        }, 1100);
      }
    }
  };

  const totalPairs = cards.length / 2;
  const isAllPairsMatched = totalPairs > 0 && matchedPairIds.size >= totalPairs;
  const isRound2Passed = isAllPairsMatched && timeLeft > 0;

  const handleFinishStation = () => {
    sound.playClick();
    onGameFinished({
      round2Score: score,
      round2BaseScore: score,
      round2SpeedBonus: 0,
      round2Time: elapsedTime,
      round2Passed: isRound2Passed,
      matchedPairsCount: matchedPairIds.size,
      totalPairs
    });
  };

  return (
    <div className="min-h-[calc(100dvh-56px)] p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5 bg-station-light flex flex-col justify-between">
      <div className="w-full max-w-4xl mx-auto">
        {/* Bright Top HUD */}
        <div className="flex items-center justify-between bg-white/95 border-2 border-sky-200 rounded-2xl p-2 sm:p-3 mb-2.5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-sky-600 uppercase font-heading font-black tracking-wider block leading-tight">
                Vòng 2 • Lật Thẻ Pháp Luật
              </span>
              <div className="text-xs sm:text-sm font-heading font-black text-slate-900">
                Cặp đã tìm: {matchedPairIds.size} / {totalPairs}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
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

        {/* Mission Bar */}
        <div className="text-center mb-2.5">
          <span className="inline-block bg-white/90 border border-slate-200 px-3 py-1 rounded-full text-[11px] text-slate-600 font-semibold shadow-xs">
            Lật 2 thẻ tìm cặp <strong className="text-amber-700">Điều Luật</strong> &amp; <strong className="text-sky-700">Nội Dung</strong>
          </span>
        </div>

        {/* 3D Flip Card Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-3">
          {cards.map((card, idx) => {
            const isFlipped = flippedIndices.includes(idx) || matchedPairIds.has(card.pairId);
            const isMatched = matchedPairIds.has(card.pairId);

            return (
              <div
                key={card.uid}
                onClick={() => handleCardClick(idx)}
                className="perspective-1000 h-[128px] sm:h-36 cursor-pointer select-none"
              >
                <div
                  className={`w-full h-full relative transform-style-3d transition-transform duration-500 rounded-2xl ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Card Back (Faced Down) - Crisp Indigo/Sky */}
                  <div className="absolute inset-0 w-full h-full backface-hidden bg-gradient-to-br from-indigo-600 via-blue-600 to-sky-600 border-2 border-indigo-400 rounded-2xl flex flex-col items-center justify-center p-3 shadow-md hover:border-amber-300 hover:scale-[1.02] transition-all">
                    <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center mb-1.5 shadow-inner">
                      <Scale className="w-6 h-6 text-amber-300" />
                    </div>
                    <span className="text-[10px] font-heading font-black text-white uppercase tracking-widest text-center">
                      PHÁP LUẬT
                    </span>
                    <span className="text-[9px] text-sky-100 font-mono font-bold">
                      OPEN DAY 2026
                    </span>
                  </div>

                  {/* Card Front (Faced Up) - Bright Pastel */}
                  <div
                    className={`absolute inset-0 w-full h-full backface-hidden rotate-y-180 rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between shadow-md border-2 ${
                      isMatched
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                        : card.type === 'ARTICLE'
                        ? 'bg-amber-50 border-amber-400 text-slate-900'
                        : 'bg-sky-50 border-sky-400 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[9px] font-heading font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                          isMatched
                            ? 'bg-emerald-600 text-white'
                            : card.type === 'ARTICLE'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-sky-500 text-white'
                        }`}
                      >
                        {card.title}
                      </span>
                      {isMatched && <CheckCircle className="w-4 h-4 text-emerald-600" />}
                    </div>

                    <div className="text-center my-auto px-0.5">
                      <p className="text-[11px] sm:text-[13px] font-heading font-bold leading-snug line-clamp-5 text-slate-900">
                        {card.content}
                      </p>
                    </div>

                    <div className="text-[9px] text-slate-500 text-right font-semibold">
                      {card.type === 'ARTICLE' ? 'Điều luật' : 'Quy định'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Stats Bar */}
      <div className="w-full max-w-4xl mx-auto bg-white/95 border-2 border-slate-200 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs text-slate-600 font-semibold shadow-xs">
        <div>
          Số lần lật thẻ: <span className="text-orange-600 font-extrabold font-mono">{flipsCount}</span>
        </div>
        <div>
          Tiến độ: <span className="text-sky-700 font-extrabold font-mono">{matchedPairIds.size} / {totalPairs} cặp</span>
        </div>
      </div>

      {/* Bright Explanatory Popup Modal */}
      {activeMatchedInfo && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border-4 border-emerald-400 rounded-3xl p-5 shadow-2xl relative">
            <button
              onClick={() => setActiveMatchedInfo(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-emerald-700 font-heading font-black text-sm uppercase mb-3">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              GHÉP ĐÚNG CẶP PHÁP LUẬT!
            </div>

            <div className="bg-amber-50 p-3 rounded-2xl border-2 border-amber-200 mb-3">
              <h4 className="font-heading font-extrabold text-xs text-amber-800 uppercase mb-1">
                {activeMatchedInfo.article}
              </h4>
              <p className="text-xs text-slate-800 font-semibold leading-relaxed">
                "{activeMatchedInfo.content}"
              </p>
            </div>

            <div className="bg-emerald-50 p-3 rounded-2xl border-2 border-emerald-200 mb-4">
              <div className="text-[11px] font-heading font-bold text-emerald-800 mb-1 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Ý nghĩa thực tiễn:
              </div>
              <p className="text-xs text-emerald-900 leading-relaxed font-medium">
                {activeMatchedInfo.explanation}
              </p>
            </div>

            <button
              onClick={() => { sound.playClick(); setActiveMatchedInfo(null); }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-heading font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
            >
              TIẾP TỤC LẬT THẺ
            </button>
          </div>
        </div>
      )}

      {/* Bright Completion Modal */}
      {isCompleted && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border-4 border-sky-400 rounded-3xl p-5 sm:p-6 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center shadow-lg mb-3 bg-gradient-to-tr from-sky-500 to-indigo-600">
              <Award className="w-8 h-8 text-white" />
            </div>

            <span className="text-[11px] font-heading font-black uppercase tracking-widest px-3 py-1 rounded-full border text-sky-700 bg-sky-100 border-sky-300">
              Hoàn Thành Vòng 2
            </span>

            <h2 className="font-heading text-xl sm:text-2xl font-black text-slate-900 mt-2 mb-1">
              {isRound2Passed ? 'GIẢI MÃ PHÁP LUẬT THÀNH CÔNG!' : 'HẾT THỜI GIAN TỐI ĐA 180s!'}
            </h2>
            <p className="text-xs text-slate-600 mb-4 font-medium">
              {isRound2Passed ? (
                <>Chúc mừng <span className="text-sky-700 font-bold">{teamInfo?.studentName || teamInfo?.teamName}</span> đã hoàn thành cả 2 vòng trong 180s!</>
              ) : (
                <>Bạn đã tìm được <span className="text-amber-700 font-bold">{matchedPairIds.size}/{totalPairs}</span> cặp thẻ luật trước khi hết 180s.</>
              )}
            </p>

            <div className="grid grid-cols-2 gap-2.5 mb-5 bg-sky-50 p-3 rounded-2xl border-2 border-sky-200">
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-heading font-bold">Điểm Vòng 2</div>
                <div className="text-xl font-heading font-black text-amber-600">{score} đ</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-heading font-bold">Thời gian lật</div>
                <div className="text-xl font-heading font-black text-sky-700 font-mono">{elapsedTime}s</div>
              </div>
            </div>

            <button
              onClick={handleFinishStation}
              className="w-full btn-3d-yellow py-3.5 rounded-2xl text-slate-950 text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              XEM CHỨNG NHẬN PASS TRẠM
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
