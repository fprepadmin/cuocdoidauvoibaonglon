import React, { useState } from 'react';
import { Volume2, VolumeX, Shield, Trophy, Gamepad2, Maximize, Minimize } from 'lucide-react';
import { sound } from '../utils/audio';

export default function Header({ currentView, setView }) {
  const [isMuted, setIsMuted] = useState(!sound.enabled);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isStaffView = currentView === 'live' || currentView === 'admin';

  const toggleSound = () => {
    const enabled = sound.toggle();
    setIsMuted(!enabled);
    if (enabled) sound.playClick();
  };

  const toggleFullscreen = () => {
    sound.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b-2 border-amber-200/80 px-3 py-2 sm:px-6 shadow-xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Left: Station Identity */}
        <div
          onClick={() => { sound.playClick(); setView('welcome'); }}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 p-0.5 shadow-sm group-hover:scale-105 transition-transform flex items-center justify-center shrink-0">
            <img
              src="/assets/badge_openday.jpg"
              alt="Open Day 2026"
              className="w-full h-full object-contain rounded-[10px] bg-white"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-heading font-black text-xs sm:text-base tracking-tight bg-gradient-to-r from-orange-600 via-amber-600 to-rose-600 bg-clip-text text-transparent">
                CUỘC ĐỐI ĐẦU VỚI BA ÔNG LỚN
              </span>
              <span className="text-[9px] sm:text-[10px] bg-amber-100 border border-amber-300 text-amber-800 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider hidden xs:inline-block">
                Tổ Xã Hội
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 font-semibold">
              Open Day 2026 • 1000 Days To Grow
            </p>
          </div>
        </div>

        {/* Right: Controls & Navigation */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {isStaffView && (
            <div className="flex items-center gap-1 sm:gap-1.5 mr-1">
              <button
                onClick={() => { sound.playClick(); setView('welcome'); }}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-heading font-bold text-slate-600 hover:bg-amber-50 hover:text-orange-700 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-orange-500" />
                <span className="hidden xs:inline">Chơi Game</span>
              </button>

              <button
                onClick={() => { sound.playClick(); setView('live'); }}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-heading font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  currentView === 'live'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-sm border border-amber-500'
                    : 'text-slate-600 hover:bg-amber-50 hover:text-amber-700'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Trình Chiếu BXH</span>
                <span className="sm:hidden">BXH</span>
              </button>

              <button
                onClick={() => { sound.playClick(); setView('admin'); }}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-heading font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  currentView === 'admin'
                    ? 'bg-sky-500 text-white font-black shadow-sm border border-sky-600'
                    : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Quản Trị</span>
              </button>

              <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />
            </div>
          )}

          <button
            onClick={toggleSound}
            className={`p-2 rounded-xl transition-all cursor-pointer border ${
              isMuted
                ? 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-700'
                : 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100'
            }`}
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 transition-all hidden xs:flex items-center justify-center cursor-pointer"
            title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
