import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Coins,
  Cpu,
  Shield,
  Swords,
  HeartPulse,
  Globe2,
  TrendingUp,
  Volume2,
  VolumeX,
  FileText,
  RotateCcw,
  ChevronLeft,
  Map as MapIcon,
  SlidersHorizontal,
  Award,
  Flame,
  AlertTriangle,
  Download,
} from 'lucide-react';
import {
  AdvisorId,
  AttackType,
  CommandTab,
  DefenseActionType,
  DifficultyLevel,
  DiplomacyActionType,
  EconomicPolicy,
  EspionageActionType,
  GameSnapshot,
} from './types/game';
import {
  ActionFeedback,
  adoptCabinetRecommendation,
  assignGarrisonUnits,
  boostActiveResearch,
  computeDerivedStats,
  createNewGameSnapshot,
  executeAttackOperation,
  executeDefenseOperation,
  executeDiplomacyOperation,
  executeEspionageOperation,
  exportSaveJson,
  formatTurnDateHe,
  importSaveJson,
  investTerritoryStabilization,
  loadGameFromStorage,
  processEndTurn,
  recruitMilitaryUnit,
  resolveCrisisDecision,
  saveGameToStorage,
  selectActiveResearch,
  setEconomicPolicy,
  upgradeEconomyProject,
} from './engine/gameEngine';
import {
  playGameSound,
  setAmbientMuted,
  startAmbientBed,
  stopAmbientBed,
  unlockAudioContext,
} from './utils/soundFx';
import { TitleScreen } from './components/TitleScreen';
import { MiddleEastMap } from './components/MiddleEastMap';
import { CommandPanel } from './components/CommandPanel';
import { TurnSummaryModal } from './components/TurnSummaryModal';
import { EndGameModal } from './components/EndGameModal';
import { CrisisModal } from './components/CrisisModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const SHORTCUT_TABS: CommandTab[] = [
  'MILITARY',
  'DEFENSE',
  'INTEL_CYBER',
  'DIPLOMACY',
  'ECONOMY',
  'RESEARCH',
];

