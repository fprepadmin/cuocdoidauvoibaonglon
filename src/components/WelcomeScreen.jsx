import React, { useState } from 'react';
import { Play, Sparkles, User, School, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { sound } from '../utils/audio';
import { stationStore } from '../services/store';

export default function WelcomeScreen({ onStartGame, onOpenStaffView }) {
  const settings = stationStore.getSettings();
  const [studentName, setStudentName] = useState('');
  const [school, setSchool] = useState('');
  const [error, setError] = useState('');

  const handleStart = (e) => {
    e.preventDefault();
    if (!studentName.trim()) {
      sound.playError();
      setError('Nhập Họ và Tên của bạn nhé!');
      return;
    }
    if (!school.trim()) {
      sound.playError();
      setError('Nhập Trường học của bạn nhé!');
      return;
    }

    sound.playClick();
    onStartGame({
      studentName: studentName.trim(),
      teamName: studentName.trim(),
      school: school.trim()
    });
  };

  return (
    <div className="min-h-[calc(100dvh-56px)] flex flex-col justify-between items-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5 relative overflow-hidden bg-station-light select-none">
      {/* Main Content Container - Fits cleanly on 1 phone screen */}
      <div className="w-full max-w-sm mx-auto flex-1 flex flex-col justify-center items-center my-auto z-10">
        {/* Compact 3D Logo */}
        <div className="relative mb-2 text-center w-full flex justify-center animate-float">
          <img
            src="/assets/logo_main.png"
            alt="Cuộc Đối Đầu Với Ba Ông Lớn"
            className="w-full max-w-[215px] sm:max-w-[265px] h-auto object-contain drop-shadow-[0_10px_20px_rgba(245,158,11,0.28)]"
          />
        </div>

        {/* Slogan Pill */}
        <div className="mb-3 text-center px-1">
          <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-100 via-orange-100 to-amber-100 border-2 border-amber-300 px-3 py-1 rounded-full shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-orange-600 animate-spin shrink-0" style={{ animationDuration: '8s' }} />
            <span className="font-heading font-black text-[11px] sm:text-xs tracking-wide uppercase text-orange-800">
              GHÉP SỬ CHUẨN – HIỂU LUẬT HAY – PASS TRẠM NGAY!
            </span>
          </div>
        </div>

        {/* 2 Rounds Compact Pastel Pills */}
        <div className="grid grid-cols-2 gap-2 w-full mb-3">
          <div className="bg-orange-50 border-2 border-orange-200 rounded-2xl px-2.5 py-2 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-lg bg-orange-500 text-white font-heading font-black text-[10px] flex items-center justify-center shadow-xs">
                1
              </span>
              <span className="font-heading font-extrabold text-xs text-slate-800">
                Ghép Sử
              </span>
            </div>
            <span className="text-[10px] text-orange-700 font-mono font-extrabold bg-white px-1.5 py-0.5 rounded-lg border border-orange-200">
              {settings.round1QuestionCount || 4} bộ
            </span>
          </div>

          <div className="bg-sky-50 border-2 border-sky-200 rounded-2xl px-2.5 py-2 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-lg bg-sky-500 text-white font-heading font-black text-[10px] flex items-center justify-center shadow-xs">
                2
              </span>
              <span className="font-heading font-extrabold text-xs text-slate-800">
                Lật Thẻ Luật
              </span>
            </div>
            <span className="text-[10px] text-sky-700 font-mono font-extrabold bg-white px-1.5 py-0.5 rounded-lg border border-sky-200">
              {settings.round2PairCount || 4} cặp
            </span>
          </div>
        </div>

        {/* Clean White Card Form */}
        <form
          onSubmit={handleStart}
          className="w-full glass-panel-glow rounded-3xl p-4 sm:p-5 relative"
        >
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-heading font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl py-1 px-2.5 mb-3">
            <Zap className="w-3.5 h-3.5 text-emerald-600" />
            <span>Tối đa {settings.totalTimeLimit || 180}s cho 2 vòng • Đua tốc độ</span>
          </div>

          {error && (
            <div className="mb-2.5 p-2 bg-rose-50 border-2 border-rose-300 rounded-xl text-rose-700 text-xs text-center font-bold animate-shake">
              {error}
            </div>
          )}

          {/* Input 1: Họ tên */}
          <div className="mb-2.5">
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-orange-500" />
              <input
                type="text"
                value={studentName}
                onChange={(e) => { setStudentName(e.target.value); setError(''); }}
                placeholder="Họ và tên của bạn..."
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-base sm:text-sm focus:outline-none focus:bg-white focus:border-orange-400 font-semibold transition-all"
                autoComplete="off"
              />
            </div>
          </div>

          {/* Input 2: Trường */}
          <div className="mb-3.5">
            <div className="relative">
              <School className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-500" />
              <input
                type="text"
                value={school}
                onChange={(e) => { setSchool(e.target.value); setError(''); }}
                placeholder="Trường THCS / THPT của bạn..."
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-slate-900 placeholder-slate-400 text-base sm:text-sm focus:outline-none focus:bg-white focus:border-sky-400 font-semibold transition-all"
                autoComplete="off"
              />
            </div>
          </div>

          {/* Fast Play Button */}
          <button
            type="submit"
            className="w-full btn-3d-yellow py-3 px-4 rounded-2xl flex items-center justify-center gap-2 text-slate-950 text-sm font-heading font-black tracking-wider uppercase shadow-md active:scale-95 transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            VÀO THI PASS TRẠM NGAY
            <ArrowRight className="w-4 h-4 ml-0.5" />
          </button>
        </form>
      </div>

      {/* Super Compact Footer */}
      <div className="w-full text-center pt-2 pb-1 text-slate-500 text-[10px]">
        <div className="flex items-center justify-center gap-1 font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>THPT FPT Cần Thơ • Open Day 2026</span>
        </div>
        {onOpenStaffView && (
          <div className="mt-1 flex items-center justify-center gap-3 text-[10px] text-slate-400">
            <button
              type="button"
              onClick={() => { sound.playClick(); onOpenStaffView('live'); }}
              className="hover:text-amber-700 transition-colors cursor-pointer font-semibold"
            >
              Trình Chiếu BXH
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => { sound.playClick(); onOpenStaffView('admin'); }}
              className="hover:text-sky-700 transition-colors cursor-pointer font-semibold"
            >
              Quản Trị Giáo Viên
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
