import React, { useState, useEffect } from 'react';
import { Users, Clock, Sparkles, CheckCircle2, Trophy, Flame, ShieldAlert, Play } from 'lucide-react';
import { sound } from '../utils/audio';
import { stationStore } from '../services/store';

export default function WaitingLobby({ teamInfo, onStartMatch }) {
  const [session, setSession] = useState(() => stationStore.getSessionByCode(teamInfo?.roomCode));
  const [participants, setParticipants] = useState(() => stationStore.getCheckInsByRoom(teamInfo?.roomCode));
  const [countdown, setCountdown] = useState(null); // 3, 2, 1, 0

  // Real-time listener for when Admin clicks "BẮT ĐẦU CA THI"
  useEffect(() => {
    const unsub = stationStore.subscribe((payload) => {
      if (payload.type === 'SESSION_STATUS_CHANGED') {
        const { roomCode, status } = payload.data;
        if (roomCode.toUpperCase() === (teamInfo?.roomCode || '').toUpperCase()) {
          if (status === 'playing') {
            startCountdown();
          }
        }
      }
      if (payload.type === 'CHECKINS' || payload.type === 'SESSIONS') {
        setParticipants(stationStore.getCheckInsByRoom(teamInfo?.roomCode));
        setSession(stationStore.getSessionByCode(teamInfo?.roomCode));
      }
    });

    // Also poll every 1.5s just in case
    const interval = setInterval(() => {
      const currentSess = stationStore.getSessionByCode(teamInfo?.roomCode);
      setSession(currentSess);
      setParticipants(stationStore.getCheckInsByRoom(teamInfo?.roomCode));

      if (currentSess?.status === 'playing' && countdown === null) {
        startCountdown();
      }
    }, 1500);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [teamInfo?.roomCode, countdown]);

  const startCountdown = () => {
    sound.playMatch();
    let count = 3;
    setCountdown(3);

    const timer = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
        sound.playTick();
      } else if (count === 0) {
        setCountdown('CHIẾN!');
        sound.playVictory();
      } else {
        clearInterval(timer);
        onStartMatch();
      }
    }, 1000);
  };

  return (
    <div className="min-h-[calc(100vh-60px)] p-3 sm:p-6 flex flex-col items-center justify-center bg-gradient-to-b from-[#0f0729] via-[#170a40] to-[#090317] relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Countdown Overlay when Admin starts match */}
      {countdown !== null && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center text-center p-4 animate-scale-up">
          <div className="text-xl sm:text-2xl font-black text-yellow-300 uppercase tracking-widest mb-4 animate-bounce">
            🔥 CA THI CHÍNH THỨC BẮT ĐẦU!
          </div>
          <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-tr from-yellow-400 via-amber-500 to-pink-500 flex items-center justify-center text-slate-950 font-black text-5xl sm:text-7xl shadow-2xl shadow-yellow-500/50 animate-pulse">
            {countdown}
          </div>
          <p className="text-sm text-purple-200 mt-6 font-bold">
            Tất cả thí sinh đang cùng xuất phát vào Vòng 1...
          </p>
        </div>
      )}

      <div className="w-full max-w-lg mx-auto flex flex-col items-center relative z-10">
        {/* Room Waiting Card */}
        <div className="w-full bg-[#160b3d]/90 border-2 border-yellow-400/80 rounded-3xl p-5 sm:p-6 shadow-2xl relative overflow-hidden mb-5">
          <div className="flex items-center justify-between border-b border-purple-500/30 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-400/40 flex items-center justify-center font-bold">
                <CheckCircle2 className="w-5 h-5" />
              </span>
              <div>
                <span className="text-[10px] text-cyan-300 font-extrabold uppercase tracking-wider block">
                  ĐÃ VÀO PHÒNG CHỜ
                </span>
                <h3 className="text-xs sm:text-sm font-black text-white">
                  PHÒNG THI: {teamInfo?.roomCode || 'FPT2026'}
                </h3>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-400 block">THỂ THỨC</span>
              <span className="text-xs font-black uppercase text-yellow-300 bg-yellow-400/20 px-2 py-0.5 rounded border border-yellow-400/30">
                ĐẤU ĐƠN
              </span>
            </div>
          </div>

          {/* Student Profile Info */}
          <div className="text-center py-2">
            <span className="text-[10px] text-purple-300 uppercase font-bold tracking-widest block">Thí sinh tham gia</span>
            <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
              {teamInfo?.teamName}
            </h2>
            <p className="text-xs text-yellow-300 font-bold mt-1">
              {teamInfo?.school}
            </p>
          </div>

          {/* Waiting Status Box */}
          <div className="mt-4 bg-[#0d0626] border border-purple-500/40 rounded-2xl p-4 text-center">
            <div className="flex items-center justify-center gap-2 text-cyan-300 font-extrabold text-xs sm:text-sm mb-1 animate-pulse">
              <Clock className="w-4 h-4 text-cyan-400 animate-spin" style={{ animationDuration: '4s' }} />
              ĐANG ĐỢI QUẢN TRÒ BẮT ĐẦU CA THI...
            </div>
            <p className="text-[11px] text-purple-200 leading-relaxed">
              Tất cả các bạn trong phòng sẽ <strong>bắt đầu thi cùng một lúc</strong> khi giáo viên bấm nút trên máy chiếu. Hãy chuẩn bị sẵn sàng nhé!
            </p>
          </div>
        </div>

        {/* Live Participants Roster Box */}
        <div className="w-full bg-[#130833]/90 border border-purple-500/40 rounded-3xl p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-purple-500/20">
            <h4 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              Đấu Thủ Cùng Phòng ({participants.length} bạn)
            </h4>
            <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-500/30">
              Live Realtime
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
            {participants.map((p, idx) => {
              const isMe = p.teamName === teamInfo?.teamName;
              return (
                <div
                  key={p.id || idx}
                  className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                    isMe
                      ? 'bg-yellow-400/20 border-yellow-400 text-yellow-200'
                      : 'bg-[#0b0420] border-purple-900/60 text-purple-200'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-6 h-6 rounded-lg bg-purple-900 text-[10px] font-mono font-bold text-yellow-300 flex items-center justify-center shrink-0">
                      {p.ticketNo || `#${idx + 1}`}
                    </span>
                    <span className="text-xs font-bold truncate">
                      {p.teamName} {isMe && '(Bạn)'}
                    </span>
                  </div>
                  <span className="text-[9px] text-emerald-400 shrink-0 font-medium">
                    Sẵn sàng
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Slogan Reminder */}
        <div className="mt-4 text-center">
          <p className="text-xs text-yellow-300 font-extrabold tracking-wide uppercase">
            “GHÉP SỬ CHUẨN – HIỂU LUẬT HAY – PASS TRẠM NGAY!”
          </p>
        </div>
      </div>
    </div>
  );
}
