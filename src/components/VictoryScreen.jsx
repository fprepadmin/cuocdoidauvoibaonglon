import React, { useState, useEffect, useRef } from 'react';
import {
  Trophy, CheckCircle2, RotateCcw, Clock, AlertTriangle, X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/audio';
import { stationStore } from '../services/store';

export default function VictoryScreen({ teamInfo, finalResult, onPlayAgain }) {
  const isPassed = Boolean(finalResult?.isPassed);
  const certRef = useRef(null);
  const [showTopModal, setShowTopModal] = useState(false);
  const [topList, setTopList] = useState([]);

  useEffect(() => {
    if (isPassed) {
      sound.playVictory();
      const duration = 3 * 1000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 } });
        confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 } });
        if (Date.now() < end) requestAnimationFrame(frame);
      };
      frame();
    } else {
      sound.playError();
    }

    setTopList(stationStore.getLeaderboard().slice(0, 5));
  }, [isPassed]);

  return (
    <div className="min-h-[calc(100dvh-56px)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6 flex flex-col items-center justify-center bg-station-light">
      <div className="w-full max-w-lg mx-auto flex flex-col items-center">
        {/* Banner */}
        {isPassed ? (
          <div className="relative mb-3 text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-orange-400 mx-auto flex items-center justify-center shadow-lg border-4 border-white">
              <Trophy className="w-10 h-10 text-slate-950" />
            </div>
            <span className="inline-block mt-3 px-4 py-1.5 rounded-full bg-emerald-100 border-2 border-emerald-400 text-emerald-800 font-heading font-black text-xs uppercase tracking-wider shadow-xs">
              🎉 CHÚC MỪNG BẠN ĐÃ PASS TRẠM!
            </span>
            <h1 className="font-heading text-xl sm:text-2xl font-black text-slate-900 mt-1.5">
              CUỘC ĐỐI ĐẦU VỚI BA ÔNG LỚN
            </h1>
            <p className="text-xs text-orange-600 font-heading font-extrabold tracking-wide mt-0.5">
              “GHÉP SỬ CHUẨN – HIỂU LUẬT HAY – PASS TRẠM NGAY!”
            </p>
          </div>
        ) : (
          <div className="relative mb-3 text-center">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-rose-500 to-amber-500 mx-auto flex items-center justify-center shadow-lg mb-2 border-4 border-white">
              <Clock className="w-9 h-9 text-white" />
            </div>
            <h1 className="font-heading text-lg sm:text-xl font-black text-slate-900 mt-1">
              KẾT QUẢ THỬ THÁCH
            </h1>
          </div>
        )}

        {/* Prestigious Bright E-Certificate */}
        <div
          ref={certRef}
          className={`w-full bg-white border-[3px] rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden mb-4 ${
            isPassed ? 'border-amber-400' : 'border-slate-300'
          }`}
        >
          <div className="absolute -right-8 -bottom-8 w-44 h-44 opacity-5 pointer-events-none">
            <img src="/assets/badge_openday.jpg" alt="" className="w-full h-full object-contain" />
          </div>

          <div className="flex items-center justify-between border-b-2 border-amber-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-100 p-0.5 flex items-center justify-center border border-amber-300">
                <img src="/assets/badge_openday.jpg" alt="" className="w-full h-full object-contain rounded-lg" />
              </div>
              <div>
                <span className="text-[10px] text-orange-600 uppercase font-heading font-black tracking-wider block">
                  THPT FPT CẦN THƠ • OPEN DAY 2026
                </span>
                <h3 className="text-xs sm:text-sm font-heading font-black text-slate-900">
                  {isPassed ? 'GIẤY CHỨNG NHẬN PASS TRẠM' : 'PHIẾU KẾT QUẢ'}
                </h3>
              </div>
            </div>
            <span className={`text-[10px] font-heading font-black uppercase px-2.5 py-1 rounded-full border ${
              isPassed ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-rose-100 text-rose-700 border-rose-300'
            }`}>
              {isPassed ? 'ĐÃ PASS TRẠM' : 'CHƯA ĐẠT'}
            </span>
          </div>

          {/* Student Details */}
          <div className="text-center mb-4">
            <span className="text-[11px] text-slate-400 uppercase font-heading font-extrabold tracking-wider">
              {isPassed ? 'Tuyên dương Thí sinh' : 'Thí sinh tham gia'}
            </span>
            <h2 className="font-heading text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              {finalResult?.studentName || teamInfo?.studentName || 'Học sinh FPT'}
            </h2>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {finalResult?.school || teamInfo?.school}
            </p>
          </div>

          {/* Detailed Speed & Score Breakdown */}
          <div className="grid grid-cols-3 gap-2 bg-amber-50/70 p-3.5 rounded-2xl border-2 border-amber-200 mb-4 text-center">
            <div className="border-r border-amber-200 pr-1">
              <span className="text-[10px] text-orange-700 font-heading font-black uppercase block">Vòng 1 (Sử)</span>
              <span className="text-base font-heading font-black text-slate-900 font-mono">{finalResult?.round1Time || 0}s</span>
              <span className="text-[10px] text-slate-500 block font-bold">{finalResult?.round1Score || 0} đ</span>
            </div>
            <div className="border-r border-amber-200 px-1">
              <span className="text-[10px] text-sky-700 font-heading font-black uppercase block">Vòng 2 (Luật)</span>
              <span className="text-base font-heading font-black text-slate-900 font-mono">{finalResult?.round2Time || 0}s</span>
              <span className="text-[10px] text-slate-500 block font-bold">{finalResult?.round2Score || 0} đ</span>
            </div>
            <div className="pl-1">
              <span className="text-[10px] text-emerald-700 font-heading font-black uppercase block">TỔNG THỜI GIAN</span>
              <span className="text-lg font-heading font-black text-emerald-700 font-mono">{finalResult?.totalTime || 0}s</span>
              <span className="text-[10px] text-slate-500 block font-bold">{finalResult?.totalScore || 0} đ</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <div>
              {isPassed ? (
                <span className="flex items-center gap-1 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  XÁC NHẬN HOÀN THÀNH TRẠM
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-700 font-bold">
                  <AlertTriangle className="w-4 h-4" />
                  ĐÃ LƯU KẾT QUẢ THI
                </span>
              )}
            </div>
            <div className="font-mono text-[10px] text-slate-500">
              {new Date(finalResult?.completedAt || Date.now()).toLocaleTimeString('vi-VN')}
            </div>
          </div>
        </div>

        {/* Instruction for Student */}
        {isPassed && (
          <div className="w-full mb-4 p-3 rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-900 text-xs font-bold text-center leading-relaxed">
            👉 Đưa màn hình chứng nhận này cho <strong>Thầy/Cô tại trạm</strong> để nhận con dấu <strong>PASS TRẠM</strong> vào Sổ tay Open Day 2026 nhé!
          </div>
        )}

        {/* Action Buttons */}
        <div className="w-full space-y-2.5">
          <button
            onClick={() => { sound.playClick(); onPlayAgain(); }}
            className="w-full py-3.5 px-5 rounded-2xl flex items-center justify-center gap-2 text-sm uppercase tracking-wider shadow-md cursor-pointer btn-3d-yellow text-slate-950 font-heading font-black"
          >
            <RotateCcw className="w-4 h-4" />
            {isPassed ? 'BẮT ĐẦU LƯỢT CHƠI MỚI' : 'THỬ SỨC LẠI NGAY'}
          </button>

          {isPassed && (
            <button
              onClick={() => { sound.playClick(); setShowTopModal(true); }}
              className="w-full py-2.5 text-xs text-slate-600 hover:text-orange-700 font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              Xem Top 5 Hoàn Thành Nhanh Nhất
            </button>
          )}
        </div>
      </div>

      {/* Top 5 Fastest Modal */}
      {showTopModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white border-4 border-amber-400 rounded-3xl p-5 shadow-2xl relative">
            <button
              onClick={() => setShowTopModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-amber-700 font-heading font-black text-sm uppercase mb-3">
              <Trophy className="w-4 h-4 text-amber-500" />
              TOP 5 NHANH NHẤT
            </div>

            <div className="space-y-2 mb-4">
              {topList.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-4">Chưa có thí sinh nào Pass Trạm.</div>
              ) : (
                topList.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-heading font-black text-[11px] flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-heading font-bold text-slate-900 text-xs">{item.studentName}</div>
                        <div className="text-[10px] text-slate-500">{item.school}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-heading font-black text-emerald-700 font-mono">{item.totalTime}s</div>
                      <div className="text-[10px] text-slate-500">{item.totalScore}đ</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setShowTopModal(false)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-heading font-bold rounded-xl text-xs uppercase cursor-pointer"
            >
              ĐÓNG
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
