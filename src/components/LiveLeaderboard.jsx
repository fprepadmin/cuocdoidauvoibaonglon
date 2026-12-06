import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Trophy, QrCode, RefreshCw, Download, Users, Flame,
  School, Clock, CheckCircle2, XCircle, Gamepad2, BookOpen, Trash2
} from 'lucide-react';
import { sound } from '../utils/audio';
import { stationStore } from '../services/store';

export default function LiveLeaderboard({ onBackToGame }) {
  const [leaderboard, setLeaderboard] = useState(stationStore.getLeaderboard());
  const [allAttempts, setAllAttempts] = useState(stationStore.getAllAttempts());
  const [stats, setStats] = useState(stationStore.getStats());
  const [activeTab, setActiveTab] = useState('leaderboard');
  const [displayLimit, setDisplayLimit] = useState(50);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const lastSoundTimeRef = useRef(0);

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

  useEffect(() => {
    const refreshData = () => {
      setLeaderboard(stationStore.getLeaderboard());
      setAllAttempts(stationStore.getAllAttempts());
      setStats(stationStore.getStats());
    };

    const unsubscribe = stationStore.subscribe((payload) => {
      if (payload.type === 'ATTEMPTS') {
        refreshData();
        const now = Date.now();
        if (now - lastSoundTimeRef.current > 2000) {
          lastSoundTimeRef.current = now;
          sound.playMatch();
        }
      }
    });

    const interval = setInterval(() => {
      if (autoRefresh) refreshData();
    }, 2500);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [autoRefresh]);

  const handleDeleteAttempt = async (item) => {
    if (window.confirm(`Xóa lượt thi của "${item.studentName}" khỏi BXH?`)) {
      sound.playClick();
      await stationStore.deleteAttempt(item.id);
      setLeaderboard(stationStore.getLeaderboard());
      setAllAttempts(stationStore.getAllAttempts());
      setStats(stationStore.getStats());
    }
  };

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
    <div className="min-h-[calc(100dvh-56px)] p-3 sm:p-6 bg-station-light text-slate-900">
      {/* Station Banner Header */}
      <div className="max-w-7xl mx-auto mb-4 flex flex-col md:flex-row items-center justify-between gap-4 glass-panel-glow rounded-3xl p-4 sm:p-5">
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
      <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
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
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: QR Code */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white border-[3px] border-amber-400 rounded-3xl p-5 text-center shadow-md">
            <div className="inline-flex items-center gap-1.5 bg-amber-100 border border-amber-300 px-3.5 py-1 rounded-full text-amber-800 text-xs font-heading font-black uppercase tracking-wider mb-3">
              <QrCode className="w-3.5 h-3.5" />
              QUÉT MÃ THI ĐƠN NGAY
            </div>

            <div className="bg-white p-3 rounded-2xl shadow-sm inline-block mb-3 border-2 border-slate-200">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="Mã QR Trạm" className="w-56 h-56 sm:w-64 sm:h-64 object-contain mx-auto" />
              ) : (
                <div className="w-56 h-56 flex items-center justify-center text-slate-600 font-bold">
                  Đang tạo mã QR...
                </div>
              )}
            </div>

            <h3 className="font-heading font-black text-base text-slate-900 mb-1">
              Học Sinh Quét Mã Vào Thi Ngay
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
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

          {/* How to Play Guide Card for Projector */}
          <div className="bg-white border-2 border-sky-200 rounded-3xl p-4 sm:p-5 shadow-md">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-sky-700" />
              </div>
              <h3 className="font-heading font-black text-sm uppercase tracking-wide text-slate-900">
                Hướng Dẫn Chơi Trạm
              </h3>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="flex items-start gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-heading font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <strong className="text-slate-900 block">Quét mã &amp; Nhập tên</strong>
                  <span>Quét QR bằng camera điện thoại, điền Họ tên &amp; Trường để vào thi ngay.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 bg-orange-50/70 p-2.5 rounded-xl border border-orange-200">
                <span className="w-5 h-5 rounded-full bg-orange-500 text-white font-heading font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <strong className="text-orange-800 block">Vòng 1: Ghép 4 Bộ Thẻ Sử</strong>
                  <span>Chọn đủ 4 thẻ khớp nhau (<em>Sự kiện – Nhân vật – Thời gian – Địa điểm</em>). Hoàn thành xong được xem lý thuyết Vòng 2.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 bg-sky-50/70 p-2.5 rounded-xl border border-sky-200">
                <span className="w-5 h-5 rounded-full bg-sky-500 text-white font-heading font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  <strong className="text-sky-800 block">Vòng 2: Lật Thẻ Pháp Luật</strong>
                  <span>Lật mở ghép đúng <strong>4 cặp</strong> Điều luật &amp; Nội dung trong quỹ thời gian chung <strong>180 giây</strong> để Pass Trạm!</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Leaderboard & Attempts */}
        <div className="lg:col-span-8 bg-white border-2 border-amber-200 rounded-3xl p-4 sm:p-5 shadow-md flex flex-col">
          <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => { sound.playClick(); setActiveTab('leaderboard'); }}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-heading font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'leaderboard'
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:bg-amber-50'
                }`}
              >
                <Trophy className="w-4 h-4" />
                Top Nhanh Nhất ({leaderboard.length})
              </button>

              <button
                onClick={() => { sound.playClick(); setActiveTab('all_attempts'); }}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-heading font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'all_attempts'
                    ? 'bg-sky-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-sky-50'
                }`}
              >
                <Clock className="w-4 h-4" />
                Tất Cả Lượt Làm ({allAttempts.length})
              </button>
            </div>

            <span className="text-[11px] text-slate-400 hidden sm:inline font-medium">
              Tự động cập nhật mỗi 2.5s
            </span>
          </div>

          {/* TAB 1: TOP FASTEST */}
          {activeTab === 'leaderboard' && (
            <div className="flex-1 overflow-y-auto max-h-[580px] pr-1 space-y-2.5">
              {leaderboard.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <Trophy className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-heading font-bold text-slate-600">Chưa có thí sinh nào Pass Trạm.</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Hãy mời học sinh quét mã QR bên cạnh để bắt đầu thử thách!
                  </p>
                </div>
              ) : (
                <>
                  {leaderboard.slice(0, displayLimit).map((item, index) => {
                    let rankBadge = null;
                    let cardStyle = 'border-slate-200 bg-slate-50/70';

                    if (index === 0) {
                      rankBadge = <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 font-heading font-black flex items-center justify-center text-sm border-2 border-amber-500 shadow-xs">🥇 1</div>;
                      cardStyle = 'border-amber-400 bg-amber-50';
                    } else if (index === 1) {
                      rankBadge = <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-900 font-heading font-black flex items-center justify-center text-sm border-2 border-slate-300">🥈 2</div>;
                      cardStyle = 'border-slate-300 bg-slate-50';
                    } else if (index === 2) {
                      rankBadge = <div className="w-9 h-9 rounded-full bg-orange-200 text-orange-950 font-heading font-black flex items-center justify-center text-sm border-2 border-orange-300">🥉 3</div>;
                      cardStyle = 'border-orange-300 bg-orange-50/60';
                    } else {
                      rankBadge = <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 font-heading font-bold flex items-center justify-center text-xs">#{index + 1}</div>;
                    }

                    return (
                      <div key={item.id || index} className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 ${cardStyle}`}>
                        <div className="flex items-center gap-3 min-w-0">
                          {rankBadge}
                          <div className="min-w-0">
                            <div className="font-heading font-black text-slate-900 text-sm truncate">{item.studentName}</div>
                            <div className="text-xs text-slate-500 flex items-center gap-1 truncate">
                              <School className="w-3 h-3 shrink-0" />
                              <span className="truncate">{item.school}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0 text-right">
                          <div className="hidden sm:block text-[11px] text-slate-500 font-mono">
                            <div>V1: <strong className="text-orange-600">{item.round1Time}s</strong></div>
                            <div>V2: <strong className="text-sky-600">{item.round2Time}s</strong></div>
                          </div>
                          <div>
                            <div className="text-base sm:text-xl font-heading font-black text-emerald-700 font-mono">
                              {item.totalTime}s
                            </div>
                            <div className="text-[11px] text-amber-700 font-bold">
                              {item.totalScore} đ
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteAttempt(item)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 hover:text-rose-700 border border-rose-200 transition-all cursor-pointer"
                            title="Xóa lượt thi khỏi BXH"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {leaderboard.length > displayLimit && (
                    <button
                      onClick={() => { sound.playClick(); setDisplayLimit(prev => prev + 50); }}
                      className="w-full py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-heading font-bold transition-all cursor-pointer"
                    >
                      Xem thêm ({leaderboard.length - displayLimit} thí sinh nữa)
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 2: ALL ATTEMPTS */}
          {activeTab === 'all_attempts' && (
            <div className="flex-1 overflow-y-auto max-h-[580px] pr-1 space-y-2">
              {allAttempts.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <Clock className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-heading font-bold text-slate-600">Chưa có lượt thi nào được ghi nhận.</p>
                </div>
              ) : (
                <>
                  {allAttempts.slice(0, displayLimit).map((att, idx) => (
                    <div
                      key={att.id || idx}
                      className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-slate-400 font-mono font-bold text-xs w-6 text-center">
                          #{allAttempts.length - idx}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-heading font-extrabold text-slate-900 text-sm">
                              {att.studentName}
                            </span>
                            {att.isPassed ? (
                              <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full font-heading font-black flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> ĐÃ PASS
                              </span>
                            ) : (
                              <span className="text-[9px] bg-rose-100 text-rose-700 border border-rose-300 px-2 py-0.5 rounded-full font-heading font-black flex items-center gap-1">
                                <XCircle className="w-3 h-3 text-rose-600" /> CHƯA ĐẠT
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">{att.school}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="font-heading font-black text-sm text-emerald-700 font-mono">
                            {att.totalTime}s • <span className="text-amber-700 font-sans">{att.totalScore} đ</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {att.completedAt ? new Date(att.completedAt).toLocaleTimeString('vi-VN') : ''}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteAttempt(att)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 hover:text-rose-700 border border-rose-200 transition-all cursor-pointer"
                          title="Xóa lượt thi khỏi BXH"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {allAttempts.length > displayLimit && (
                    <button
                      onClick={() => { sound.playClick(); setDisplayLimit(prev => prev + 50); }}
                      className="w-full py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-800 text-xs font-heading font-bold transition-all cursor-pointer"
                    >
                      Xem thêm ({allAttempts.length - displayLimit} lượt nữa)
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
