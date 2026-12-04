import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import WelcomeScreen from './components/WelcomeScreen';
import Round1Game from './components/Round1Game';
import Round2Game from './components/Round2Game';
import VictoryScreen from './components/VictoryScreen';
import LiveLeaderboard from './components/LiveLeaderboard';
import AdminDashboard from './components/AdminDashboard';
import { stationStore } from './services/store';

export default function App() {
  // 'welcome' | 'round1' | 'round2' | 'victory' | 'live' | 'admin'
  const [currentView, setView] = useState('welcome');
  const [teamInfo, setTeamInfo] = useState(null);
  const [round1Result, setRound1Result] = useState(null);
  const [finalResult, setFinalResult] = useState(null);

  // Check URL parameters on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    if (viewParam === 'admin') {
      setView('admin');
    } else if (viewParam === 'live' || viewParam === 'leaderboard') {
      setView('live');
    }
  }, []);

  // Handlers
  const handleStartGame = (info) => {
    setTeamInfo(info);
    // Directly start Round 1 (No room codes / no waiting lobby)
    setView('round1');
  };

  const handleRound1Complete = (r1Data) => {
    setRound1Result(r1Data);
    // If 180s total limit already expired in Round 1, finish station immediately
    if (!r1Data?.round1Passed || (r1Data?.remainingTime ?? 0) <= 0) {
      const totalLimit = stationStore.getSettings().totalTimeLimit || 180;
      const resultPayload = {
        studentName: teamInfo?.studentName || teamInfo?.teamName || 'Thí Sinh FPT',
        school: teamInfo?.school || 'THCS Cần Thơ',
        round1Score: r1Data?.score || 0,
        round1Time: r1Data?.time || totalLimit,
        round1Passed: false,
        round2Score: 0,
        round2Time: 0,
        round2Passed: false,
        totalScore: r1Data?.score || 0,
        totalTime: r1Data?.time || totalLimit,
        isPassed: false
      };
      const saved = stationStore.recordAttempt(resultPayload);
      setFinalResult(saved);
      setView('victory');
      return;
    }
    setView('round2');
  };

  const handleGameFinished = (r2Data) => {
    const totalLimit = stationStore.getSettings().totalTimeLimit || 180;
    const totalScore = (round1Result?.score || 0) + (r2Data?.round2Score || 0);
    const totalTime = (round1Result?.time || 0) + (r2Data?.round2Time || 0);

    // Pass trạm requirement: completed both rounds within 180s total
    const isPassed = Boolean(
      round1Result?.round1Passed &&
      r2Data?.round2Passed &&
      totalTime <= totalLimit
    );

    const resultPayload = {
      studentName: teamInfo?.studentName || teamInfo?.teamName || 'Thí Sinh FPT',
      school: teamInfo?.school || 'THCS Cần Thơ',
      round1Score: round1Result?.score || 0,
      round1Time: round1Result?.time || 0,
      round1Passed: Boolean(round1Result?.round1Passed),
      round2Score: r2Data?.round2Score || 0,
      round2Time: r2Data?.round2Time || 0,
      round2Passed: Boolean(r2Data?.round2Passed),
      totalScore,
      totalTime,
      isPassed
    };

    // Record attempt into local & cloud store
    const saved = stationStore.recordAttempt(resultPayload);
    setFinalResult(saved);
    setView('victory');
  };

  const handlePlayAgain = () => {
    setRound1Result(null);
    setFinalResult(null);
    setView('welcome');
  };

  return (
    <div className="min-h-screen bg-[#fffdf7] text-slate-900 flex flex-col font-sans selection:bg-amber-300 selection:text-slate-950">
      {/* Station Navigation Header */}
      <Header currentView={currentView} setView={setView} />

      {/* Main View Router */}
      <main className="flex-1 flex flex-col">
        {currentView === 'welcome' && (
          <WelcomeScreen 
            onStartGame={handleStartGame} 
            onOpenStaffView={(view) => setView(view)}
          />
        )}

        {currentView === 'round1' && (
          <Round1Game
            teamInfo={teamInfo}
            onRoundComplete={handleRound1Complete}
          />
        )}

        {currentView === 'round2' && (
          <Round2Game
            teamInfo={teamInfo}
            round1Result={round1Result}
            onGameFinished={handleGameFinished}
          />
        )}

        {currentView === 'victory' && (
          <VictoryScreen
            teamInfo={teamInfo}
            finalResult={finalResult}
            onPlayAgain={handlePlayAgain}
          />
        )}

        {currentView === 'live' && (
          <LiveLeaderboard
            onBackToGame={() => setView('welcome')}
          />
        )}

        {currentView === 'admin' && (
          <AdminDashboard
            onBackToGame={() => setView('welcome')}
          />
        )}
      </main>
    </div>
  );
}
