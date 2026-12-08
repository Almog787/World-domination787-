import React from 'react';
import { AlertTriangle, ChevronLeft } from 'lucide-react';
import { CrisisCard } from '../engine/endgameAndCrisis';

interface CrisisModalProps {
  card: CrisisCard;
  onChoose: (optionId: string) => void;
}

export const CrisisModal: React.FC<CrisisModalProps> = ({ card, onChoose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-modalEnter">
        <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-amber-800">אירוע משבר אסטרטגי · הכרעת הנהגה</div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{card.titleHe}</h2>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">{card.summaryHe}</p>

          <div className="space-y-2.5">
            {card.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChoose(opt.id)}
                className="w-full text-right p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-400 transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-sky-800">
                    {opt.labelHe}
                  </span>
                  <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0" />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{opt.descriptionHe}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
