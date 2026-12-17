import React from 'react';
import { Minus, Pause, Play, Plus } from 'lucide-react';
import {
  type DacMode,
  type DacSimulationResult,
  roundKOhm,
} from '../utils/r2rSimulation';

interface ControlPanelProps {
  sim: DacSimulationResult;
  autoCount: boolean;
  onModeChange: (mode: DacMode) => void;
  onVrefChange: (v: number) => void;
  onRChange: (r: number) => void;
  onRfChange: (rf: number) => void;
  onUseCustomWeightedChange: (useCustom: boolean) => void;
  onCustomWeightedResistorChange: (index: 0 | 1 | 2 | 3, value: number) => void;
  onApplyLabPresetWeighted: () => void;
  onToggleBit: (bitIndex: 0 | 1 | 2 | 3) => void;
  onStep: (delta: number) => void;
  onToggleAuto: () => void;
  onSelectCode: (code: number) => void;
}

const PRESETS = [
  { label: '0000 (0)', code: 0 },
  { label: '0001 (1)', code: 1 },
  { label: '1000 (8)', code: 8 },
  { label: '1111 (15)', code: 15 },
];

const E12_BASE_VALUES = [1.0, 2.2, 3.9, 4.7, 8.2, 10.0];

function clampResistor(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return roundKOhm(Math.min(max, Math.max(min, val)));
}

interface StepperInputProps {
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (val: number) => void;
}

const ResistorStepper: React.FC<StepperInputProps> = ({
  value,
  min,
  max,
  label,
  onChange,
}) => (
  <div className="inline-flex items-center rounded-md border border-slate-700 bg-[#0B111E] overflow-hidden shrink-0">
    <button
      type="button"
      aria-label={`Decrease ${label} by 0.1 kilohm`}
      onClick={() => onChange(clampResistor(value - 0.1, min, max))}
      className="px-2 py-1 text-slate-300 hover:bg-slate-800 hover:text-sky-300 transition-colors cursor-pointer border-r border-slate-800"
    >
      <Minus className="w-3 h-3" aria-hidden="true" />
    </button>
    <input
      type="number"
      aria-label={`${label} in kilohms`}
      min={min}
      max={max}
      step={0.1}
      value={value}
      onChange={(e) =>
        onChange(clampResistor(parseFloat(e.target.value), min, max))
      }
      className="w-14 bg-transparent px-1 py-0.5 text-center font-mono tabular-nums text-xs font-semibold text-amber-400 focus:outline-none"
    />
    <span className="pr-1.5 font-mono text-[11px] text-slate-400">kΩ</span>
    <button
      type="button"
      aria-label={`Increase ${label} by 0.1 kilohm`}
      onClick={() => onChange(clampResistor(value + 0.1, min, max))}
      className="px-2 py-1 text-slate-300 hover:bg-slate-800 hover:text-sky-300 transition-colors cursor-pointer border-l border-slate-800"
    >
      <Plus className="w-3 h-3" aria-hidden="true" />
    </button>
  </div>
);