export function App() {
  const [savedOnDisk, setSavedOnDisk] = useState<GameSnapshot | null>(() => loadGameFromStorage());
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [activeTab, setActiveTab] = useState<CommandTab>('MILITARY');
  const [mobilePane, setMobilePane] = useState<'MAP' | 'COMMAND'>('MAP');
  const [showPastSummary, setShowPastSummary] = useState<boolean>(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    id: number;
    message: string;
    ok: boolean;
  } | null>(null);

  useEffect(() => {
    if (snapshot && snapshot.gameState !== 'TITLE_MENU') {
      saveGameToStorage(snapshot);
      setSavedOnDisk(snapshot);
    }
  }, [snapshot]);

  useEffect(() => {
    if (!feedbackBanner) return;
    const timer = window.setTimeout(() => setFeedbackBanner(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedbackBanner]);

  const applyFeedback = useCallback((res: ActionFeedback) => {
    setSnapshot(res.snapshot);
    setFeedbackBanner({ id: Date.now(), message: res.messageHe, ok: res.ok });
    playGameSound(res.soundType, res.snapshot.soundEnabled);
  }, []);

  const handleStartNewGame = useCallback((difficulty: DifficultyLevel) => {
    const fresh = createNewGameSnapshot(difficulty, true);
    setSnapshot(fresh);
    setActiveTab('MILITARY');
    setFeedbackBanner({
      id: Date.now(),
      message: 'מערכה חדשה יצאה לדרך! בחר יעד במפה או פתח בפיתוח הכלכלה וההגנה.',
      ok: true,
    });
    void unlockAudioContext().then(() => {
      playGameSound('turn', true);
      startAmbientBed(true);
    });
  }, []);

  const handleContinueGame = useCallback(() => {
    const loaded = loadGameFromStorage();
    if (loaded) {
      setSnapshot(loaded);
      void unlockAudioContext().then(() => {
        playGameSound('click', loaded.soundEnabled);
        if (loaded.soundEnabled) startAmbientBed(true);
      });
    }
  }, []);

  const handleImportSaveFile = useCallback((rawJson: string) => {
    const imported = importSaveJson(rawJson);
    if (!imported) {
      setFeedbackBanner({
        id: Date.now(),
        message: 'קובץ השמירה אינו תקין או פגום ולא ניתן היה לטעון אותו.',
        ok: false,
      });
      return;
    }
    const playable: GameSnapshot = {
      ...imported,
      gameState: imported.gameState === 'TITLE_MENU' ? 'PLAYING' : imported.gameState,
    };
    setSnapshot(playable);
    saveGameToStorage(playable);
    setSavedOnDisk(playable);
    setFeedbackBanner({
      id: Date.now(),
      message: `המערכה יובאה בהצלחה (חודש ${playable.turnNumber}).`,
      ok: true,
    });
    void unlockAudioContext().then(() => {
      playGameSound('turn', playable.soundEnabled);
    });
  }, []);

  const handleExportSave = useCallback(() => {
    if (!snapshot) return;
    const json = exportSaveJson(snapshot);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `israel-strategy-turn-${snapshot.turnNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedbackBanner({
      id: Date.now(),
      message: `קובץ גיבוי שמירה לחודש ${snapshot.turnNumber} הורד למכשיר.`,
      ok: true,
    });
  }, [snapshot]);

  const handleSelectNation = useCallback((nationId: string) => {
    setSnapshot((prev) => {
      if (!prev) return prev;
      playGameSound('click', prev.soundEnabled);
      return { ...prev, selectedNationId: nationId };
    });
  }, []);

  const handleEndTurn = useCallback(() => {
    setSnapshot((prev) => {
      if (!prev || prev.gameState !== 'PLAYING') return prev;
      const next = processEndTurn(prev);
      playGameSound(next.gameState === 'VICTORY' ? 'victory' : 'turn', next.soundEnabled);
      return next;
    });
    setShowPastSummary(false);
  }, []);

  const handleContinueFromSummary = useCallback(() => {
    setShowPastSummary(false);
    setSnapshot((prev) => {
      if (!prev) return prev;
      playGameSound('click', prev.soundEnabled);
      if (prev.gameState === 'ROUND_SUMMARY') {
        return { ...prev, gameState: 'PLAYING' };
      }
      return prev;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSnapshot((prev) => {
      if (!prev) return prev;
      const nextSound = !prev.soundEnabled;
      if (nextSound) {
        void unlockAudioContext().then(() => {
          playGameSound('click', true);
          setAmbientMuted(false, true);
        });
      } else {
        setAmbientMuted(true, false);
        stopAmbientBed();
      }
      return { ...prev, soundEnabled: nextSound };
    });
  }, []);

  // Global keyboard shortcuts: 1-6 tabs, M mute, Esc close summary drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (showPastSummary) setShowPastSummary(false);
        return;
      }

      if (!snapshot || snapshot.gameState !== 'PLAYING' || snapshot.activeCrisisCard) {
        return;
      }

      if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        const tab = SHORTCUT_TABS[idx];
        if (tab) {
          setActiveTab(tab);
          setMobilePane('COMMAND');
        }
      } else if (e.code === 'KeyM') {
        handleToggleSound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [snapshot, showPastSummary, handleToggleSound]);

  const stats = useMemo(() => {
    if (!snapshot) return null;
    return computeDerivedStats(
      snapshot.israel,
      snapshot.nations,
      snapshot.turnNumber,
      snapshot.difficulty
    );
  }, [snapshot]);

  if (!snapshot || snapshot.gameState === 'TITLE_MENU') {
    return (
      <>
        <TitleScreen
          hasSavedGame={Boolean(savedOnDisk)}
          savedTurnNumber={savedOnDisk?.turnNumber}
          onStartNewGame={handleStartNewGame}
          onContinueGame={handleContinueGame}
          onImportSaveFile={handleImportSaveFile}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!stats) return null;

  const controlledCount = snapshot.nations.filter(
    (n) => n.id === 'israel' || n.relation === 'CONQUERED'
  ).length;

  return (
    <div className="animate-screenEnter h-[100dvh] w-screen overflow-hidden flex flex-col bg-slate-100 text-slate-900 select-none">
      {/* Top 3-Zone Daylight Command Bar */}
      <header className="shrink-0 bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Zone 1: Identity & Turn */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-700 border border-blue-800 flex items-center justify-center font-extrabold text-white text-sm shadow-xs">
              IL
            </div>
            <div>
              <div className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight whitespace-nowrap">
                מדינת ישראל — פיקוד עליון
              </div>
              <div className="text-xs text-sky-700 font-bold tabular-nums whitespace-nowrap">
                חודש {snapshot.turnNumber} · {formatTurnDateHe(snapshot.turnNumber)}
              </div>
            </div>
          </div>

          {/* Zone 2: National KPIs */}
          <div className="hidden xl:flex items-center gap-3.5 tabular-nums text-xs">
            <div className="flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-emerald-600" />
              <span className="text-slate-500">תקציב:</span>
              <span
                className={`font-bold ${
                  snapshot.israel.treasury < 0 ? 'text-rose-700' : 'text-slate-900'
                }`}
              >
                {snapshot.israel.treasury} מיל׳ ₪
              </span>
              <span
                className={`font-bold ${
                  stats.netIncomePerTurn >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                ({stats.netIncomePerTurn >= 0 ? '+' : ''}
                {stats.netIncomePerTurn})
              </span>
            </div>

            <div className="w-px h-4 bg-slate-200" />

            <div className="flex items-center gap-1.5" title="מלאי חימוש וגיחות חודשי">
              <Flame className="w-4 h-4 text-amber-600" />
              <span className="text-slate-500">חימוש:</span>
              <span
                className={`font-bold ${
                  snapshot.israel.munitionsStock <= 2 ? 'text-rose-700' : 'text-slate-900'
                }`}
              >
                {snapshot.israel.munitionsStock}/{snapshot.israel.munitionsMaxCapacity}
              </span>
            </div>

            <div className="w-px h-4 bg-slate-200" />

            <div className="flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-amber-600" />
              <span className="text-slate-500">מחקר:</span>
              <span className="font-bold text-amber-700">+{stats.researchPerTurn}/חודש</span>
            </div>

            <div className="w-px h-4 bg-slate-200" />

            <div className="flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-rose-600" />
              <span className="text-slate-500">תקיפה:</span>
              <span className="font-bold text-slate-900">{stats.offensePower}</span>
            </div>

            <div className="w-px h-4 bg-slate-200" />

            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-sky-600" />
              <span className="text-slate-500">הגנה:</span>
              <span className="font-bold text-slate-900">
                {stats.defensePower} ({stats.airInterceptChance}%)
              </span>
            </div>

            <div className="w-px h-4 bg-slate-200" />

            <div className="flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4 text-emerald-600" />
              <span className="text-slate-500">חוסן:</span>
              <span
                className={`font-bold ${
                  snapshot.israel.stability >= 60
                    ? 'text-emerald-700'
                    : snapshot.israel.stability >= 35
                      ? 'text-amber-700'
                      : 'text-rose-700'
                }`}
              >
                {snapshot.israel.stability}%
              </span>
            </div>

            <div className="w-px h-4 bg-slate-200" />

            <div className="flex items-center gap-1.5">
              <Globe2 className="w-4 h-4 text-blue-600" />
              <span className="text-slate-500">שליטה:</span>
              <span className="font-bold text-blue-700">
                {controlledCount}/{snapshot.nations.length}
              </span>
            </div>

            <div className="w-px h-4 bg-slate-200" />

            <div
              className="flex items-center gap-1.5"
              title="מדד איום אסטרטגי אזורי (בהגעה ל-100% הציר האזורי משיג יתרון מכריע)"
            >
              <AlertTriangle
                className={`w-4 h-4 ${
                  snapshot.israel.endgameCounters.strategicThreatClock >= 75
                    ? 'text-rose-600'
                    : 'text-amber-600'
                }`}
              />
              <span className="text-slate-500">איום:</span>
              <span
                className={`font-bold ${
                  snapshot.israel.endgameCounters.strategicThreatClock >= 75
                    ? 'text-rose-700'
                    : 'text-slate-800'
                }`}
              >
                {snapshot.israel.endgameCounters.strategicThreatClock}%
              </span>
            </div>

            <div className="w-px h-4 bg-slate-200" />

            <div className="flex items-center gap-1.5" title={stats.score.rankTitleHe}>
              <Award className="w-4 h-4 text-amber-600" />
              <span className="text-slate-500">ניקוד:</span>
              <span className="font-bold text-amber-700">{stats.score.totalScore}</span>
            </div>
          </div>

          {/* Zone 3: Monthly Income, Controls & End Month CTA */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs tabular-nums whitespace-nowrap"
              title="הכנסה חודשית קבועה לקופת המדינה (גדלה בכל חודש, מחקר וכיבוש)"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-slate-600 hidden sm:inline">הכנסה חודשית:</span>
              <span className="font-extrabold text-emerald-700">
                +{stats.totalIncomePerTurn} מיל׳
              </span>
            </div>

            {snapshot.latestTurnSummary && (
              <button
                type="button"
                onClick={() => setShowPastSummary(true)}
                title="צפה בדוח השינויים של החודש האחרון"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-sky-600" />
                <span className="hidden md:inline">דוח חודש</span>
              </button>
            )}

            <PWAInstallButton />

            <button
              type="button"
              onClick={handleExportSave}
              title="ייצוא גיבוי שמירה (.json)"
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              title={snapshot.soundEnabled ? 'השתק צלילים (קיצור: M)' : 'הפעל צלילים (קיצור: M)'}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer shrink-0"
            >
              {snapshot.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSnapshot({ ...snapshot, gameState: 'TITLE_MENU' })}
              title="תפריט ראשי / משחק חדש"
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleEndTurn}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs sm:text-sm cursor-pointer shadow-sm whitespace-nowrap shrink-0"
            >
              <span>סיים חודש</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compact KPI Bar for small/medium viewports */}
        <div className="flex xl:hidden items-center gap-3 overflow-x-auto no-scrollbar pt-2 mt-2 border-t border-slate-200 text-[11px] tabular-nums">
          <span
            className={`shrink-0 font-bold ${
              snapshot.israel.treasury < 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            קופה: {snapshot.israel.treasury} ({stats.netIncomePerTurn >= 0 ? '+' : ''}
            {stats.netIncomePerTurn})
          </span>
          <span
            className={`shrink-0 font-semibold ${
              snapshot.israel.munitionsStock <= 2 ? 'text-rose-700' : 'text-amber-700'
            }`}
          >
            חימוש: {snapshot.israel.munitionsStock}/{snapshot.israel.munitionsMaxCapacity}
          </span>
          <span className="shrink-0 text-amber-700 font-semibold">
            מו״פ: +{stats.researchPerTurn}/חודש
          </span>
          <span className="shrink-0 text-rose-700 font-semibold">תקיפה: {stats.offensePower}</span>
          <span className="shrink-0 text-sky-700 font-semibold">
            הגנה: {stats.defensePower} ({stats.airInterceptChance}%)
          </span>
          <span className="shrink-0 text-emerald-700 font-semibold">
            חוסן: {snapshot.israel.stability}%
          </span>
          <span className="shrink-0 text-blue-700 font-semibold">
            שליטה: {controlledCount}/{snapshot.nations.length}
          </span>
          <span
            className={`shrink-0 font-semibold ${
              snapshot.israel.endgameCounters.strategicThreatClock >= 75
                ? 'text-rose-700'
                : 'text-slate-700'
            }`}
          >
            איום: {snapshot.israel.endgameCounters.strategicThreatClock}%
          </span>
          <span className="shrink-0 text-amber-700 font-semibold">
            ניקוד: {stats.score.totalScore}
          </span>
        </div>
      </header>

      {/* Live Action Feedback Strip */}
      {feedbackBanner && (
        <div
          key={feedbackBanner.id}
          className={`animate-toastSlide shrink-0 px-4 py-1.5 text-xs font-semibold border-b flex items-center justify-between ${
            feedbackBanner.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{feedbackBanner.message}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-slate-500 hover:text-slate-900 px-1.5 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Mobile Pane Toggle */}
      <div className="grid grid-cols-2 lg:hidden shrink-0 bg-white border-b border-slate-200">
        <button
          type="button"
          onClick={() => setMobilePane('MAP')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold border-b-2 cursor-pointer ${
            mobilePane === 'MAP'
              ? 'border-sky-600 text-sky-700 bg-sky-50/40'
              : 'border-transparent text-slate-600'
          }`}
        >
          <MapIcon className="w-4 h-4" />
          מפה אסטרטגית
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('COMMAND')}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold border-b-2 cursor-pointer ${
            mobilePane === 'COMMAND'
              ? 'border-sky-600 text-sky-700 bg-sky-50/40'
              : 'border-transparent text-slate-600'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          פיקוד ופעולות
        </button>
      </div>

      {/* Main Split Workspace */}
      <main className="flex-1 min-h-0 p-2.5 sm:p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3.5 overflow-hidden">
        <div
          className={`lg:col-span-7 min-h-0 h-full ${
            mobilePane === 'MAP' ? 'block animate-tabSwap lg:animate-none' : 'hidden lg:block'
          }`}
        >
          <MiddleEastMap
            nations={snapshot.nations}
            selectedNationId={snapshot.selectedNationId}
            airDefenseLevel={snapshot.israel.airDefenseLevel}
            mapArcFlows={snapshot.mapArcFlows}
            telegraphedIntents={snapshot.telegraphedIntents}
            onSelectNation={handleSelectNation}
            onQuickTabJump={(tab) => {
              setActiveTab(tab);
              setMobilePane('COMMAND');
            }}
          />
        </div>

        <div
          className={`lg:col-span-5 min-h-0 h-full ${
            mobilePane === 'COMMAND' ? 'block animate-tabSwap lg:animate-none' : 'hidden lg:block'
          }`}
        >
          <CommandPanel
            snapshot={snapshot}
            stats={stats}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            onSelectNation={handleSelectNation}
            onAttack={(targetId, attackType: AttackType) =>
              applyFeedback(executeAttackOperation(snapshot, targetId, attackType))
            }
            onDefense={(action: DefenseActionType) =>
              applyFeedback(executeDefenseOperation(snapshot, action))
            }
            onEspionage={(targetId, action: EspionageActionType) =>
              applyFeedback(executeEspionageOperation(snapshot, targetId, action))
            }
            onRecruit={(unit) => applyFeedback(recruitMilitaryUnit(snapshot, unit))}
            onDiplomacy={(targetId, action: DiplomacyActionType) =>
              applyFeedback(executeDiplomacyOperation(snapshot, targetId, action))
            }
            onChangePolicy={(policy: EconomicPolicy) =>
              applyFeedback(setEconomicPolicy(snapshot, policy))
            }
            onUpgradeEconomy={(projectId) =>
              applyFeedback(upgradeEconomyProject(snapshot, projectId))
            }
            onSelectResearch={(techId) =>
              applyFeedback(selectActiveResearch(snapshot, techId))
            }
            onBoostResearch={() => applyFeedback(boostActiveResearch(snapshot))}
            onAssignGarrison={(territoryId, delta) =>
              applyFeedback(assignGarrisonUnits(snapshot, territoryId, delta))
            }
            onInvestStabilization={(territoryId) =>
              applyFeedback(investTerritoryStabilization(snapshot, territoryId))
            }
            onAdoptAdvisor={(advisorId: AdvisorId) =>
              applyFeedback(adoptCabinetRecommendation(snapshot, advisorId))
            }
          />
        </div>
      </main>

      {/* Strategic Crisis / Storylet Decision Modal */}
      {snapshot.gameState === 'PLAYING' && snapshot.activeCrisisCard && (
        <CrisisModal
          card={snapshot.activeCrisisCard}
          onChoose={(optionId) => applyFeedback(resolveCrisisDecision(snapshot, optionId))}
        />
      )}

      {/* Per-Turn Changes Summary Modal */}
      {(snapshot.gameState === 'ROUND_SUMMARY' || showPastSummary) && snapshot.latestTurnSummary && (
        <TurnSummaryModal
          report={snapshot.latestTurnSummary}
          nextTurnNumber={snapshot.turnNumber}
          onContinue={handleContinueFromSummary}
        />
      )}

      {/* Victory / Game Over Modal */}
      {(snapshot.gameState === 'VICTORY' || snapshot.gameState === 'GAME_OVER') && (
        <EndGameModal
          snapshot={snapshot}
          onRestart={() => setSnapshot({ ...snapshot, gameState: 'TITLE_MENU' })}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}

export default App;
