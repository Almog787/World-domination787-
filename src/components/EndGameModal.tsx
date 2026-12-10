import React from 'react';
import { Trophy, AlertOctagon, RotateCcw, Download } from 'lucide-react';
import { GameSnapshot } from '../types/game';
import { INITIAL_TECH_TREE } from '../data/middleEastData';
import { computeDerivedStats, exportPhase2SeedJson } from '../engine/gameEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { getRankTitle, localizeEngineText } from '../i18n/locale';

interface EndGameModalProps {
  snapshot: GameSnapshot;
  onRestart: () => void;
}

export const EndGameModal: React.FC<EndGameModalProps> = ({ snapshot, onRestart }) => {
  const { lang, tr } = useLanguage();
  const isVictory = snapshot.gameState === 'VICTORY';
  const controlledCount = snapshot.nations.filter(
    (n) => n.id === 'israel' || n.relation === 'CONQUERED'
  ).length;
  const stats = computeDerivedStats(
    snapshot.israel,
    snapshot.nations,
    snapshot.turnNumber,
    snapshot.difficulty
  );

  const chronological = [...snapshot.turnHistory].reverse();
  const maxScore = Math.max(1000, ...chronological.map((r) => r.scoreAfter));

  const buildPolyline = (values: number[], maxVal: number, minVal = 0): string => {
    if (values.length === 0) return '';
    const w = 360;
    const h = 92;
    const span = Math.max(1, maxVal - minVal);
    return values
      .map((val, idx) => {
        const x = values.length === 1 ? w / 2 : (idx / (values.length - 1)) * w;
        const clamped = Math.max(minVal, Math.min(maxVal, val));
        const y = h - ((clamped - minVal) / span) * (h - 14) - 7;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const handleDownloadPhase2Seed = () => {
    const json = exportPhase2SeedJson(snapshot);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'phase2_seed.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const rankDisplay = getRankTitle(stats.score.rankTitleHe, lang);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xl text-center animate-modalEnter max-h-[92vh] overflow-y-auto">
        <div
          className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center ${
            isVictory ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'
          }`}
        >
          {isVictory ? <Trophy className="w-8 h-8" /> : <AlertOctagon className="w-8 h-8" />}
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
          {isVictory
            ? tr(
                'שלב 1 הושלם: יציבות ושליטה מלאה במזרח התיכון!',
                'Stage 1 Complete: Regional Stability & Leadership Secured!'
              )
            : snapshot.defeatReasonCode === 'sovereign_bankruptcy'
              ? tr('המערכה נבלמה — חדלות פירעון תקציבית', 'Campaign Halted — Sovereign Insolvency')
              : snapshot.defeatReasonCode === 'adversary_strategic_breakout'
                ? tr(
                    'המערכה נבלמה — פריצת איום אסטרטגי אזורי',
                    'Campaign Halted — Adversary Strategic Breakout'
                  )
                : tr('המערכה נבלמה — קריסת חוסן העורף', 'Campaign Halted — Home-Front Collapse')}
        </h2>

        <p className="text-sm text-slate-600 leading-relaxed mb-5">
          {isVictory
            ? snapshot.victoryReasonHe
              ? localizeEngineText(snapshot.victoryReasonHe, lang)
              : tr(
                  `מדינת ישראל איחדה והבטיחה את זירת המזרח התיכון בדירוג "${rankDisplay}". הדרך למערכה העולמית פתוחה!`,
                  `Israel secured regional stability across the Middle East with "${rankDisplay}" rank. The Phase 2 global campaign is unlocked!`
                )
            : snapshot.defeatReasonHe
              ? localizeEngineText(snapshot.defeatReasonHe, lang)
              : tr(
                  'חוסן העורף ויציבות המדינה הגיעו לנקודת שבירה. ארגן מחדש את מערכי ההגנה והכלכלה ונסה שוב.',
                  'Home-front resilience and fiscal stability reached a critical threshold. Reorganize defense and economic priorities and try again.'
                )}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5 tabular-nums">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">
              {tr('חודשים ששוחקו', 'Months Played')}
            </div>
            <div className="text-base font-bold text-slate-900">{snapshot.turnNumber}</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">
              {tr('טריטוריות בשליטה', 'Territories Controlled')}
            </div>
            <div className="text-base font-bold text-sky-700">
              {controlledCount}/{snapshot.nations.length}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">
              {tr('טכנולוגיות שפותחו', 'Technologies Unlocked')}
            </div>
            <div className="text-base font-bold text-amber-700">
              {snapshot.israel.unlockedTechIds.length}/{INITIAL_TECH_TREE.length}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] text-slate-500">
              {tr('ניקוד לאומי סופי', 'Final National Score')}
            </div>
            <div className="text-base font-bold text-emerald-700">{stats.score.totalScore}</div>
          </div>
        </div>

        {/* Pure Inline SVG Multi-Metric Campaign Trajectory Chart */}
        {chronological.length >= 2 && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-6 text-start">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-800 mb-2">
              <span>
                {tr(
                  `גרף מגמות המערכה (${chronological.length} חודשים)`,
                  `Campaign Trajectory (${chronological.length} months)`
                )}
              </span>
              <div className="flex items-center gap-3 text-[10.5px] font-semibold">
                <span className="flex items-center gap-1 text-emerald-700">
                  <span className="w-2.5 h-0.5 bg-emerald-600 inline-block" />{' '}
                  {tr('ניקוד', 'Score')}
                </span>
                <span className="flex items-center gap-1 text-sky-700">
                  <span className="w-2.5 h-0.5 bg-sky-600 inline-block" />{' '}
                  {tr('חוסן (%)', 'Resilience (%)')}
                </span>
                <span className="flex items-center gap-1 text-rose-700">
                  <span className="w-2.5 h-0.5 bg-rose-600 inline-block" />{' '}
                  {tr('שעון איום (%)', 'Threat Clock (%)')}
                </span>
              </div>
            </div>
            <svg
              viewBox="0 0 360 92"
              className="w-full h-24 bg-white border border-slate-200 rounded-lg"
              aria-label={tr('תרשים היסטוריית מערכה', 'Campaign Trajectory Chart')}
            >
              <line x1="0" y1="23" x2="360" y2="23" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="46" x2="360" y2="46" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="69" x2="360" y2="69" stroke="#f1f5f9" strokeWidth="1" />
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="2.2"
                points={buildPolyline(
                  chronological.map((r) => r.scoreAfter),
                  maxScore
                )}
              />
              <polyline
                fill="none"
                stroke="#0284c7"
                strokeWidth="2"
                points={buildPolyline(
                  chronological.map((r) => r.stabilityAfter),
                  100
                )}
              />
              <polyline
                fill="none"
                stroke="#e11d48"
                strokeWidth="2"
                strokeDasharray="4 3"
                points={buildPolyline(
                  chronological.map((r) => r.strategicThreatClock ?? 10),
                  100
                )}
              />
            </svg>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {isVictory && (
            <button
              type="button"
              onClick={handleDownloadPhase2Seed}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer shadow-md shadow-emerald-600/20"
            >
              <Download className="w-4 h-4" />
              {tr('ייצוא לשלב 2 (phase2_seed.json)', 'Export Phase 2 Seed (phase2_seed.json)')}
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer shadow-md shadow-sky-600/20"
          >
            <RotateCcw className="w-4 h-4" />
            {tr('התחל מערכה חדשה', 'Start New Campaign')}
          </button>
        </div>
      </div>
    </div>
  );
};
