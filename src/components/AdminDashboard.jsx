import React, { useState, useEffect } from 'react';
import { 
  Sliders, BookOpen, Scale, Users, Database, Plus, Trash2, Edit3, 
  Save, RefreshCw, CheckCircle2, ArrowLeft, Clock, Award, X, Sparkles,
  Download, Search, Filter, AlertTriangle, ShieldCheck, Upload, Image, Loader2,
  Lock, Eye, EyeOff
} from 'lucide-react';
import { sound } from '../utils/audio';
import { stationStore } from '../services/store';
import { uploadToCloudinary } from '../utils/cloudinary';

const ADMIN_PASSCODE = 'ADMIN@FSCCANTHO';

export default function AdminDashboard({ onBackToGame }) {
  // Admin Passcode Gate
  const [isUnlocked, setIsUnlocked] = useState(
    () => typeof window !== 'undefined' && sessionStorage.getItem('cod_admin_unlocked') === 'true'
  );
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState('');
  const [showPass, setShowPass] = useState(false);

  const handleUnlock = (e) => {
    e.preventDefault();
    if (passInput.trim() === ADMIN_PASSCODE) {
      sound.playMatch();
      sessionStorage.setItem('cod_admin_unlocked', 'true');
      setIsUnlocked(true);
      setPassError('');
    } else {
      sound.playError();
      setPassError('Mã quản trị không chính xác! Vui lòng thử lại.');
    }
  };

  const handleLockAdmin = () => {
    sound.playClick();
    sessionStorage.removeItem('cod_admin_unlocked');
    setIsUnlocked(false);
    setPassInput('');
    setPassError('');
  };

  // Navigation tabs: 'attempts' | 'rules' | 'round1' | 'round2' | 'cloud'
  const [activeTab, setActiveTab] = useState('attempts');

  const [settings, setSettings] = useState(stationStore.getSettings());
  const [attempts, setAttempts] = useState(stationStore.getAllAttempts());
  const [stats, setStats] = useState(stationStore.getStats());
  const [round1Questions, setRound1Questions] = useState(stationStore.getRound1Questions());
  const [round2Cards, setRound2Cards] = useState(stationStore.getRound2Cards());

  // Filter & Search in Attempts
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'PASSED' | 'FAILED'
  const [attemptsDisplayLimit, setAttemptsDisplayLimit] = useState(50);

  // Toast message
  const [toast, setToast] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const unsub = stationStore.subscribe((payload) => {
      if (payload.type === 'ATTEMPTS') {
        setAttempts(stationStore.getAllAttempts());
        setStats(stationStore.getStats());
      }
      if (payload.type === 'SETTINGS') {
        setSettings(stationStore.getSettings());
      }
      if (payload.type === 'ROUND1') {
        setRound1Questions(stationStore.getRound1Questions());
      }
      if (payload.type === 'ROUND2') {
        setRound2Cards(stationStore.getRound2Cards());
      }
    });
    return () => unsub();
  }, []);

  // --------------------------------------------------------------------------
  // TAB 1: ATTEMPTS & REPORTS
  // --------------------------------------------------------------------------
  const filteredAttempts = attempts.filter((att) => {
    const matchSearch =
      (att.studentName || '').toLowerCase().includes(searchKeyword.toLowerCase()) ||
      (att.school || '').toLowerCase().includes(searchKeyword.toLowerCase());
    const matchStatus =
      filterStatus === 'ALL'
        ? true
        : filterStatus === 'PASSED'
        ? att.isPassed
        : !att.isPassed;
    return matchSearch && matchStatus;
  });

  const handleDeleteAttempt = async (item) => {
    if (window.confirm(`Xóa lượt thi của "${item.studentName}" khỏi BXH và Cloud?`)) {
      sound.playClick();
      await stationStore.deleteAttempt(item.id);
      setAttempts(stationStore.getAllAttempts());
      setStats(stationStore.getStats());
      showToast(`Đã xóa lượt thi của ${item.studentName}!`);
    }
  };

  const handleClearAttempts = async () => {
    if (window.confirm('CẢNH BÁO: Bạn có chắc chắn muốn xóa TOÀN BỘ dữ liệu lượt thi của học sinh trên cả Cloud và máy để bắt đầu ca mới?')) {
      sound.playClick();
      await stationStore.clearAllAttempts();
      setAttempts([]);
      setStats(stationStore.getStats());
      showToast('Đã xóa trắng lịch sử lượt thi trên Cloud và máy!');
    }
  };

  const handleExportCSV = () => {
    sound.playClick();
    if (filteredAttempts.length === 0) {
      alert('Không có dữ liệu để xuất file!');
      return;
    }

    const headers = [
      'STT',
      'Họ và Tên Học Sinh',
      'Trường Học',
      'Vòng 1 - Sử (Điểm)',
      'Vòng 1 (Giây)',
      'Vòng 2 - Luật (Điểm)',
      'Vòng 2 (Giây)',
      'Tổng Điểm',
      'Tổng Thời Gian (Giây)',
      'Kết Quả',
      'Thời Gian Nộp'
    ];

    const rows = filteredAttempts.map((item, idx) => [
      idx + 1,
      `"${(item.studentName || '').replace(/"/g, '""')}"`,
      `"${(item.school || '').replace(/"/g, '""')}"`,
      item.round1Score,
      item.round1Time,
      item.round2Score,
      item.round2Time,
      item.totalScore,
      item.totalTime,
      item.isPassed ? 'ĐÃ PASS TRẠM' : 'CHƯA ĐẠT',
      item.completedAt ? new Date(item.completedAt).toLocaleString('vi-VN') : ''
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Ket_Qua_Thi_Tram_Ba_Ong_Lon.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Đã xuất file báo cáo Excel thành công!');
  };

  // --------------------------------------------------------------------------
  // TAB 2: RULES & QUESTION COUNT
  // --------------------------------------------------------------------------
  const [r1Count, setR1Count] = useState(settings.round1QuestionCount || 3);
  const [r2Pairs, setR2Pairs] = useState(settings.round2PairCount || 4);
  const [r1Time, setR1Time] = useState(settings.round1TimeLimit || 90);
  const [r2Time, setR2Time] = useState(settings.round2TimeLimit || 90);
  const [r1Pts, setR1Pts] = useState(settings.round1ScorePerMatch || 25);
  const [r2Pts, setR2Pts] = useState(settings.round2ScorePerPair || 25);

  const handleSaveRules = (e) => {
    e?.preventDefault();
    sound.playClick();
    const updated = stationStore.saveSettings({
      round1QuestionCount: parseInt(r1Count) || 3,
      round2PairCount: parseInt(r2Pairs) || 4,
      round1TimeLimit: parseInt(r1Time) || 90,
      round2TimeLimit: parseInt(r2Time) || 90,
      round1ScorePerMatch: parseInt(r1Pts) || 25,
      round2ScorePerPair: parseInt(r2Pts) || 25,
    });
    setSettings(updated);
    showToast('Đã lưu cài đặt số câu hỏi và thể thức thi đấu!');
  };

  // --------------------------------------------------------------------------
  // TAB 3: ROUND 1 QUESTION BANK (SỬ - ĐỊA: GHÉP 4 MẢNH)
  // --------------------------------------------------------------------------
  const [editingR1, setEditingR1] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [r1Form, setR1Form] = useState({
    imageUrl: '',
    event: '',
    eventDesc: '',
    character: '',
    characterRole: '',
    time: '',
    location: '',
    locationDesc: '',
    funFact: ''
  });

  const handleOpenAddR1 = () => {
    sound.playClick();
    setEditingR1('new');
    setR1Form({
      imageUrl: '',
      event: '',
      eventDesc: '',
      character: '',
      characterRole: '',
      time: '',
      location: '',
      locationDesc: '',
      funFact: ''
    });
  };

  const handleOpenEditR1 = (item) => {
    sound.playClick();
    setEditingR1(item.id);
    setR1Form({
      imageUrl: item.imageUrl || '',
      ...item
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadToCloudinary(file);
      setR1Form(prev => ({ ...prev, imageUrl: url }));
      showToast('Đã tải ảnh lên Cloudinary thành công!');
    } catch (err) {
      alert('Lỗi tải ảnh Cloudinary: ' + err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveR1 = (e) => {
    e.preventDefault();
    if (!r1Form.event || !r1Form.character || !r1Form.time || !r1Form.location) {
      alert('Vui lòng điền đủ 4 thông tin: Sự kiện, Nhân vật, Mốc thời gian và Địa điểm!');
      return;
    }

    sound.playClick();
    let updated;
    if (editingR1 === 'new') {
      const newItem = {
        id: 'r1_' + Date.now(),
        ...r1Form,
        points: settings.round1ScorePerMatch || 25
      };
      updated = [...round1Questions, newItem];
    } else {
      updated = round1Questions.map((q) => (q.id === editingR1 ? { ...q, ...r1Form } : q));
    }

    stationStore.saveRound1Questions(updated);
    setRound1Questions(updated);
    setEditingR1(null);
    showToast('Đã lưu câu hỏi Vòng 1 thành công!');
  };

  const handleDeleteR1 = (id) => {
    if (window.confirm('Xóa bộ câu hỏi ghép 4 mảnh này khỏi ngân hàng đề?')) {
      sound.playClick();
      const updated = round1Questions.filter((q) => q.id !== id);
      stationStore.saveRound1Questions(updated);
      setRound1Questions(updated);
      showToast('Đã xóa câu hỏi khỏi Vòng 1!');
    }
  };

  const handleResetR1 = () => {
    if (window.confirm('Khôi phục ngân hàng câu hỏi Vòng 1 về mặc định chuẩn ban đầu?')) {
      sound.playClick();
      const reset = stationStore.resetRound1Questions();
      setRound1Questions(reset);
      showToast('Đã khôi phục ngân hàng câu hỏi Vòng 1 mặc định!');
    }
  };

  // --------------------------------------------------------------------------
  // TAB 4: ROUND 2 LAW CARDS (GDCD - LUẬT: LẬT THẺ)
  // --------------------------------------------------------------------------
  const [editingR2, setEditingR2] = useState(null);
  const [r2Form, setR2Form] = useState({
    lawType: 'LUẬT TRẺ EM',
    lawArticle: '',
    content: '',
    explanation: ''
  });

  const handleOpenAddR2 = () => {
    sound.playClick();
    setEditingR2('new');
    setR2Form({
      lawType: 'LUẬT TRẺ EM',
      lawArticle: '',
      content: '',
      explanation: ''
    });
  };

  const handleOpenEditR2 = (item) => {
    sound.playClick();
    setEditingR2(item.id);
    setR2Form({ ...item });
  };

  const handleSaveR2 = (e) => {
    e.preventDefault();
    if (!r2Form.lawArticle || !r2Form.content) {
      alert('Vui lòng điền đủ Tên Điều luật và Nội dung quy định!');
      return;
    }

    sound.playClick();
    let updated;
    if (editingR2 === 'new') {
      const newItem = {
        id: 'law_' + Date.now(),
        ...r2Form
      };
      updated = [...round2Cards, newItem];
    } else {
      updated = round2Cards.map((c) => (c.id === editingR2 ? { ...c, ...r2Form } : c));
    }

    stationStore.saveRound2Cards(updated);
    setRound2Cards(updated);
    setEditingR2(null);
    showToast('Đã lưu thẻ luật Vòng 2 thành công!');
  };

  const handleDeleteR2 = (id) => {
    if (window.confirm('Xóa cặp thẻ luật này khỏi ngân hàng thẻ?')) {
      sound.playClick();
      const updated = round2Cards.filter((c) => c.id !== id);
      stationStore.saveRound2Cards(updated);
      setRound2Cards(updated);
      showToast('Đã xóa cặp thẻ khỏi Vòng 2!');
    }
  };

  const handleResetR2 = () => {
    if (window.confirm('Khôi phục ngân hàng thẻ luật Vòng 2 về bộ dữ liệu mặc định chuẩn?')) {
      sound.playClick();
      const reset = stationStore.resetRound2Cards();
      setRound2Cards(reset);
      showToast('Đã khôi phục ngân hàng thẻ luật Vòng 2 mặc định!');
    }
  };

  // --------------------------------------------------------------------------
  // TAB 5: CLOUD & FIREBASE CONFIG
  // --------------------------------------------------------------------------
  const [fbConfig, setFbConfig] = useState(stationStore.getFirebaseConfig() || {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
    databaseURL: ''
  });

  const [cloudinaryConfig, setCloudinaryConfig] = useState(
    stationStore.getCloudinaryConfig() || { cloudName: '', uploadPreset: '' }
  );

  const [syncingCloud, setSyncingCloud] = useState(false);

  const handleSaveFirebase = (e) => {
    e.preventDefault();
    sound.playClick();
    stationStore.saveFirebaseConfig(fbConfig);
    showToast('Đã lưu cấu hình Firebase & kết nối Cloud!');
  };

  const handleSyncToCloud = async () => {
    sound.playClick();
    setSyncingCloud(true);
    try {
      await stationStore.syncBanksToFirebase();
      showToast('Đã đồng bộ ngân hàng đề & cấu hình lên Firebase thành công!');
    } catch (err) {
      alert('Lỗi đồng bộ Firebase: ' + err.message);
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleSaveCloudinary = (e) => {
    e.preventDefault();
    sound.playClick();
    stationStore.saveCloudinaryConfig(cloudinaryConfig);
    showToast('Đã lưu cấu hình Cloudinary thành công!');
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-[calc(100dvh-56px)] p-4 flex items-center justify-center bg-station-light text-slate-900">
        <div className="w-full max-w-sm bg-white border-[3px] border-amber-300 rounded-3xl p-6 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 mx-auto flex items-center justify-center shadow-md mb-3">
            <Lock className="w-7 h-7 text-white" />
          </div>

          <div className="text-center mb-4">
            <span className="text-[10px] font-heading font-black uppercase tracking-widest text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-full border border-orange-200">
              Khu Vực Giáo Viên
            </span>
            <h2 className="font-heading text-xl font-black text-slate-900 mt-2">
              NHẬP MÃ QUẢN TRỊ
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Vui lòng nhập mã bảo mật để vào trang Quản trị
            </p>
          </div>

          {passError && (
            <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-xs font-bold text-center animate-shake">
              {passError}
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-3">
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={passInput}
                onChange={(e) => { setPassInput(e.target.value); setPassError(''); }}
                placeholder="Nhập mã quản trị..."
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-slate-900 placeholder-slate-400 text-base sm:text-sm font-mono font-bold focus:outline-none focus:bg-white focus:border-amber-400"
                autoFocus
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              className="w-full btn-3d-yellow py-3 rounded-xl text-slate-950 font-heading font-black text-xs uppercase tracking-wider cursor-pointer"
            >
              Mở Khóa Quản Trị
            </button>

            <button
              type="button"
              onClick={() => { sound.playClick(); onBackToGame(); }}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-heading font-bold text-xs cursor-pointer"
            >
              Quay lại trò chơi
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-60px)] p-3 sm:p-6 bg-station-light text-slate-900">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 right-4 z-50 bg-emerald-500 text-slate-950 font-black px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 animate-bounce-in text-xs sm:text-sm">
          <CheckCircle2 className="w-5 h-5 text-slate-950" />
          <span>{toast}</span>
        </div>
      )}

      {/* Admin Top Header */}
      <div className="max-w-7xl mx-auto mb-4 glass-panel-glow rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => { sound.playClick(); onBackToGame(); }}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-all cursor-pointer"
            title="Quay lại giao diện trò chơi"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-xs font-heading font-black uppercase tracking-widest text-sky-700 bg-cyan-400/20 px-2.5 py-0.5 rounded-full border border-cyan-400/40">
                Trang Quản Trị Giáo Viên
              </span>
              <span className="text-[10px] text-slate-600 hidden sm:inline font-medium">
                Tổ Xã Hội • THPT FPT Cần Thơ
              </span>
            </div>
            <h1 className="font-heading text-lg sm:text-2xl font-black text-slate-900 mt-1 drop-shadow">
              TRUNG TÂM ĐIỀU HÀNH TRẠM BA ÔNG LỚN
            </h1>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1">
          <button
            onClick={() => { sound.playClick(); setActiveTab('attempts'); }}
            className={`px-3 py-2 rounded-xl text-xs font-heading font-black uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'attempts'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            Lượt Thi & Báo Cáo
          </button>

          <button
            onClick={() => { sound.playClick(); setActiveTab('rules'); }}
            className={`px-3 py-2 rounded-xl text-xs font-heading font-black uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'rules'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            Cài Đặt Thể Thức
          </button>

          <button
            onClick={() => { sound.playClick(); setActiveTab('round1'); }}
            className={`px-3 py-2 rounded-xl text-xs font-heading font-black uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'round1'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Ngân Hàng Vòng 1 ({round1Questions.length})
          </button>

          <button
            onClick={() => { sound.playClick(); setActiveTab('round2'); }}
            className={`px-3 py-2 rounded-xl text-xs font-heading font-black uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'round2'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Scale className="w-4 h-4" />
            Ngân Hàng Vòng 2 ({round2Cards.length})
          </button>

          <button
            onClick={() => { sound.playClick(); setActiveTab('cloud'); }}
            className={`px-3 py-2 rounded-xl text-xs font-heading font-black uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'cloud'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/30'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Database className="w-4 h-4" />
            Cloud & Firebase
          </button>
          <button
            onClick={handleLockAdmin}
            className="px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-heading font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
            title="Khóa trang quản trị"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Khóa</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        {/* ================================================================= */}
        {/* TAB 1: THEO DÕI LƯỢT THI & BÁO CÁO                                */}
        {/* ================================================================= */}
        {activeTab === 'attempts' && (
          <div className="space-y-4">
            {/* Quick Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-lg">
                <div className="text-xs text-slate-600 uppercase font-bold">Tổng lượt làm bài</div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">{stats.totalAttempts}</div>
                <div className="text-[11px] text-slate-400 mt-1">Lượt học sinh đã nộp</div>
              </div>

              <div className="bg-white border border-emerald-500/40 rounded-2xl p-4 shadow-lg">
                <div className="text-xs text-emerald-700 uppercase font-bold">Số lượt Pass Trạm</div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">{stats.totalPassed}</div>
                <div className="text-[11px] text-emerald-600/80 mt-1">Hoàn thành cả 2 vòng kịp giờ</div>
              </div>

              <div className="bg-white border border-amber-500/40 rounded-2xl p-4 shadow-lg">
                <div className="text-xs text-orange-700 uppercase font-bold">Tỷ lệ Pass Trạm</div>
                <div className="text-2xl sm:text-3xl font-black text-amber-700 mt-1">{stats.passRate}%</div>
                <div className="text-[11px] text-slate-400 mt-1">Trên tổng số thí sinh</div>
              </div>

              <div className="bg-white border border-cyan-500/40 rounded-2xl p-4 shadow-lg">
                <div className="text-xs text-sky-700 uppercase font-bold">Thời gian TB hoàn thành</div>
                <div className="text-2xl sm:text-3xl font-black text-sky-700 mt-1">{stats.avgTime}s</div>
                <div className="text-[11px] text-slate-400 mt-1">Tính riêng các bạn đã Pass</div>
              </div>
            </div>

            {/* Actions Bar & Filter */}
            <div className="bg-white border border-amber-200 rounded-3xl p-4 shadow-xl flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
                {/* Search */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="Tìm tên học sinh, trường..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-amber-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-yellow-400"
                  />
                </div>

                {/* Filter */}
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 bg-slate-50 border border-amber-200 rounded-xl text-xs text-slate-600 focus:outline-none focus:border-yellow-400 font-bold"
                >
                  <option value="ALL">Tất cả kết quả ({attempts.length})</option>
                  <option value="PASSED">Chỉ bạn ĐÃ PASS ({stats.totalPassed})</option>
                  <option value="FAILED">Chưa đạt ({stats.totalAttempts - stats.totalPassed})</option>
                </select>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                <button
                  onClick={handleExportCSV}
                  className="btn-3d-yellow px-4 py-2 rounded-xl text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  Xuất File Excel
                </button>

                <button
                  onClick={handleClearAttempts}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-300 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all"
                  title="Xóa trắng toàn bộ dữ liệu lượt thi để bắt đầu ca mới"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  Reset Lượt Thi
                </button>
              </div>
            </div>

            {/* Table of Attempts */}
            <div className="bg-white border border-amber-200 rounded-3xl p-4 shadow-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 uppercase font-black tracking-wider text-[11px]">
                    <th className="py-2.5 px-3">STT</th>
                    <th className="py-2.5 px-3">Thí Sinh</th>
                    <th className="py-2.5 px-3">Trường</th>
                    <th className="py-2.5 px-3 text-center">Vòng 1 (Sử)</th>
                    <th className="py-2.5 px-3 text-center">Vòng 2 (Luật)</th>
                    <th className="py-2.5 px-3 text-center">Tổng Điểm</th>
                    <th className="py-2.5 px-3 text-center">Tổng Thời Gian</th>
                    <th className="py-2.5 px-3 text-center">Trạng Thái</th>
                    <th className="py-2.5 px-3 text-right">Giờ Nộp</th>
                    <th className="py-2.5 px-3 text-center">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredAttempts.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400 italic">
                        Không tìm thấy lượt thi nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredAttempts.slice(0, attemptsDisplayLimit).map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-amber-50/50 transition-colors">
                        <td className="py-3 px-3 font-mono text-slate-400 font-bold">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <div className="font-extrabold text-slate-900 text-sm">{item.studentName}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-medium">{item.school}</td>
                        <td className="py-3 px-3 text-center">
                          <span className="font-bold text-amber-700">{item.round1Score}đ</span>
                          <span className="text-[10px] text-slate-400 block font-mono">{item.round1Time}s</span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="font-bold text-sky-700">{item.round2Score}đ</span>
                          <span className="text-[10px] text-slate-400 block font-mono">{item.round2Time}s</span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="font-black text-orange-700 text-sm">{item.totalScore} đ</span>
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-sky-700">
                          {item.totalTime}s
                        </td>
                        <td className="py-3 px-3 text-center">
                          {item.isPassed ? (
                            <span className="inline-flex items-center gap-1 bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 px-2 py-0.5 rounded-full font-black text-[10px] uppercase">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              PASS TRẠM
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 bg-rose-500/20 border border-rose-500/40 text-rose-300 px-2 py-0.5 rounded-full font-black text-[10px] uppercase">
                              CHƯA ĐẠT
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-400 font-mono text-[11px]">
                          {item.completedAt ? new Date(item.completedAt).toLocaleTimeString('vi-VN') : ''}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            onClick={() => handleDeleteAttempt(item)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-all cursor-pointer"
                            title="Xóa lượt thi này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {filteredAttempts.length > attemptsDisplayLimit && (
                <div className="pt-3 flex items-center justify-between border-t border-slate-200 mt-2 text-xs">
                  <span className="text-slate-400">
                    Đang hiển thị {attemptsDisplayLimit} / {filteredAttempts.length} lượt thi
                  </span>
                  <button
                    onClick={() => { sound.playClick(); setAttemptsDisplayLimit(prev => prev + 100); }}
                    className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-slate-200 border border-amber-200 text-amber-700 font-bold transition-all cursor-pointer"
                  >
                    Hiển thị thêm (+100 lượt)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: CÀI ĐẶT THỂ THỨC & SỐ CÂU HỎI                              */}
        {/* ================================================================= */}
        {activeTab === 'rules' && (
          <div className="bg-white border border-amber-200 rounded-3xl p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-5">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-amber-700" />
                  Cấu Hình Số Câu Hỏi & Thời Gian Mỗi Lượt Chơi
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tùy chỉnh linh hoạt số câu hỏi mỗi vòng và thời gian quy định để điều tiết dòng học sinh tại trạm.
                </p>
              </div>
              <button
                onClick={handleSaveRules}
                className="btn-3d-yellow px-4 py-2 rounded-xl text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md"
              >
                <Save className="w-4 h-4" />
                Lưu Cấu Hình
              </button>
            </div>

            <form onSubmit={handleSaveRules} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Vòng 1 Settings */}
              <div className="bg-white border-2 border-amber-200 rounded-2xl p-4 sm:p-5 shadow-lg">
                <div className="flex items-center gap-2 text-amber-700 font-black text-sm uppercase mb-3">
                  <span className="w-6 h-6 rounded-lg bg-yellow-400 text-slate-950 flex items-center justify-center text-xs">
                    1
                  </span>
                  Vòng 1: Dấu Ấn Lịch Sử (Ghép 4 Mảnh)
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                      Số bộ câu hỏi mỗi lượt chơi:
                    </label>
                    <select
                      value={r1Count}
                      onChange={(e) => setR1Count(Number(e.target.value))}
                      className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 text-xs font-bold focus:border-yellow-400 focus:outline-none"
                    >
                      <option value={2}>2 bộ câu hỏi ghép</option>
                      <option value={3}>3 bộ câu hỏi ghép (Khuyên dùng)</option>
                      <option value={4}>4 bộ câu hỏi ghép</option>
                      <option value={5}>5 bộ câu hỏi ghép</option>
                      <option value={round1Questions.length}>Tất cả ({round1Questions.length} bộ trong ngân hàng)</option>
                    </select>
                    <p className="text-[11px] text-slate-400 mt-1 italic">
                      Hệ thống sẽ lấy ngẫu nhiên {r1Count} bộ từ tổng số {round1Questions.length} câu trong ngân hàng đề.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                      Thời gian đếm ngược Vòng 1 (giây):
                    </label>
                    <input
                      type="number"
                      value={r1Time}
                      onChange={(e) => setR1Time(e.target.value)}
                      min={30}
                      max={300}
                      step={5}
                      className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 text-xs font-bold focus:border-yellow-400 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Mặc định: 90 giây (1 phút 30 giây)</p>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                      Điểm mỗi bộ ghép đúng:
                    </label>
                    <input
                      type="number"
                      value={r1Pts}
                      onChange={(e) => setR1Pts(e.target.value)}
                      min={10}
                      max={100}
                      step={5}
                      className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 text-xs font-bold focus:border-yellow-400 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Mặc định: 25 điểm / bộ ghép chuẩn</p>
                  </div>
                </div>
              </div>

              {/* Vòng 2 Settings */}
              <div className="bg-white border-2 border-sky-200 rounded-2xl p-4 sm:p-5 shadow-lg">
                <div className="flex items-center gap-2 text-sky-700 font-black text-sm uppercase mb-3">
                  <span className="w-6 h-6 rounded-lg bg-cyan-400 text-slate-950 flex items-center justify-center text-xs">
                    2
                  </span>
                  Vòng 2: Giải Mã Pháp Luật (Lật Thẻ)
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                      Số cặp thẻ luật mỗi lượt chơi:
                    </label>
                    <select
                      value={r2Pairs}
                      onChange={(e) => setR2Pairs(Number(e.target.value))}
                      className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 text-xs font-bold focus:border-cyan-400 focus:outline-none"
                    >
                      <option value={3}>3 cặp (6 thẻ lật trên bàn cờ)</option>
                      <option value={4}>4 cặp (8 thẻ lật - Khuyên dùng)</option>
                      <option value={6}>6 cặp (12 thẻ lật - Độ khó cao)</option>
                    </select>
                    <p className="text-[11px] text-slate-400 mt-1 italic">
                      Lấy ngẫu nhiên {r2Pairs} cặp từ tổng số {round2Cards.length} thẻ luật trong ngân hàng.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                      Thời gian đếm ngược Vòng 2 (giây):
                    </label>
                    <input
                      type="number"
                      value={r2Time}
                      onChange={(e) => setR2Time(e.target.value)}
                      min={30}
                      max={300}
                      step={5}
                      className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 text-xs font-bold focus:border-cyan-400 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Mặc định: 90 giây</p>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                      Điểm mỗi cặp thẻ đúng:
                    </label>
                    <input
                      type="number"
                      value={r2Pts}
                      onChange={(e) => setR2Pts(e.target.value)}
                      min={10}
                      max={100}
                      step={5}
                      className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 text-xs font-bold focus:border-cyan-400 focus:outline-none"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Mặc định: 25 điểm / cặp lật chính xác</p>
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: NGÂN HÀNG VÒNG 1 (SỬ - ĐỊA: GHÉP 4 MẢNH)                  */}
        {/* ================================================================= */}
        {activeTab === 'round1' && (
          <div className="space-y-4">
            <div className="bg-white border border-amber-200 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-amber-700" />
                  Ngân Hàng Vòng 1: Dấu Ấn Lịch Sử ({round1Questions.length} bộ)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Ghép 4 mảnh: Sự kiện lịch sử – Nhân vật – Mốc thời gian – Địa điểm diễn ra sự kiện.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetR1}
                  className="px-3 py-2 rounded-xl bg-purple-950 hover:bg-slate-200 border border-amber-200 text-slate-600 text-xs font-bold flex items-center gap-1.5 transition-all"
                  title="Khôi phục ngân hàng câu hỏi Vòng 1 mặc định ban đầu"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Khôi Phục Mặc Định
                </button>

                <button
                  onClick={handleOpenAddR1}
                  className="btn-3d-yellow px-4 py-2 rounded-xl text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  Thêm Câu Hỏi Mới
                </button>
              </div>
            </div>

            {/* List of Round 1 Questions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {round1Questions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="bg-white border border-amber-200 rounded-2xl p-4 shadow-lg flex flex-col justify-between relative group hover:border-yellow-400/80 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-black uppercase text-amber-700 bg-yellow-400/20 px-2 py-0.5 rounded border border-yellow-400/30">
                        Bộ #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditR1(q)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-sky-700 transition-all cursor-pointer"
                          title="Sửa câu hỏi này"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteR1(q.id)}
                          className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-300 transition-all cursor-pointer"
                          title="Xóa câu hỏi này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Image Thumbnail & Event Header */}
                    <div className="flex gap-3 mb-2.5 items-center">
                      <div className="w-20 h-16 rounded-xl bg-black/60 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center relative shadow-inner">
                        {q.imageUrl ? (
                          <img 
                            src={q.imageUrl} 
                            alt={q.event} 
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/assets/poster.jpg';
                            }}
                          />
                        ) : (
                          <div className="text-[9px] text-slate-500 text-center px-1">Chưa có ảnh</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-black text-slate-900 line-clamp-2">
                          "{q.event}"
                        </h4>
                        {q.funFact && (
                          <div className="text-[10px] text-emerald-700 italic line-clamp-1 mt-0.5">
                            💡 {q.funFact}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 4 Pieces Grid */}
                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200 mb-2">
                      <div>
                        <span className="text-[10px] text-orange-700 font-bold block">1. Sự kiện:</span>
                        <span className="text-slate-800 font-semibold">{q.event}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold block">2. Nhân vật:</span>
                        <span className="text-slate-800 font-semibold">{q.character}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-sky-700 font-bold block">3. Thời gian:</span>
                        <span className="text-slate-800 font-semibold">{q.time}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-pink-700 font-bold block">4. Địa điểm:</span>
                        <span className="text-slate-800 font-semibold">{q.location}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Edit/Add Round 1 Question */}
            {editingR1 && (
              <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-w-lg bg-white border-2 border-yellow-400 rounded-3xl p-5 sm:p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                  <button
                    onClick={() => setEditingR1(null)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-slate-900"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <h3 className="text-base font-black text-slate-900 mb-3">
                    {editingR1 === 'new' ? 'Thêm Bộ Ghép 4 Mảnh Mới' : 'Chỉnh Sửa Bộ Ghép 4 Mảnh'}
                  </h3>

                  <form onSubmit={handleSaveR1} className="space-y-3 text-xs">
                    {/* Cloudinary Image Upload & Preview */}
                    <div className="bg-slate-50 p-3 rounded-2xl border border-amber-200">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-amber-700 font-extrabold text-xs flex items-center gap-1.5">
                          <Image className="w-4 h-4 text-yellow-400" />
                          Ảnh Tư Liệu Cần Ghép (Cloudinary) *
                        </label>
                        <span className="text-[10px] font-mono text-sky-700 bg-cyan-950/70 px-2 py-0.5 rounded border border-cyan-500/30">
                          {stationStore.getCloudinaryConfig()?.cloudName || 'de1osc5cg'}
                        </span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 items-center">
                        {/* Preview Box */}
                        <div className="w-full sm:w-32 h-24 rounded-xl bg-black/70 border border-amber-200 overflow-hidden flex items-center justify-center flex-shrink-0 relative">
                          {r1Form.imageUrl ? (
                            <img
                              src={r1Form.imageUrl}
                              alt="Preview"
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = '/assets/poster.jpg';
                              }}
                            />
                          ) : (
                            <div className="text-center p-2 text-[10px] text-slate-400">
                              Chưa có ảnh
                            </div>
                          )}
                          {uploadingImage && (
                            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-1 text-[10px] text-amber-700 font-bold">
                              <Loader2 className="w-5 h-5 animate-spin text-yellow-400" />
                              <span>Đang tải lên...</span>
                            </div>
                          )}
                        </div>

                        {/* Controls */}
                        <div className="flex-1 w-full space-y-2">
                          <div className="flex items-center gap-2">
                            <label className={`px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                              uploadingImage
                                ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                : 'bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 shadow-md shadow-amber-400/20'
                            }`}>
                              <Upload className="w-3.5 h-3.5" />
                              {uploadingImage ? 'Đang Upload...' : 'Tải Ảnh Lên Cloudinary'}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                disabled={uploadingImage}
                                className="hidden"
                              />
                            </label>
                            {r1Form.imageUrl && (
                              <button
                                type="button"
                                onClick={() => setR1Form({ ...r1Form, imageUrl: '' })}
                                className="px-2.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-xs font-bold cursor-pointer"
                                title="Xóa link ảnh"
                              >
                                Xóa
                              </button>
                            )}
                          </div>
                          <div>
                            <input
                              type="text"
                              value={r1Form.imageUrl || ''}
                              onChange={(e) => setR1Form({ ...r1Form, imageUrl: e.target.value })}
                              placeholder="Hoặc dán link URL ảnh (https://...)"
                              className="w-full p-2 bg-white border border-slate-200 rounded-xl text-slate-900 text-[11px] font-mono focus:border-yellow-400 focus:outline-none"
                            />
                            <p className="text-[10px] text-slate-400 mt-1">
                              Học sinh sẽ nhìn ảnh này để đoán và chọn đúng bộ tứ thông tin.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-orange-700 font-bold mb-1">1. Tên Sự Kiện Lịch Sử *</label>
                      <input
                        type="text"
                        value={r1Form.event}
                        onChange={(e) => setR1Form({ ...r1Form, event: e.target.value })}
                        placeholder="VD: Chiến thắng Điện Biên Phủ"
                        className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-bold focus:border-yellow-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 font-bold mb-1">2. Nhân Vật Gắn Liền *</label>
                      <input
                        type="text"
                        value={r1Form.character}
                        onChange={(e) => setR1Form({ ...r1Form, character: e.target.value })}
                        placeholder="VD: Đại tướng Võ Nguyên Giáp"
                        className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-bold focus:border-purple-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sky-700 font-bold mb-1">3. Mốc Thời Gian *</label>
                      <input
                        type="text"
                        value={r1Form.time}
                        onChange={(e) => setR1Form({ ...r1Form, time: e.target.value })}
                        placeholder="VD: Ngày 07/05/1954"
                        className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-bold focus:border-cyan-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-pink-700 font-bold mb-1">4. Địa Điểm Diễn Ra *</label>
                      <input
                        type="text"
                        value={r1Form.location}
                        onChange={(e) => setR1Form({ ...r1Form, location: e.target.value })}
                        placeholder="VD: Mường Thanh, Điện Biên"
                        className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-bold focus:border-pink-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-emerald-700 font-bold mb-1">Gợi ý / Ý nghĩa lịch sử (Fun Fact)</label>
                      <textarea
                        value={r1Form.funFact}
                        onChange={(e) => setR1Form({ ...r1Form, funFact: e.target.value })}
                        rows={2}
                        placeholder="VD: Lừng lẫy năm châu, chấn động địa cầu..."
                        className="w-full p-2 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingR1(null)}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-700 font-bold rounded-xl"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="btn-3d-yellow px-5 py-2 text-slate-950 font-black rounded-xl uppercase tracking-wider"
                      >
                        Lưu Câu Hỏi
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: NGÂN HÀNG VÒNG 2 (GDCD - LUẬT: LẬT THẺ)                   */}
        {/* ================================================================= */}
        {activeTab === 'round2' && (
          <div className="space-y-4">
            <div className="bg-white border border-amber-200 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <Scale className="w-5 h-5 text-sky-700" />
                  Ngân Hàng Vòng 2: Lật Thẻ Giải Mã Pháp Luật ({round2Cards.length} cặp)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Lật hai thẻ bất kỳ, tìm đúng điều luật và nội dung luật tương ứng.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetR2}
                  className="px-3 py-2 rounded-xl bg-purple-950 hover:bg-slate-200 border border-amber-200 text-slate-600 text-xs font-bold flex items-center gap-1.5 transition-all"
                  title="Khôi phục ngân hàng thẻ luật mặc định ban đầu"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Khôi Phục Mặc Định
                </button>

                <button
                  onClick={handleOpenAddR2}
                  className="btn-3d-cyan px-4 py-2 rounded-xl text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  Thêm Cặp Thẻ Luật
                </button>
              </div>
            </div>

            {/* List of Round 2 Law Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {round2Cards.map((card, idx) => (
                <div
                  key={card.id || idx}
                  className="bg-white border border-amber-200 rounded-2xl p-4 shadow-lg flex flex-col justify-between relative group hover:border-cyan-400/80 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-black uppercase text-sky-700 bg-cyan-400/20 px-2 py-0.5 rounded border border-cyan-400/30">
                        {card.lawType || 'ĐIỀU LUẬT'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEditR2(card)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-amber-700 transition-all"
                          title="Sửa cặp thẻ luật này"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteR2(card.id)}
                          className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-300 transition-all"
                          title="Xóa cặp thẻ này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h4 className="text-sm font-black text-orange-700 mb-1">
                      {card.lawArticle}
                    </h4>
                    <p className="text-xs text-slate-900 leading-relaxed mb-3 font-medium">
                      "{card.content}"
                    </p>

                    <div className="bg-[#0e0728] p-2.5 rounded-xl border border-slate-200 text-[11px] text-emerald-700">
                      <span className="font-bold text-emerald-600 block mb-0.5">Ý nghĩa thực tiễn đời sống:</span>
                      {card.explanation}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Edit/Add Round 2 Law Card */}
            {editingR2 && (
              <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-w-lg bg-white border-2 border-cyan-400 rounded-3xl p-5 sm:p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                  <button
                    onClick={() => setEditingR2(null)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-slate-900"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <h3 className="text-base font-black text-slate-900 mb-3">
                    {editingR2 === 'new' ? 'Thêm Cặp Thẻ Luật Mới' : 'Chỉnh Sửa Cặp Thẻ Luật'}
                  </h3>

                  <form onSubmit={handleSaveR2} className="space-y-3 text-xs">
                    <div>
                      <label className="block text-sky-700 font-bold mb-1">Bộ Luật Liên Quan</label>
                      <input
                        type="text"
                        value={r2Form.lawType}
                        onChange={(e) => setR2Form({ ...r2Form, lawType: e.target.value })}
                        placeholder="VD: LUẬT AN NINH MẠNG, LUẬT TRẺ EM..."
                        className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-bold focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-orange-700 font-bold mb-1">Thẻ 1: Tên Điều Luật (Mặt thẻ điều luật) *</label>
                      <input
                        type="text"
                        value={r2Form.lawArticle}
                        onChange={(e) => setR2Form({ ...r2Form, lawArticle: e.target.value })}
                        placeholder="VD: Điều 8 Luật An ninh mạng 2018"
                        className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-bold focus:border-yellow-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sky-700 font-bold mb-1">Thẻ 2: Nội Dung Quy Định (Mặt thẻ quy định) *</label>
                      <textarea
                        value={r2Form.content}
                        onChange={(e) => setR2Form({ ...r2Form, content: e.target.value })}
                        rows={3}
                        placeholder="VD: Nghiêm cấm phát tán thông tin sai sự thật, vu khống làm nhục người khác trên không gian mạng..."
                        className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-medium focus:border-cyan-400 focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-emerald-700 font-bold mb-1">Ý Nghĩa Thực Tiễn (Giải thích khi ghép đúng)</label>
                      <textarea
                        value={r2Form.explanation}
                        onChange={(e) => setR2Form({ ...r2Form, explanation: e.target.value })}
                        rows={2}
                        placeholder="VD: Học sinh cần kiểm chứng nguồn tin trước khi chia sẻ trên mạng xã hội..."
                        className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingR2(null)}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-700 font-bold rounded-xl"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="btn-3d-cyan px-5 py-2 text-slate-950 font-black rounded-xl uppercase tracking-wider"
                      >
                        Lưu Cặp Thẻ
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 5: CLOUD & FIREBASE CONFIG                                    */}
        {/* ================================================================= */}
        {activeTab === 'cloud' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Firebase Config Card */}
            <div className="bg-white border border-amber-200 rounded-3xl p-5 sm:p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-amber-700" />
                  <h3 className="text-base font-black text-slate-900">
                    Cấu Hình Firebase Realtime & Firestore
                  </h3>
                </div>
                {(() => {
                  const fbStatus = stationStore.getFirebaseStatus();
                  const isOk = fbStatus.firestore;
                  return (
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-1 border ${
                      isOk
                        ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                        : 'bg-rose-100 text-rose-700 border-rose-300'
                    }`}>
                      {isOk ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <AlertTriangle className="w-3 h-3 text-rose-600" />}
                      {isOk ? 'Firestore Sẵn Sàng' : 'Cần Mở Rules'}
                    </span>
                  );
                })()}
              </div>
              <p className="text-xs text-slate-600 mb-4">
                Đồng bộ realtime 100% dữ liệu thật (lượt thi, ngân hàng đề) trực tiếp lên đám mây Firebase.
              </p>

              {/* Real Status Badges */}
              {(() => {
                const fbStatus = stationStore.getFirebaseStatus();
                return (
                  <div className="grid grid-cols-2 gap-2 mb-4 text-[11px]">
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-500 font-semibold">Cloud Firestore:</span>
                      {fbStatus.firestore ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Hoạt động
                        </span>
                      ) : (
                        <span className="text-rose-600 font-bold flex items-center gap-1" title={fbStatus.firestoreError || ''}>
                          <AlertTriangle className="w-3 h-3" /> Bị chặn Rules
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-500 font-semibold">Realtime Database:</span>
                      {fbStatus.realtimeDb ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Hoạt động
                        </span>
                      ) : (
                        <span className="text-rose-600 font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Bị chặn Rules
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}

              <form onSubmit={handleSaveFirebase} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">apiKey</label>
                  <input
                    type="text"
                    value={fbConfig.apiKey || ''}
                    onChange={(e) => setFbConfig({ ...fbConfig, apiKey: e.target.value })}
                    placeholder="AIzaSy..."
                    className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-mono focus:border-yellow-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">projectId</label>
                  <input
                    type="text"
                    value={fbConfig.projectId || ''}
                    onChange={(e) => setFbConfig({ ...fbConfig, projectId: e.target.value })}
                    placeholder="cuocdoidauvoibaonglon"
                    className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-mono focus:border-yellow-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">authDomain</label>
                  <input
                    type="text"
                    value={fbConfig.authDomain || ''}
                    onChange={(e) => setFbConfig({ ...fbConfig, authDomain: e.target.value })}
                    placeholder="cuocdoidauvoibaonglon.firebaseapp.com"
                    className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-mono focus:border-yellow-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">appId</label>
                  <input
                    type="text"
                    value={fbConfig.appId || ''}
                    onChange={(e) => setFbConfig({ ...fbConfig, appId: e.target.value })}
                    placeholder="1:725167740196:web:3bcfb5769592dd3cbc8fb1"
                    className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-mono focus:border-yellow-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">databaseURL (Realtime Database)</label>
                  <input
                    type="text"
                    value={fbConfig.databaseURL || ''}
                    onChange={(e) => setFbConfig({ ...fbConfig, databaseURL: e.target.value })}
                    placeholder="https://cuocdoidauvoibaonglon-default-rtdb.firebaseio.com"
                    className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-mono focus:border-yellow-400 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <button
                    type="submit"
                    className="btn-3d-yellow flex-1 py-2.5 rounded-xl text-slate-950 font-black uppercase tracking-wider cursor-pointer"
                  >
                    Lưu & Kết Nối Firebase
                  </button>

                  <button
                    type="button"
                    onClick={handleSyncToCloud}
                    disabled={syncingCloud}
                    className="px-4 py-2.5 bg-amber-100 hover:bg-slate-200 border border-purple-400/40 rounded-xl text-amber-700 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingCloud ? 'animate-spin' : ''}`} />
                    {syncingCloud ? 'Đang Đồng Bộ...' : 'Đồng Bộ Đề Lên Cloud'}
                  </button>
                </div>
              </form>
            </div>

            {/* Cloudinary Config Card */}
            <div className="bg-white border border-amber-200 rounded-3xl p-5 sm:p-6 shadow-2xl">
              <div className="flex items-center gap-2 mb-2">
                <Database className="w-5 h-5 text-sky-700" />
                <h3 className="text-base font-black text-slate-900">
                  Cấu Hình Cloudinary (Lưu Trữ Hình Ảnh)
                </h3>
              </div>
              <p className="text-xs text-slate-600 mb-4">
                Dùng để upload hình ảnh sự kiện, tư liệu bài giảng lên CDN nếu cần mở rộng.
              </p>

              <form onSubmit={handleSaveCloudinary} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Cloud Name</label>
                  <input
                    type="text"
                    value={cloudinaryConfig.cloudName || ''}
                    onChange={(e) => setCloudinaryConfig({ ...cloudinaryConfig, cloudName: e.target.value })}
                    placeholder="fpt-cloud"
                    className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-mono focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Upload Preset (Unsigned)</label>
                  <input
                    type="text"
                    value={cloudinaryConfig.uploadPreset || ''}
                    onChange={(e) => setCloudinaryConfig({ ...cloudinaryConfig, uploadPreset: e.target.value })}
                    placeholder="openday_preset"
                    className="w-full p-2.5 bg-slate-50 border border-amber-200 rounded-xl text-slate-900 font-mono focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-3d-cyan w-full py-2.5 rounded-xl text-slate-950 font-black uppercase tracking-wider mt-3"
                >
                  Lưu Cấu Hình Cloudinary
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