export const ControlPanel: React.FC<ControlPanelProps> = ({
  sim,
  autoCount,
  onModeChange,
  onVrefChange,
  onRChange,
  onRfChange,
  onUseCustomWeightedChange,
  onCustomWeightedResistorChange,
  onApplyLabPresetWeighted,
  onToggleBit,
  onStep,
  onToggleAuto,
  onSelectCode,
}) => {
  const {
    mode,
    vRef,
    rKOhm,
    rfKOhm,
    bitDetails,
    decimalCode,
    vOut,
    weightedResistors,
    useCustomWeighted,
  } = sim;
  const twoRKOhm = roundKOhm(2 * rKOhm);

  const weightedEditRows: Array<{
    bitIndex: 3 | 2 | 1 | 0;
    label: string;
    role: string;
  }> = [
    { bitIndex: 3, label: 'R_D (D)', role: 'MSB' },
    { bitIndex: 2, label: 'R_C (C)', role: '2²' },
    { bitIndex: 1, label: 'R_B (B)', role: '2¹' },
    { bitIndex: 0, label: 'R_A (A)', role: 'LSB' },
  ];

  return (
    <section
      id="controls"
      className="rounded-xl border border-slate-800 bg-[#111827] p-5 flex flex-col gap-4"
    >
      <div className="border-b border-slate-800 pb-2.5">
        <h2 className="text-sm font-semibold text-slate-100">
          Circuit Parameters &amp; Digital Inputs
        </h2>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Vary resistors in 0.1 kΩ steps using − / + buttons, slider, or direct input.
        </p>
      </div>

      {/* 2-Mode Segmented Control: R-2R Ladder vs Weighted Network */}
      <div
        className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-800 bg-[#0B111E] p-1"
        role="tablist"
        aria-label="DAC Circuit Mode"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'r2r'}
          onClick={() => onModeChange('r2r')}
          className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'r2r'
              ? 'bg-sky-400 text-slate-950'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          R-2R Ladder DAC
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'weighted'}
          onClick={() => onModeChange('weighted')}
          className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'weighted'
              ? 'bg-sky-400 text-slate-950'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Weighted Network
        </button>
      </div>

      {/* Continuous Parameter Sliders with +/- Steppers */}
      <div className="space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="vref-slider" className="text-slate-300 font-medium">
              Reference Voltage (V<sub>ref</sub>)
            </label>
            <span className="font-mono tabular-nums font-semibold text-sky-400">
              {vRef.toFixed(1)} V
            </span>
          </div>
          <input
            id="vref-slider"
            type="range"
            min={1}
            max={15}
            step={0.5}
            value={vRef}
            onChange={(e) => onVrefChange(parseFloat(e.target.value))}
            className="lab-slider w-full"
          />
        </div>

        {/* Base Resistor R */}
        {!(mode === 'weighted' && useCustomWeighted) && (
          <div>
            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
              <label htmlFor="r-slider" className="text-slate-300 font-medium">
                Base R
                {mode === 'r2r' && (
                  <span className="text-slate-400 font-mono ml-1.5 text-[11px]">
                    (2R = {twoRKOhm.toFixed(1)}k)
                  </span>
                )}
              </label>
              <ResistorStepper
                value={rKOhm}
                min={0.5}
                max={50}
                label="Base resistor R"
                onChange={onRChange}
              />
            </div>
            <input
              id="r-slider"
              type="range"
              min={0.5}
              max={50}
              step={0.1}
              value={rKOhm}
              onChange={(e) => onRChange(roundKOhm(parseFloat(e.target.value)))}
              className="lab-slider w-full"
            />
            <div className="flex flex-wrap items-center justify-between gap-1 mt-1.5">
              <span className="text-[11px] text-slate-500">Lab E12:</span>
              <div className="flex flex-wrap items-center gap-1">
                {E12_BASE_VALUES.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onRChange(val)}
                    className={`rounded border px-1.5 py-0.5 text-[10.5px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
                      Math.abs(rKOhm - val) < 0.05
                        ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                        : 'border-slate-800 bg-[#0B111E] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {val.toFixed(1)}k
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Weighted Network Resistor Selector */}
        {mode === 'weighted' && (
          <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Weighted Resistors
              </span>
              <div className="flex items-center gap-1 rounded border border-slate-800 bg-[#111827] p-0.5">
                <button
                  type="button"
                  onClick={() => onUseCustomWeightedChange(false)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    !useCustomWeighted
                      ? 'bg-slate-700 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Ideal (R·2R·4R·8R)
                </button>
                <button
                  type="button"
                  onClick={() => onUseCustomWeightedChange(true)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    useCustomWeighted
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Custom Lab
                </button>
              </div>
            </div>

            {!useCustomWeighted ? (
              <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-[11px] tabular-nums">
                {weightedEditRows.map((row) => (
                  <div
                    key={row.bitIndex}
                    className="rounded border border-slate-800 bg-[#111827] py-1.5 px-1"
                  >
                    <div className="text-slate-400 text-[10px]">
                      {row.label}
                    </div>
                    <div className="text-amber-300 font-semibold">
                      {weightedResistors[row.bitIndex].toFixed(1)}k
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="space-y-1.5">
                  {weightedEditRows.map((row) => (
                    <div
                      key={row.bitIndex}
                      className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-[#111827] px-2.5 py-1.5"
                    >
                      <div className="text-xs">
                        <span className="text-slate-200 font-medium">
                          {row.label}
                        </span>
                        <span className="text-slate-500 font-mono text-[10.5px] ml-1.5">
                          {row.role}
                        </span>
                      </div>
                      <ResistorStepper
                        value={weightedResistors[row.bitIndex]}
                        min={0.5}
                        max={100}
                        label={row.label}
                        onChange={(val) =>
                          onCustomWeightedResistorChange(row.bitIndex, val)
                        }
                      />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onApplyLabPresetWeighted}
                  className="w-full rounded border border-slate-700 bg-[#111827] hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-mono text-slate-300 transition-colors cursor-pointer"
                >
                  Load Exp 2 Set: 1.0k · 2.2k · 3.9k · 8.2k
                </button>
              </div>
            )}
          </div>
        )}

        {/* Feedback Resistor Rf */}
        <div>
          <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
            <label htmlFor="rf-slider" className="text-slate-300 font-medium">
              Feedback (R<sub>f</sub>)
            </label>
            <ResistorStepper
              value={rfKOhm}
              min={0.5}
              max={50}
              label="Feedback resistor Rf"
              onChange={onRfChange}
            />
          </div>
          <input
            id="rf-slider"
            type="range"
            min={0.5}
            max={50}
            step={0.1}
            value={rfKOhm}
            onChange={(e) => onRfChange(roundKOhm(parseFloat(e.target.value)))}
            className="lab-slider w-full"
          />
          <div className="flex justify-between text-[11px] font-mono text-slate-500 mt-1">
            <span>0.5 kΩ</span>
            <span>
              Gain ={' '}
              {(
                rfKOhm /
                (mode === 'weighted' ? weightedResistors[3] : rKOhm)
              ).toFixed(2)}
              ×
            </span>
            <span>50.0 kΩ</span>
          </div>
        </div>
      </div>

      {/* Digital Input Switches (D, C, B, A) — Uniform Height Alignment */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-300">
            Digital Inputs (D = MSB, A = LSB)
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 items-stretch">
          {bitDetails.map((bit) => {
            const isHigh = bit.state === 1;
            const shortWeight =
              bit.bitIndex === 3
                ? 'MSB'
                : bit.bitIndex === 2
                  ? '2²'
                  : bit.bitIndex === 1
                    ? '2¹'
                    : 'LSB';
            return (
              <div
                key={bit.bitIndex}
                className="rounded-lg border border-slate-800 bg-[#0B111E] p-2 flex flex-col items-center justify-between text-center"
              >
                <div className="w-full mb-2">
                  <div className="text-xs font-bold text-slate-100 leading-tight">
                    {bit.name}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono leading-tight whitespace-nowrap mt-0.5">
                    {shortWeight}
                  </div>
                </div>
                <button
                  type="button"
                  aria-pressed={isHigh}
                  onClick={() => onToggleBit(bit.bitIndex)}
                  className={`w-full min-h-[44px] rounded-md px-1.5 py-1.5 font-mono text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    isHigh
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-rose-600/90 hover:bg-rose-500 text-white'
                  }`}
                >
                  <div className="leading-tight">{bit.state}</div>
                  <div className="text-[9.5px] font-normal opacity-90 leading-tight">
                    {isHigh ? 'V_ref' : 'GND'}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stepping & Auto-Count */}
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onStep(-1)}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 hover:bg-slate-700 px-2.5 py-2 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            Step
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 hover:bg-slate-700 px-2.5 py-2 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Step
          </button>
          <button
            type="button"
            onClick={onToggleAuto}
            className={`inline-flex items-center justify-center gap-1 rounded-md px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoCount
                ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                : 'border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-100'
            }`}
          >
            {autoCount ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Auto
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400 mr-0.5">Presets:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.code}
              type="button"
              onClick={() => onSelectCode(preset.code)}
              className={`rounded border px-1.5 py-0.5 text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                decimalCode === preset.code
                  ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                  : 'border-slate-800 bg-[#0B111E] text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Formula Box */}
      <div className="rounded-lg border border-slate-800 bg-[#0B111E] p-3 font-mono text-[11px] leading-relaxed text-slate-300">
        <div className="text-[11px] text-slate-400 mb-1 font-sans font-medium">
          Formula ({mode === 'weighted' ? 'Weighted Summing' : 'R-2R Inverting'})
        </div>
        {mode === 'weighted' ? (
          <div className="space-y-0.5 tabular-nums">
            <div>
              V<sub>out</sub> = &minus;R<sub>f</sub> &times; V<sub>ref</sub> &times; (D/R<sub>D</sub> + C/R<sub>C</sub> + B/R<sub>B</sub> + A/R<sub>A</sub>)
            </div>
            <div className="text-sky-300 break-words">
              = &minus;{rfKOhm.toFixed(1)} &times; {vRef.toFixed(1)} &times; ({sim.bits[3]}/{weightedResistors[3].toFixed(1)} + {sim.bits[2]}/{weightedResistors[2].toFixed(1)} + {sim.bits[1]}/{weightedResistors[1].toFixed(1)} + {sim.bits[0]}/{weightedResistors[0].toFixed(1)}) ={' '}
              <span className="font-bold">{vOut.toFixed(3)} V</span>
            </div>
          </div>
        ) : (
          <div className="space-y-0.5 tabular-nums">
            <div>
              V<sub>out</sub> = &minus;(R<sub>f</sub> / R) &times; V<sub>ref</sub> &times; (D/2 + C/4 + B/8 + A/16)
            </div>
            <div className="text-sky-300">
              = &minus;({rfKOhm.toFixed(1)}/{rKOhm.toFixed(1)}) &times; {vRef.toFixed(1)} &times; ({sim.bits[3]}/2 + {sim.bits[2]}/4 + {sim.bits[1]}/8 + {sim.bits[0]}/16) ={' '}
              <span className="font-bold">{vOut.toFixed(3)} V</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
