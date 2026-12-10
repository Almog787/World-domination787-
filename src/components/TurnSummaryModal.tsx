import React from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Cpu,
  AlertTriangle,
  Flag,
  ArrowLeft,
  ArrowRight,
  Eye,
  Award,
  Radio,
  Sparkles,
} from 'lucide-react';
import { TurnSummaryReport } from '../types/game';
import { useLanguage } from '../i18n/LanguageContext';
import { formatTurnDate, localizeEngineText } from '../i18n/locale';

interface TurnSummaryModalProps {
  report: TurnSummaryReport;
  nextTurnNumber: number;
  onContinue: () => void;
}

export const TurnSummaryModal: React.FC<TurnSummaryModalProps> = ({
  report,
  nextTurnNumber,
  onContinue,
}) => {
  const { lang, tr } = useLanguage();
  const treasuryDelta = report.treasuryAfter - report.treasuryBefore;
  const stabilityDelta = report.stabilityAfter - report.stabilityBefore;
  const unit = tr('מיל׳ ₪', 'M ILS');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-modalEnter">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-sky-700">
              {tr('דוח שינויים והתפתחויות חודשי', 'Monthly Strategic Briefing')} ·{' '}
              {formatTurnDate(report.turnNumber, lang)}
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {tr(`סיכום חודש ${report.turnNumber}`, `Month ${report.turnNumber} Summary`)}
            </h2>
          </div>
          {report.territoriesConqueredThisTurn.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold">
              <Flag className="w-4 h-4" />
              <span>
                {tr('נכבש:', 'Secured:')}{' '}
                {report.territoriesConqueredThisTurn
                  .map((n) => localizeEngineText(n, lang))
                  .join(', ')}
              </span>
            </div>
          )}
        </div>

        {/* Metrics & Advisory Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* 3-line AMAN Advisory at Top */}
          {report.amanAdvisory && report.amanAdvisory.length > 0 && (
            <div className="bg-slate-900 text-slate-100 rounded-xl p-3.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-sky-300 tabular-nums">
                <span className="flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" />
                  {tr('דוח אמ״ן תמציתי', 'Military Intelligence Brief')}
                </span>
                <span>
                  {tr(
                    `שליטה אזורית: ${report.regionalControlPct ?? 0}% · שעון איום: ${report.strategicThreatClock ?? 10}%`,
                    `Regional Control: ${report.regionalControlPct ?? 0}% · Threat Clock: ${report.strategicThreatClock ?? 10}%`
                  )}
                </span>
              </div>
              <ul className="space-y-1 text-xs text-slate-200 leading-relaxed">
                {report.amanAdvisory.map((line, i) => (
                  <li key={i}>• {localizeEngineText(line, lang)}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-500 mb-1">
                {tr('קופת המדינה', 'Treasury Balance')}
              </div>
              <div
                className={`text-base font-extrabold ${
                  report.treasuryAfter < 0 ? 'text-rose-700' : 'text-slate-900'
                }`}
              >
                {report.treasuryAfter} {unit}
              </div>
              <div
                className={`text-xs font-bold mt-0.5 ${
                  treasuryDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {tr('שינוי:', 'Change:')} {treasuryDelta >= 0 ? '+' : ''}
                {treasuryDelta} ({tr('מ-', 'from ')}
                {report.treasuryBefore})
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-500 mb-1">
                {tr('הכנסה חודשית מול תחזוקה', 'Revenue vs. Upkeep')}
              </div>
              <div className="text-sm font-bold text-emerald-700">
                +{report.incomeEarned} {unit}
              </div>
              <div className="text-xs font-bold text-rose-700 mt-0.5">
                -{report.upkeepPaid} {tr('תחזוקה', 'upkeep')}
                {(report.overdraftSurcharge ?? 0) > 0
                  ? ` · -${report.overdraftSurcharge} ${tr('חריגת חימוש', 'overdraft')}`
                  : ''}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-500 mb-1">
                {tr('חוסן ויציבות העורף', 'Home-Front Resilience')}
              </div>
              <div className="text-base font-extrabold text-sky-700">{report.stabilityAfter}%</div>
              <div
                className={`text-xs font-bold mt-0.5 ${
                  stabilityDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {stabilityDelta >= 0 ? '+' : ''}
                {stabilityDelta}% {tr('מחודש קודם', 'vs. last month')}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-500 mb-1">
                {tr('מחקר ויירוטים', 'R&D & Interceptions')}
              </div>
              <div className="text-sm font-bold text-amber-700">
                +{report.researchGained} {tr('נק׳ מו״פ', 'RP')}
              </div>
              <div className="text-xs font-bold text-emerald-700 mt-0.5">
                {report.attacksBlockedByDefense} {tr('תקיפות נבלמו', 'strikes blocked')}
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 col-span-2 sm:col-span-1">
              <div className="flex items-center gap-1 text-[11px] text-amber-800 font-bold mb-1">
                <Award className="w-3.5 h-3.5" />
                <span>{tr('ניקוד ודירוג', 'Score & Rating')}</span>
              </div>
              <div className="text-base font-extrabold text-slate-900">
                {report.scoreAfter ?? 0}{' '}
                {report.creditRating ? (
                  <span className="text-xs font-mono text-sky-700">({report.creditRating})</span>
                ) : null}
              </div>
              <div className="flex items-center justify-between text-xs font-bold mt-0.5">
                <span className={(report.scoreDelta ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                  {(report.scoreDelta ?? 0) >= 0 ? '+' : ''}
                  {report.scoreDelta ?? 0}
                </span>
                {report.legitimacyAfter !== undefined && (
                  <span className="text-slate-600">
                    {tr('לגיטימציה:', 'Legitimacy:')} {report.legitimacyAfter}%
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Telegraphed Next-Turn Intelligence */}
          {report.telegraphedIntents && report.telegraphedIntents.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-1.5">
              <div className="text-xs font-bold text-amber-900">
                {tr(
                  `מודיעין מקדים לתור הבא (${report.telegraphedIntents.length} איתותים)`,
                  `Next-Month Early Intelligence (${report.telegraphedIntents.length} signals)`
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {report.telegraphedIntents.slice(0, 4).map((intent) => (
                  <div
                    key={intent.nationId}
                    className="bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-800"
                  >
                    {localizeEngineText(intent.summaryHe, lang)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Combined Arms Synergies & Dynamic Balance Notices */}
          {((report.activeSynergies && report.activeSynergies.length > 0) ||
            (report.balanceNotices && report.balanceNotices.length > 0)) && (
            <div className="space-y-2">
              {report.activeSynergies && report.activeSynergies.length > 0 && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {tr('סינרגיות מבצעיות:', 'Combined Arms Synergies:')}{' '}
                    {report.activeSynergies.map((s) => localizeEngineText(s, lang)).join(' · ')}
                  </span>
                </div>
              )}
              {report.balanceNotices &&
                report.balanceNotices.map((notice, idx) => (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-xl border text-xs font-medium ${
                      notice.type === 'warning'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : notice.type === 'synergy'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-sky-50 border-sky-200 text-sky-900'
                    }`}
                  >
                    {localizeEngineText(notice.messageHe, lang)}
                  </div>
                ))}
            </div>
          )}

          {report.completedTechNameHe && (
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-300">
              <Cpu className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-amber-800">
                  {tr('פריצת דרך טכנולוגית הושלמה', 'Technological Breakthrough Completed')}
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {localizeEngineText(report.completedTechNameHe, lang)}
                </div>
              </div>
            </div>
          )}

          {/* Detailed Chronological Turn Events */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-800">
              {tr(
                `פירוט אירועים ושינויים החודש (${report.events.length})`,
                `Monthly Events & Log (${report.events.length})`
              )}
            </h3>
            <div className="space-y-2">
              {report.events.map((ev) => {
                const icon =
                  ev.impactTone === 'negative' ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : ev.category === 'DEFENSE' ? (
                    <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  ) : ev.category === 'INTEL' ? (
                    <Eye className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                  ) : ev.category === 'ECONOMY' ? (
                    <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : ev.category === 'RESEARCH' ? (
                    <Cpu className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  );

                return (
                  <div
                    key={ev.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border ${
                      ev.impactTone === 'negative'
                        ? 'bg-rose-50/70 border-rose-200'
                        : ev.impactTone === 'positive'
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-white border-slate-200'
                    }`}
                  >
                    {icon}
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900">
                        {localizeEngineText(ev.titleHe, lang)}
                      </div>
                      <div className="text-xs text-slate-600 leading-relaxed mt-0.5">
                        {localizeEngineText(ev.detailHe, lang)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
          <span className="text-xs text-slate-600 font-medium">
            {tr(
              'תקציב המדינה, מלאי החימוש, צמיחת ה-S-Curve והמחקר עודכנו לחודש החדש',
              'Treasury, munitions stockpile, S-Curve growth, and R&D updated for the new month'
            )}
          </span>
          <button
            type="button"
            onClick={onContinue}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer shadow-sm shrink-0"
          >
            <span>
              {tr(`המשך לחודש ${nextTurnNumber}`, `Proceed to Month ${nextTurnNumber}`)}
            </span>
            {lang === 'en' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
