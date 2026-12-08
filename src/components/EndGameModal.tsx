import React from 'react';
import { Trophy, AlertOctagon, RotateCcw } from 'lucide-react';
import { GameSnapshot } from '../types/game';
import { INITIAL_TECH_TREE } from '../data/middleEastData';
import { computeDerivedStats } from '../engine/gameEngine';

interface EndGameModalProps {
  snapshot: GameSnapshot;
  onRestart: () => void;
}

export const EndGameModal: React.FC<EndGameModalProps> = ({ snapshot, onRestart }) => {
  const isVictory = snapshot.gameState === 'VICTORY';
  const controlledCount = snapshot.nations.filter(
    (n) => n.id === 'israel' || n.relation === 'CONQUERED'
  ).length;
  const stats = computeDerivedStats(snapshot.israel, snapshot.nations);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xl text-center animate-modalEnter">
        <div
          className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center ${
            isVictory ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'
          }`}
        >
          {isVictory ? <Trophy className="w-8 h-8" /> : <AlertOctagon className="w-8 h-8" />}
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
          {isVictory
            ? 'שלב 1 הושלם: שליטה מלאה במזרח התיכון!'
            : snapshot.defeatReasonCode === 'sovereign_bankruptcy'
              ? 'המערכה נבלמה — חדלות פירעון תקציבית'
              : snapshot.defeatReasonCode === 'adversary_strategic_breakout'
                ? 'המערכה נבלמה — פריצת איום אסטרטגי אזורי'
                : 'המערכה נבלמה — קריסת חוסן העורף'}
        </h2>

        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          {isVictory
            ? snapshot.victoryReasonHe ||
              `מדינת ישראל איחדה והבטיחה את כל זירת המזרח התיכון בדירוג "${stats.score.rankTitleHe}". הדרך למערכה העולמית פתוחה!`
            : snapshot.defeatReasonHe ||
              'חוסן העורף ויציבות המדינה הגיעו לנקודת שבירה בעקבות מתקפות מתמשכות. ארגן מחדש את מערך ההגנה והתקיפה ונסה שוב.'}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-7 tabular-nums">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">חודשים ששוחקו</div>
            <div className="text-base font-bold text-slate-900">{snapshot.turnNumber}</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">טריטוריות בשליטה</div>
            <div className="text-base font-bold text-sky-700">
              {controlledCount}/{snapshot.nations.length}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">טכנולוגיות שפותחו</div>
            <div className="text-base font-bold text-amber-700">
              {snapshot.israel.unlockedTechIds.length}/{INITIAL_TECH_TREE.length}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">ניקוד לאומי סופי</div>
            <div className="text-base font-bold text-emerald-700">{stats.score.totalScore}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer shadow-md shadow-sky-600/20"
        >
          <RotateCcw className="w-4 h-4" />
          התחל מערכה חדשה
        </button>
      </div>
    </div>
  );
};
