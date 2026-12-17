import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { CircuitSchematic } from './components/CircuitSchematic';
import { ControlPanel } from './components/ControlPanel';
import { TransferStaircaseChart } from './components/TransferStaircaseChart';
import { TruthTablePanel } from './components/TruthTablePanel';
import {
  type BitArray,
  bitsToCode,
  type BranchResistors,
  codeToBits,
  type DacMode,
  simulateDac,
} from './utils/r2rSimulation';

const DEFAULT_MODE: DacMode = 'r2r';
const DEFAULT_VREF = 5.0;
const DEFAULT_R = 1.0;
const DEFAULT_RF = 1.0;
const DEFAULT_BITS: BitArray = [0, 1, 0, 1]; // D=1, C=0, B=1, A=0 (1010 = 10)
// Experiment 2 Weighted Network lab resistors:
// R_A (LSB) = 8.2k, R_B = 3.9k, R_C = 2.2k, R_D (MSB) = 1.0k
const EXP2_WEIGHTED_RESISTORS: BranchResistors = [8.2, 3.9, 2.2, 1.0];

export default function App() {
  const [mode, setMode] = useState<DacMode>(DEFAULT_MODE);
  const [vRef, setVRef] = useState<number>(DEFAULT_VREF);
  const [rKOhm, setRKOhm] = useState<number>(DEFAULT_R);
  const [rfKOhm, setRfKOhm] = useState<number>(DEFAULT_RF);
  const [bits, setBits] = useState<BitArray>(DEFAULT_BITS);
  const [useCustomWeighted, setUseCustomWeighted] = useState<boolean>(true);
  const [customWeightedResistors, setCustomWeightedResistors] =
    useState<BranchResistors>(EXP2_WEIGHTED_RESISTORS);
  const [autoCount, setAutoCount] = useState<boolean>(false);
  const [observedValues, setObservedValues] = useState<Record<number, string>>({});

  const sim = useMemo(
    () =>
      simulateDac(
        mode,
        vRef,
        rKOhm,
        rfKOhm,
        bits,
        customWeightedResistors,
        useCustomWeighted
      ),
    [
      mode,
      vRef,
      rKOhm,
      rfKOhm,
      bits,
      customWeightedResistors,
      useCustomWeighted,
    ]
  );

  const handleToggleBit = useCallback((bitIndex: 0 | 1 | 2 | 3) => {
    setBits((prev) => {
      const next: BitArray = [...prev] as BitArray;
      next[bitIndex] = prev[bitIndex] === 1 ? 0 : 1;
      return next;
    });
  }, []);

  const handleStep = useCallback((delta: number) => {
    setBits((prev) => codeToBits(bitsToCode(prev) + delta));
  }, []);

  const handleSelectCode = useCallback((code: number) => {
    setBits(codeToBits(code));
  }, []);

  const handleCustomWeightedResistorChange = useCallback(
    (index: 0 | 1 | 2 | 3, value: number) => {
      setCustomWeightedResistors((prev) => {
        const next: BranchResistors = [...prev] as BranchResistors;
        next[index] = value;
        return next;
      });
    },
    []
  );

  const handleApplyLabPresetWeighted = useCallback(() => {
    setCustomWeightedResistors(EXP2_WEIGHTED_RESISTORS);
    setRfKOhm(1.0);
  }, []);

  const handleObservedChange = useCallback((code: number, value: string) => {
    setObservedValues((prev) => ({ ...prev, [code]: value }));
  }, []);

  const handleClearObserved = useCallback(() => {
    setObservedValues({});
  }, []);

  const handleReset = useCallback(() => {
    setAutoCount(false);
    setMode(DEFAULT_MODE);
    setVRef(DEFAULT_VREF);
    setRKOhm(DEFAULT_R);
    setRfKOhm(DEFAULT_RF);
    setUseCustomWeighted(true);
    setCustomWeightedResistors(EXP2_WEIGHTED_RESISTORS);
    setBits([0, 0, 0, 0]);
  }, []);

  useEffect(() => {
    if (!autoCount) return;
    const timer = window.setInterval(() => {
      setBits((prev) => codeToBits(bitsToCode(prev) + 1));
    }, 650);
    return () => window.clearInterval(timer);
  }, [autoCount]);

  return (
    <div className="min-h-screen bg-[#0B111E] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-[#0B111E]/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            Experiment 2
          </a>

          <nav
            aria-label="Lab sections"
            className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400"
          >
            <a
              href="#controls"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Controls
            </a>
            <a
              href="#schematic"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Schematic
            </a>
            <a
              href="#transfer-curve"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Transfer Curve
            </a>
            <a
              href="#truth-table"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Truth Table
            </a>
          </nav>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Lab
          </button>
        </div>
      </header>

      <main
        id="top"
        className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 text-balance">
              Experiment 2: 4-Bit R-2R &amp; Weighted Resistor DAC
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              IC 741 inverting summing DAC simulation with 0.1 kΩ resistor tuning, full-view schematic, staircase plot, and 16-row truth table.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span>4-Bit (D C B A)</span>
            <span aria-hidden="true">·</span>
            <span>0.1 kΩ Steps</span>
            <span aria-hidden="true">·</span>
            <span>
              {mode === 'weighted' ? 'Weighted Network' : 'R-2R Ladder'}
            </span>
          </div>
        </div>

        {/* 4-Column Live Telemetry Strip */}
        <section
          aria-label="Primary DAC Readouts"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div className="rounded-xl border border-slate-800 bg-[#111827] px-4 py-3">
            <div className="text-xs text-slate-400 font-medium">
              Decimal / Binary (DCBA)
            </div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-100">
              {sim.decimalCode}{' '}
              <span className="text-sky-400 text-base sm:text-lg font-semibold">
                ({sim.binaryString})
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#111827] px-4 py-3">
            <div className="text-xs text-slate-400 font-medium">
              1 LSB Step Size
            </div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-100">
              {sim.lsbStepV.toFixed(3)}{' '}
              <span className="text-xs font-normal text-slate-400">V</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#111827] px-4 py-3">
            <div className="text-xs text-slate-400 font-medium">
              Summing Current (I<sub>out</sub>)
            </div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-100">
              {sim.iOutMa.toFixed(3)}{' '}
              <span className="text-xs font-normal text-slate-400">mA</span>
            </div>
          </div>

          <div className="rounded-xl border border-sky-500/40 bg-[#111827] px-4 py-3">
            <div className="text-xs text-sky-300 font-medium">
              Output Voltage (V<sub>out</sub>)
            </div>
            <div className="mt-1 font-mono tabular-nums text-xl sm:text-2xl font-bold text-sky-400">
              {sim.vOut.toFixed(3)}{' '}
              <span className="text-xs font-normal text-sky-300/80">V</span>
            </div>
          </div>
        </section>

        {/* Main Split Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[390px_1fr] gap-5 items-start">
          <ControlPanel
            sim={sim}
            autoCount={autoCount}
            onModeChange={setMode}
            onVrefChange={setVRef}
            onRChange={setRKOhm}
            onRfChange={setRfKOhm}
            onUseCustomWeightedChange={setUseCustomWeighted}
            onCustomWeightedResistorChange={handleCustomWeightedResistorChange}
            onApplyLabPresetWeighted={handleApplyLabPresetWeighted}
            onToggleBit={handleToggleBit}
            onStep={handleStep}
            onToggleAuto={() => setAutoCount((v) => !v)}
            onSelectCode={handleSelectCode}
          />

          <div className="space-y-5 min-w-0">
            <section
              id="schematic"
              className="rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5"
            >
              <CircuitSchematic sim={sim} onToggleBit={handleToggleBit} />
            </section>

            <section
              id="transfer-curve"
              className="rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5"
            >
              <TransferStaircaseChart
                sim={sim}
                onSelectCode={handleSelectCode}
              />
            </section>
          </div>
        </div>

        {/* Full 16-Row Truth Table */}
        <TruthTablePanel
          sim={sim}
          observedValues={observedValues}
          onObservedChange={handleObservedChange}
          onClearObserved={handleClearObserved}
          onSelectCode={handleSelectCode}
        />
      </main>
    </div>
  );
}
