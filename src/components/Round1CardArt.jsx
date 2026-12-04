import React from 'react';

/**
 * Crisp inline SVG illustrations for every Round 1 card (Event, Character, Time, Location)
 * so every card displays an instant, zero-latency visual illustration.
 */
export default function Round1CardArt({ type, questionId, label, customImageUrl, size = 'deck' }) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const heightClass = size === 'slot' ? 'h-20 sm:h-24' : 'h-24 sm:h-28';

  if (customImageUrl && type === 'event') {
    return (
      <img
        src={customImageUrl}
        alt={label || 'Tư liệu lịch sử'}
        className={`w-full ${heightClass} object-contain rounded-xl border border-slate-200 bg-white p-0.5 shadow-xs`}
        onError={(e) => { e.target.style.display = 'none'; }}
      />
    );
  }

  // Use crisp vector calendar artwork for time cards (infinite sharpness at any DPI)
  if (type === 'time') {
    return (
      <div className={`${size === 'slot' ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-20 h-20 sm:w-24 sm:h-24'} mx-auto rounded-2xl bg-[#fffbeb] border-2 border-amber-300 flex flex-col overflow-hidden shadow-xs`}>
        <div className="h-4 sm:h-5 bg-gradient-to-r from-rose-500 to-orange-500 flex items-center justify-around px-2.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-white shadow-xs" />
          <span className="w-1.5 h-1.5 rounded-full bg-white shadow-xs" />
          <span className="w-1.5 h-1.5 rounded-full bg-white shadow-xs" />
        </div>
        <div className="flex-1 flex items-center justify-center p-1.5">
          <svg viewBox="0 0 48 36" className="w-12 h-9 sm:w-14 sm:h-10" fill="none">
            <rect x="3" y="2" width="42" height="32" rx="5" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
            <line x1="10" y1="11" x2="38" y2="11" stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="14" cy="19" r="2.5" fill="#dc2626" />
            <circle cx="24" cy="19" r="2.5" fill="#d97706" />
            <circle cx="34" cy="19" r="2.5" fill="#d97706" />
            <circle cx="14" cy="27" r="2.5" fill="#d97706" />
            <circle cx="24" cy="27" r="2.5" fill="#d97706" />
            <circle cx="34" cy="27" r="2.5" fill="#dc2626" />
          </svg>
        </div>
      </div>
    );
  }

  // Use real high-res card images stored in public/assets/cards/ for r1_q1 .. r1_q10
  const hasRealAsset = !imgFailed && /^r1_q([1-9]|10)$/.test(questionId || '');
  if (hasRealAsset) {
    const prefixMap = {
      event: 'event',
      character: 'char',
      location: 'loc'
    };
    const prefix = prefixMap[type] || 'event';
    return (
      <img
        src={`/assets/cards/${prefix}_${questionId}.jpg?v=3`}
        alt={label || 'Hình minh họa thẻ'}
        className={`w-full ${heightClass} object-contain rounded-xl border border-slate-200/80 shadow-xs bg-[#fffdf9] p-0.5`}
        loading="lazy"
        onError={() => setImgFailed(true)}
      />
    );
  }

  if (type === 'time') {
    return (
      <div className="w-11 h-11 sm:w-12 sm:h-12 mx-auto rounded-xl bg-amber-50 border-2 border-amber-300 flex flex-col overflow-hidden shadow-xs">
        <div className="h-3 bg-rose-500 flex items-center justify-around px-1.5">
          <span className="w-1 h-1 rounded-full bg-white" />
          <span className="w-1 h-1 rounded-full bg-white" />
        </div>
        <div className="flex-1 flex items-center justify-center px-1">
          <svg viewBox="0 0 32 24" className="w-7 h-5 text-amber-800" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="2" width="26" height="20" rx="3" fill="#fef3c7" stroke="#d97706" />
            <line x1="8" y1="8" x2="24" y2="8" stroke="#d97706" strokeWidth="2" />
            <circle cx="11" cy="14" r="1.5" fill="#dc2626" stroke="none" />
            <circle cx="16" cy="14" r="1.5" fill="#d97706" stroke="none" />
            <circle cx="21" cy="14" r="1.5" fill="#d97706" stroke="none" />
          </svg>
        </div>
      </div>
    );
  }

  if (type === 'location') {
    const isRiver = ['r1_q2', 'r1_q4'].includes(questionId);
    const isTower = questionId === 'r1_q10';
    const isTunnel = questionId === 'r1_q8';
    const isPort = questionId === 'r1_q11';

    if (isRiver) {
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-sky-100 border border-sky-200">
          <path d="M0 24 Q16 18 32 24 T64 24 L64 40 L0 40 Z" fill="#38bdf8" />
          <path d="M0 30 Q16 26 32 30 T64 30 L64 40 L0 40 Z" fill="#0284c7" opacity="0.6" />
          <path d="M14 26 L18 12 L22 26 Z" fill="#b45309" />
          <path d="M28 25 L32 10 L36 25 Z" fill="#92400e" />
          <path d="M44 26 L48 13 L52 26 Z" fill="#b45309" />
          <circle cx="52" cy="8" r="4" fill="#fbbf24" />
        </svg>
      );
    }

    if (isTower) {
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-rose-50 border border-rose-200">
          <rect x="0" y="34" width="64" height="6" fill="#fda4af" opacity="0.4" />
          <path d="M32 4 L27 20 L22 34 L27 34 L29 27 L35 27 L37 34 L42 34 L37 20 Z" fill="#475569" />
          <path d="M29 24 Q32 20 35 24" fill="#fff1f2" />
          <line x1="32" y1="1" x2="32" y2="5" stroke="#475569" strokeWidth="1.5" />
        </svg>
      );
    }

    if (isTunnel) {
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-amber-50 border border-amber-200">
          <path d="M4 34 Q20 14 36 22 Q50 14 60 34 Z" fill="#a16207" opacity="0.7" />
          <path d="M18 34 Q32 18 46 34 Z" fill="#78350f" />
          <rect x="27" y="25" width="10" height="9" rx="4" fill="#1e293b" />
          <line x1="32" y1="12" x2="32" y2="23" stroke="#7f1d1d" strokeWidth="1.5" />
          <polygon points="32,12 42,15 32,18" fill="#ef4444" />
        </svg>
      );
    }

    if (isPort) {
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-cyan-50 border border-cyan-200">
          <rect x="0" y="28" width="64" height="12" fill="#0ea5e9" opacity="0.5" />
          <rect x="16" y="12" width="32" height="16" rx="2" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
          <polygon points="12,12 32,4 52,12" fill="#dc2626" />
          <rect x="28" y="18" width="8" height="10" fill="#92400e" />
        </svg>
      );
    }

    // Default Traditional Citadel / Palace / Monument
    return (
      <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-amber-50 border border-amber-200">
        <rect x="6" y="32" width="52" height="5" rx="1" fill="#d97706" opacity="0.4" />
        <rect x="14" y="18" width="36" height="14" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
        <polygon points="10,18 32,7 54,18" fill="#dc2626" />
        <polygon points="18,12 32,4 46,12" fill="#b91c1c" />
        <rect x="28" y="22" width="8" height="10" rx="3" fill="#78350f" />
        <rect x="18" y="22" width="5" height="6" fill="#92400e" />
        <rect x="41" y="22" width="5" height="6" fill="#92400e" />
      </svg>
    );
  }

  if (type === 'character') {
    const isTwin = questionId === 'r1_q1';
    const isPeople = questionId === 'r1_q10';
    const isModern = ['r1_q7', 'r1_q8', 'r1_q9', 'r1_q11', 'r1_q12'].includes(questionId);

    if (isTwin) {
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-orange-50 border border-orange-200">
          <circle cx="22" cy="14" r="6" fill="#fed7aa" stroke="#9a3412" strokeWidth="1.2" />
          <path d="M12 36 Q22 22 32 36" fill="#ef4444" />
          <circle cx="42" cy="14" r="6" fill="#fed7aa" stroke="#9a3412" strokeWidth="1.2" />
          <path d="M32 36 Q42 22 52 36" fill="#f97316" />
          <circle cx="22" cy="9" r="2" fill="#fbbf24" />
          <circle cx="42" cy="9" r="2" fill="#fbbf24" />
        </svg>
      );
    }

    if (isPeople) {
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-rose-50 border border-rose-200">
          <circle cx="20" cy="16" r="4.5" fill="#fde68a" />
          <path d="M13 35 Q20 23 27 35" fill="#2563eb" />
          <circle cx="32" cy="14" r="5" fill="#fde68a" />
          <path d="M24 35 Q32 21 40 35" fill="#ef4444" />
          <circle cx="44" cy="16" r="4.5" fill="#fde68a" />
          <path d="M37 35 Q44 23 51 35" fill="#475569" />
        </svg>
      );
    }

    if (isModern) {
      return (
        <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-sky-50 border border-sky-200">
          <circle cx="32" cy="14" r="7" fill="#fde68a" stroke="#78350f" strokeWidth="1.2" />
          <path d="M25 11 Q32 6 39 11" fill="#475569" />
          <path d="M18 36 Q32 22 46 36" fill="#15803d" />
          <polygon points="32,26 33.5,29 30.5,29" fill="#fbbf24" />
        </svg>
      );
    }

    // Heroic King / General Portrait
    return (
      <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-purple-50 border border-purple-200">
        <path d="M24 10 L32 4 L40 10 Z" fill="#f59e0b" />
        <circle cx="32" cy="16" r="6.5" fill="#fde68a" stroke="#92400e" strokeWidth="1.2" />
        <path d="M17 36 Q32 22 47 36" fill="#b91c1c" />
        <path d="M25 25 L32 32 L39 25" fill="#fbbf24" opacity="0.8" />
      </svg>
    );
  }

  // Event illustration
  const isNaval = ['r1_q2', 'r1_q4'].includes(questionId);
  const isFlag = ['r1_q5', 'r1_q7', 'r1_q8', 'r1_q10', 'r1_q12'].includes(questionId);
  const isTank = questionId === 'r1_q9';

  if (isNaval) {
    return (
      <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-emerald-50 border border-emerald-200">
        <path d="M0 28 Q16 24 32 28 T64 28 L64 40 L0 40 Z" fill="#38bdf8" opacity="0.6" />
        <path d="M14 28 L46 28 L42 33 L18 33 Z" fill="#92400e" />
        <line x1="30" y1="10" x2="30" y2="28" stroke="#78350f" strokeWidth="2" />
        <polygon points="30,10 44,22 30,22" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
      </svg>
    );
  }

  if (isTank) {
    return (
      <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-green-50 border border-green-200">
        <rect x="14" y="24" width="36" height="8" rx="4" fill="#14532d" />
        <rect x="20" y="17" width="20" height="7" rx="2" fill="#15803d" />
        <line x1="40" y1="20" x2="54" y2="18" stroke="#166534" strokeWidth="2.5" />
        <line x1="26" y1="7" x2="26" y2="17" stroke="#78350f" strokeWidth="1.5" />
        <rect x="26" y="7" width="12" height="7" fill="#ef4444" />
        <rect x="26" y="10.5" width="12" height="3.5" fill="#38bdf8" />
      </svg>
    );
  }

  if (isFlag) {
    const isFrench = questionId === 'r1_q10';
    return (
      <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-amber-50 border border-amber-200">
        <rect x="0" y="30" width="64" height="10" fill="#d97706" opacity="0.2" />
        <line x1="20" y1="6" x2="20" y2="34" stroke="#475569" strokeWidth="2" />
        {isFrench ? (
          <g>
            <rect x="21" y="7" width="9" height="15" fill="#2563eb" />
            <rect x="30" y="7" width="9" height="15" fill="#ffffff" />
            <rect x="39" y="7" width="9" height="15" fill="#ef4444" />
          </g>
        ) : (
          <g>
            <rect x="21" y="7" width="26" height="16" rx="1" fill="#dc2626" />
            <polygon points="34,10 35.5,14 39.5,14 36.2,16.5 37.5,20.5 34,18 30.5,20.5 31.8,16.5 28.5,14 32.5,14" fill="#fbbf24" />
          </g>
        )}
      </svg>
    );
  }

  // Default Battle / Horse / Uprising Banner
  return (
    <svg viewBox="0 0 64 40" className="w-14 h-9 sm:w-16 sm:h-10 mx-auto rounded-lg bg-orange-50 border border-orange-200">
      <line x1="18" y1="32" x2="46" y2="8" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="46" y1="32" x2="18" y2="8" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="20" r="7" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
      <polygon points="32,15 34,20 32,25 30,20" fill="#dc2626" />
    </svg>
  );
}
