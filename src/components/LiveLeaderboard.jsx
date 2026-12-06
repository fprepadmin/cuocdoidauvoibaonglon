import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Trophy, QrCode, RefreshCw, Download, Users, Flame,
  School, Clock, CheckCircle2, XCircle, Gamepad2, BookOpen
} from 'lucide-react';
import { sound } from '../utils/audio';
import { stationStore } from '../services/store';

export default function LiveLeaderboard({ onBackToGame }) {
  const [leaderboard, setLeaderboard] = useState(() => stationStore.getLeaderboard().slice(0, 3));
  const [allAttempts, setAllAttempts] = useState(() => stationStore.getAllAttempts());
  const [stats, setStats] = useState(() => stationStore.getStats());
  const [flashIds, setFlashIds] = useState(new Set());
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const lastSoundTimeRef = useRef(0);
  const prevTopIdsRef = useRef(leaderboard.map(i => i.id));

  useEffect(() => {
    const gameUrl = `${window.location.origin}${window.location.pathname}`;
    QRCode.toDataURL(gameUrl, {
      width: 320,
      margin: 1.5,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(url => setQrDataUrl(url))
      .catch(err => console.error(err));
  }, []);

  // Instant zero-wait realtime sync (BroadcastChannel + Firebase + storage event)
  useEffect(() => {
    const refreshData = (playAudio = false) => {
      const nextTop3 = stationStore.getLeaderboard().slice(0, 3);
      const prevIds = prevTopIdsRef.current;
      const changed = nextTop3
        .filter((item, idx) => prevIds[idx] !== item.id)
        .map(item => item.id);

      if (changed.length > 0) {
        setFlashIds(new Set(changed));
        setTimeout(() => setFlashIds(new Set()), 1200);
      }
      prevTopIdsRef.current = nextTop3.map(i => i.id);

      setLeaderboard(nextTop3);
      setAllAttempts(stationStore.getAllAttempts());
      setStats(stationStore.getStats());

      if (playAudio) {
        const now = Date.now();
        if (now - lastSoundTimeRef.current > 1500) {
          lastSoundTimeRef.current = now;
          sound.playMatch();
        }
      }
    };

    const unsubscribe = stationStore.subscribe((payload) => {
      if (payload.type === 'ATTEMPTS' && autoRefresh) {
        refreshData(true);
      }
    });

    const handleStorage = (e) => {
      if (e.key === 'cod_station_attempts_v1' && autoRefresh) {
        refreshData(true);
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      unsubscribe();
      window.removeEventListener('storage', handleStorage);
    };
  }, [autoRefresh]);

  const handleExportCSV = () => {
    sound.playClick();
    if (allAttempts.length === 0) {
      alert('Chưa có dữ liệu lượt thi nào để xuất!');
      return;
    }

    const headers = [
      'STT', 'Họ và Tên Học Sinh', 'Trường Học',
      'Vòng 1 - Sử (Điểm)', 'Vòng 1 (Giây)',
      'Vòng 2 - Luật (Điểm)', 'Vòng 2 (Giây)',
      'Tổng Điểm', 'Tổng Thời Gian (Giây)', 'Kết Quả', 'Thời Gian Nộp'
    ];

    const rows = allAttempts.map((item, idx) => [
      idx + 1,
      `"${(item.studentName || '').replace(/"/g, '""')}"`,
      `"${(item.school || '').replace(/"/g, '""')}"`,
      item.round1Score, item.round1Time,
      item.round2Score, item.round2Time,
      item.totalScore, item.totalTime,
      item.isPassed ? 'ĐÃ PASS TRẠM' : 'CHƯA ĐẠT',
      item.completedAt ? new Date(item.completedAt).toLocaleString('vi-VN') : ''
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Ket_Qua_Tram_Ba_Ong_Lon_OpenDay2026.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-[calc(100dvh-56px)] p-3 sm:p-4 bg-station-light text-slate-900">
      {/* Station Banner Header */}
      <div className="max-w-7xl mx-auto mb-3 flex flex-col md:flex-row items-center justify-between gap-3 glass-panel-glow rounded-3xl p-3.5 sm:p-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 p-1 shadow-md flex items-center justify-center shrink-0 border-2 border-white">
            <Trophy className="w-8 h-8 sm:w-9 sm:h-9 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] sm:text-xs font-heading font-black uppercase tracking-wider text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-full border border-orange-300">
                Màn Hình Trình Chiếu Trạm
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-bold bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                Live Realtime
              </span>
            </div>
            <h1 className="font-heading text-lg sm:text-2xl font-black text-slate-900 mt-1">
              BẢNG XẾP HẠNG: CUỘC ĐỐI ĐẦU VỚI BA ÔNG LỚN
            </h1>
            <p className="text-xs text-orange-600 font-heading font-bold">
              “GHÉP SỬ CHUẨN – HIỂU LUẬT HAY – PASS TRẠM NGAY!”
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-[11px] text-emerald-800 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Firebase Cloud Realtime</span>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-800 text-xs font-heading font-bold transition-all shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            <span className="hidden sm:inline">Xuất File Excel</span>
          </button>

          <button
            onClick={() => { sound.playClick(); setAutoRefresh(!autoRefresh); }}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              autoRefresh
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
            title="Bật/Tắt tự động cập nhật Realtime"
          >
            <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
          </button>
        </div>
      </div>

      {/* 4 Key Stat Cards */}
      <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3.5">
        <div className="bg-white border-2 border-purple-200 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-purple-100 border border-purple-200 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <div className="text-[11px] text-purple-700 uppercase font-heading font-extrabold tracking-wider">Tổng Lượt Làm</div>
            <div className="text-2xl sm:text-3xl font-heading font-black text-slate-900">{stats.totalAttempts}</div>
          </div>
        </div>

        <div className="bg-white border-2 border-emerald-200 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <div className="text-[11px] text-emerald-700 uppercase font-heading font-extrabold tracking-wider">Số Lượt Pass Trạm</div>
            <div className="text-2xl sm:text-3xl font-heading font-black text-emerald-700">{stats.totalPassed}</div>
          </div>
        </div>

        <div className="bg-white border-2 border-amber-200 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <div className="text-[11px] text-amber-700 uppercase font-heading font-extrabold tracking-wider">Tỷ Lệ Pass Trạm</div>
            <div className="text-2xl sm:text-3xl font-heading font-black text-amber-700">{stats.passRate}%</div>
          </div>
        </div>

        <div className="bg-white border-2 border-sky-200 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6 text-sky-600" />
          </div>
          <div>
            <div className="text-[11px] text-sky-700 uppercase font-heading font-extrabold tracking-wider">TB Thời Gian Pass</div>
            <div className="text-2xl sm:text-3xl font-heading font-black text-sky-700 font-mono">{stats.avgTime}s</div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: QR Code */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <div className="bg-white border-[3px] border-amber-400 rounded-3xl p-4 sm:p-5 text-center shadow-md flex-1 flex flex-col justify-center">
            <div className="inline-flex items-center gap-1.5 bg-amber-100 border border-amber-300 px-3.5 py-1 rounded-full text-amber-800 text-xs font-heading font-black uppercase tracking-wider mb-3 mx-auto">
              <QrCode className="w-3.5 h-3.5" />
              QUÉT MÃ THI ĐƠN NGAY
            </div>

            <div className="bg-white p-2.5 rounded-2xl shadow-sm inline-block mb-3 border-2 border-slate-200 mx-auto">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="Mã QR Trạm" className="w-48 h-48 sm:w-56 sm:h-56 object-contain mx-auto" />
              ) : (
                <div className="w-48 h-48 flex items-center justify-center text-slate-600 font-bold">
                  Đang tạo mã QR...
                </div>
              )}
            </div>

            <h3 className="font-heading font-black text-base text-slate-900 mb-1">
              Học Sinh Quét Mã Vào Thi Ngay
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-3.5">
              Không cần mã phòng • Tối đa <strong>180 giây</strong> cho 2 vòng • Đua hoàn thành nhanh nhất!
            </p>

            <button
              onClick={() => { sound.playClick(); onBackToGame(); }}
              className="w-full btn-3d-yellow py-3 rounded-xl text-slate-950 font-heading font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4" />
              MỞ GIAO DIỆN CHƠI TRÊN MÁY NÀY
            </button>
          </div>
        </div>

        {/* Right: Guide Strip + Leaderboard & Attempts */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          {/* Compact 3-Step Guide Strip (Always visible in Fullscreen without clipping!) */}
          <div className="bg-white border-2 border-sky-200 rounded-2xl p-3 shadow-xs">
            <div className="flex items-center gap-1.5 mb-2">
              <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
              <span className="font-heading font-black text-xs uppercase tracking-wider text-slate-800">
                Hướng Dẫn Chơi Trạm (Tối đa 180s)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-700">
              <div className="flex items-start gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-heading font-black text-[10px] flex items-center justify-center shrink-0">1</span>
                <div>
                  <strong className="text-slate-900 block">Quét QR &amp; Nhập tên nhóm</strong>
                  <span>Điền Tên nhóm để vào thi ngay.</span>
                </div>
              </div>
              <div className="flex items-start gap-2 bg-orange-50/70 p-2 rounded-xl border border-orange-200">
                <span className="w-5 h-5 rounded-full bg-orange-500 text-white font-heading font-black text-[10px] flex items-center justify-center shrink-0">2</span>
                <div>
                  <strong className="text-orange-800 block">Vòng 1: Ghép 4 Bộ Sử</strong>
                  <span>Ghép 4 thẻ khớp nhau, xong xem lý thuyết Vòng 2.</span>
                </div>
              </div>
              <div className="flex items-start gap-2 bg-sky-50/70 p-2 rounded-xl border border-sky-200">
                <span className="w-5 h-5 rounded-full bg-sky-500 text-white font-heading font-black text-[10px] flex items-center justify-center shrink-0">3</span>
                <div>
                  <strong className="text-sky-800 block">Vòng 2: Lật Thẻ Luật</strong>
                  <span>Ghép 4 cặp Điều luật – Nội dung trong 180s để Pass!</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border-2 border-amber-200 rounded-3xl p-4 sm:p-5 shadow-md flex-1 flex flex-col">
            <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="px-4 py-2 rounded-xl text-xs sm:text-sm font-heading font-black uppercase tracking-wider flex items-center gap-1.5 bg-amber-400 text-slate-950 shadow-xs">
                  <Trophy className="w-4 h-4" />
                  Top 3 Nhanh Nhất
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                Cập nhật tức thì
              </span>
            </div>

            {/* STRICTLY TOP 3 PODIUM WITH ANIMATIONS */}
            <div className="flex-1 flex flex-col justify-center space-y-3">
              {leaderboard.length === 0 ? (
                <div className="p-10 text-center text-slate-400">
                  <Trophy className="w-12 h-12 text-amber-300 mx-auto mb-2 animate-float" />
                  <p className="text-sm font-heading font-bold text-slate-600">Chưa có nhóm nào Pass Trạm.</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Quét mã QR bên cạnh để trở thành Top 1 đầu tiên!
                  </p>
                </div>
              ) : (
                leaderboard.slice(0, 3).map((item, index) => {
                  let rankBadge = null;
                  let cardStyle = 'border-slate-200 bg-slate-50';
                  const isFlashing = flashIds.has(item.id);

                  if (index === 0) {
                    rankBadge = (
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 text-slate-950 font-heading font-black flex items-center justify-center text-lg border-2 border-amber-500 shadow-md animate-crown shrink-0">
                        🥇
                      </div>
                    );
                    cardStyle = 'border-amber-400 bg-gradient-to-r from-amber-50 via-yellow-50/70 to-white shadow-md';
                  } else if (index === 1) {
                    rankBadge = (
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-300 text-slate-900 font-heading font-black flex items-center justify-center text-base border-2 border-slate-300 shadow-xs shrink-0">
                        🥈
                      </div>
                    );
                    cardStyle = 'border-slate-300 bg-gradient-to-r from-slate-50 to-white shadow-xs';
                  } else {
                    rankBadge = (
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-200 text-orange-950 font-heading font-black flex items-center justify-center text-base border-2 border-orange-300 shadow-xs shrink-0">
                        🥉
                      </div>
                    );
                    cardStyle = 'border-orange-300 bg-gradient-to-r from-orange-50/80 to-white shadow-xs';
                  }

                  return (
                    <div
                      key={item.id || index}
                      style={{ animationDelay: `${index * 90}ms` }}
                      className={`p-3.5 sm:p-4 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all animate-podium-pop ${cardStyle} ${isFlashing ? 'animate-rank-flash' : ''}`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {rankBadge}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-heading font-black uppercase px-2 py-0.5 rounded-full ${
                              index === 0 ? 'bg-amber-400 text-slate-950' : index === 1 ? 'bg-slate-200 text-slate-800' : 'bg-orange-200 text-orange-900'
                            }`}>
                              Hạng {index + 1}
                            </span>
                          </div>
                          <div className="font-heading font-black text-slate-900 text-base sm:text-lg truncate mt-0.5">
                            {item.studentName}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 text-right">
                        <div className="hidden sm:block text-xs text-slate-500 font-mono">
                          <div>V1: <strong className="text-orange-600">{item.round1Time}s</strong></div>
                          <div>V2: <strong className="text-sky-600">{item.round2Time}s</strong></div>
                        </div>
                        <div>
                          <div className="text-xl sm:text-2xl font-heading font-black text-emerald-700 font-mono leading-none">
                            {item.totalTime}s
                          </div>
                          <div className="text-xs text-amber-700 font-bold mt-1">
                            {item.totalScore} đ
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
          </div>
        </div>
      </div>
  );
}
