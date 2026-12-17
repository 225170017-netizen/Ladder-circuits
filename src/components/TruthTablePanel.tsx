import React from 'react';
import type { DacSimulationResult } from '../utils/r2rSimulation';

interface TruthTablePanelProps {
  sim: DacSimulationResult;
  observedValues: Record<number, string>;
  onObservedChange: (code: number, value: string) => void;
  onClearObserved: () => void;
  onSelectCode: (code: number) => void;
}

export const TruthTablePanel: React.FC<TruthTablePanelProps> = ({
  sim,
  observedValues,
  onObservedChange,
  onClearObserved,
  onSelectCode,
}) => {
  const { truthTable, decimalCode, mode, useCustomWeighted } = sim;

  return (
    <section
      id="truth-table"
      className="rounded-xl border border-slate-800 bg-[#111827] p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Experiment 2 · Truth Table ({mode === 'weighted' ? 'Weighted Network' : 'R-2R Ladder'})
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Click any row to set inputs D C B A. Optionally enter your lab multimeter readings in the Analog O/P column.
          </p>
        </div>

        <button
          type="button"
          onClick={onClearObserved}
          className="rounded border border-slate-700 bg-[#0B111E] hover:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          Clear Lab Readings
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-center border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-medium">
              <th rowSpan={2} className="py-2 px-2 border-r border-slate-800/70">
                S. No
              </th>
              <th colSpan={4} className="py-1.5 px-2 border-r border-slate-800/70">
                Digital Input
              </th>
              <th rowSpan={2} className="py-2 px-3 border-r border-slate-800/70">
                Decimal
              </th>
              <th rowSpan={2} className="py-2 px-3 border-r border-slate-800/70">
                {mode === 'weighted' && useCustomWeighted
                  ? 'Calculated Ideal |V|'
                  : 'Calculated Value |V|'}
              </th>
              <th rowSpan={2} className="py-2 px-3 border-r border-slate-800/70">
                Simulated V<sub>out</sub>
              </th>
              <th rowSpan={2} className="py-2 px-3">
                Analog O/P (Lab V)
              </th>
            </tr>
            <tr className="border-b border-slate-800 text-slate-300 font-mono text-[11px]">
              <th className="py-1 px-2">D</th>
              <th className="py-1 px-2">C</th>
              <th className="py-1 px-2">B</th>
              <th className="py-1 px-2 border-r border-slate-800/70">A</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
            {truthTable.map((row) => {
              const isActive = row.code === decimalCode;
              return (
                <tr
                  key={row.code}
                  onClick={() => onSelectCode(row.code)}
                  className={`cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-sky-400/15 text-slate-50'
                      : 'hover:bg-slate-800/40 text-slate-300'
                  }`}
                >
                  <td className="py-1.5 px-2 border-r border-slate-800/50 text-slate-400">
                    {row.sNo}
                  </td>
                  <td className={`py-1.5 px-2 ${row.d ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                    {row.d}
                  </td>
                  <td className={`py-1.5 px-2 ${row.c ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                    {row.c}
                  </td>
                  <td className={`py-1.5 px-2 ${row.b ? 'text-emerald-400 font-semibold' : 'text-slate-500'}`}>
                    {row.b}
                  </td>
                  <td
                    className={`py-1.5 px-2 border-r border-slate-800/50 ${
                      row.a ? 'text-emerald-400 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {row.a}
                  </td>
                  <td className="py-1.5 px-3 border-r border-slate-800/50 font-semibold">
                    {row.code}
                  </td>
                  <td className="py-1.5 px-3 border-r border-slate-800/50 text-slate-200">
                    {Math.abs(row.vOutIdeal).toFixed(3)} V
                  </td>
                  <td className="py-1.5 px-3 border-r border-slate-800/50 text-sky-400 font-semibold">
                    {row.vOutActual.toFixed(3)} V
                  </td>
                  <td
                    className="py-1 px-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Observed analog output voltage for code ${row.code}`}
                      placeholder="—"
                      value={observedValues[row.code] ?? ''}
                      onChange={(e) => onObservedChange(row.code, e.target.value)}
                      className="w-20 rounded border border-slate-800 bg-[#0B111E] px-2 py-0.5 text-center font-mono text-xs text-amber-300 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
