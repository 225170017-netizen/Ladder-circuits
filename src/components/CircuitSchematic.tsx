import React from 'react';
import type { DacSimulationResult } from '../utils/r2rSimulation';

interface CircuitSchematicProps {
  sim: DacSimulationResult;
  onToggleBit: (bitIndex: 0 | 1 | 2 | 3) => void;
}

const NODE_X = [104, 198, 292, 386] as const;
const LADDER_Y = 66;

function formatVolt(v: number): string {
  const clean = Math.abs(v) < 0.0005 ? 0 : v;
  return `${clean.toFixed(2)}V`;
}

function formatOhm(kOhm: number): string {
  return `${kOhm.toFixed(1)}k`;
}

export const CircuitSchematic: React.FC<CircuitSchematicProps> = ({
  sim,
  onToggleBit,
}) => {
  const {
    mode,
    vRef,
    rKOhm,
    rfKOhm,
    bits,
    nodeVoltages,
    horizontalCurrentsMa,
    terminationCurrentMa,
    legCurrentsMa,
    weightedResistors,
    useCustomWeighted,
    iOutMa,
    vOut,
  } = sim;

  const twoRKOhm = Math.round(2 * rKOhm * 10) / 10;
  const termActive = Math.abs(terminationCurrentMa) > 0.001;

  const weightedRows: Array<{
    bitIndex: 0 | 1 | 2 | 3;
    y: number;
    label: string;
    role: string;
    ratioTag: string;
  }> = [
    { bitIndex: 3, y: 44, label: 'D', role: 'MSB', ratioTag: 'R' },
    { bitIndex: 2, y: 94, label: 'C', role: '2²', ratioTag: '2R' },
    { bitIndex: 1, y: 144, label: 'B', role: '2¹', ratioTag: '4R' },
    { bitIndex: 0, y: 194, label: 'A', role: 'LSB', ratioTag: '8R' },
  ];

  const r2rLabels = ['A', 'B', 'C', 'D'] as const;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            {mode === 'weighted'
              ? 'Weighted Network Schematic (IC 741)'
              : 'R-2R Ladder Schematic (IC 741)'}
          </h2>
          <p className="text-[11px] text-slate-400">
            Tap any switch (D, C, B, A) on the circuit to toggle between GND (0) and V<sub>ref</sub> (1).
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-emerald-500/80 border border-emerald-400" />
            1 · V<sub>ref</sub>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-rose-500/80 border border-rose-400" />
            0 · GND
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-amber-500/80 border border-amber-400" />
            Resistor
          </span>
        </div>
      </div>

      <div className="w-full rounded-lg border border-slate-800 bg-[#070B14] p-1">
        {mode === 'weighted' ? (
          <svg
            viewBox="0 0 670 236"
            className="w-full h-auto block select-none"
            role="img"
            aria-label="4-bit binary-weighted resistor DAC schematic with IC 741"
          >
            <defs>
              <marker
                id="arrowCyanW"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38bdf8" />
              </marker>
            </defs>

            <pattern
              id="labGridW"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#1e293b"
                strokeWidth="0.5"
                strokeOpacity="0.4"
              />
            </pattern>
            <rect width="670" height="236" fill="url(#labGridW)" />

            {/* Vertical Summing Bus */}
            <line
              x1={326}
              y1={44}
              x2={326}
              y2={194}
              stroke={Math.abs(iOutMa) > 0.001 ? '#38bdf8' : '#475569'}
              strokeWidth={2.2}
            />

            {/* Weighted Branches D, C, B, A */}
            {weightedRows.map((row) => {
              const isHigh = bits[row.bitIndex] === 1;
              const rVal = weightedResistors[row.bitIndex];
              const iBranch = legCurrentsMa[row.bitIndex];
              const isFlowing = Math.abs(iBranch) > 0.001;
              const switchColor = isHigh ? '#10b981' : '#f43f5e';

              return (
                <g key={`w-branch-${row.bitIndex}`}>
                  <g
                    role="switch"
                    aria-checked={isHigh}
                    aria-label={`Toggle ${row.label} (${row.role}), currently ${isHigh ? '1 Vref' : '0 GND'}`}
                    tabIndex={0}
                    onClick={() => onToggleBit(row.bitIndex)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggleBit(row.bitIndex);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      x={12}
                      y={row.y - 20}
                      width={142}
                      height={40}
                      rx={5}
                      fill="#0f172a"
                      fillOpacity={0.85}
                      stroke={isHigh ? '#10b981' : '#334155'}
                      strokeWidth={isHigh ? 1.5 : 1}
                    />
                    <text
                      x={20}
                      y={row.y - 3}
                      fill="#f8fafc"
                      fontSize={11}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontWeight={700}
                    >
                      {row.label} ({row.role})
                    </text>
                    <text
                      x={20}
                      y={row.y + 12}
                      fill={switchColor}
                      fontSize={10}
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight={700}
                    >
                      {isHigh ? `1 · ${vRef.toFixed(1)}V` : '0 · GND'}
                    </text>

                    <circle
                      cx={110}
                      cy={row.y - 9}
                      r={3}
                      fill={isHigh ? '#10b981' : '#334155'}
                    />
                    <text
                      x={104}
                      y={row.y - 6}
                      fill={isHigh ? '#6ee7b7' : '#64748b'}
                      fontSize={8}
                      fontFamily="IBM Plex Mono, monospace"
                      textAnchor="end"
                    >
                      Vref
                    </text>

                    <circle
                      cx={110}
                      cy={row.y + 9}
                      r={3}
                      fill={!isHigh ? '#f43f5e' : '#334155'}
                    />
                    <text
                      x={104}
                      y={row.y + 12}
                      fill={!isHigh ? '#fda4af' : '#64748b'}
                      fontSize={8}
                      fontFamily="IBM Plex Mono, monospace"
                      textAnchor="end"
                    >
                      GND
                    </text>

                    <circle cx={143} cy={row.y} r={3} fill="#cbd5e1" />
                    <line
                      x1={143}
                      y1={row.y}
                      x2={112}
                      y2={isHigh ? row.y - 8 : row.y + 8}
                      stroke={switchColor}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />
                  </g>

                  <line
                    x1={146}
                    y1={row.y}
                    x2={182}
                    y2={row.y}
                    stroke={isFlowing ? '#10b981' : '#475569'}
                    strokeWidth={2}
                  />
                  <line
                    x1={258}
                    y1={row.y}
                    x2={326}
                    y2={row.y}
                    stroke={isFlowing ? '#10b981' : '#475569'}
                    strokeWidth={2}
                  />
                  {isFlowing && (
                    <line
                      x1={154}
                      y1={row.y}
                      x2={322}
                      y2={row.y}
                      stroke="#34d399"
                      strokeWidth={1.8}
                      className="animate-current-flow"
                    />
                  )}

                  <rect
                    x={182}
                    y={row.y - 11}
                    width={76}
                    height={22}
                    rx={3}
                    fill="#111827"
                    stroke="#f59e0b"
                    strokeWidth={1.6}
                  />
                  <text
                    x={220}
                    y={row.y + 3.5}
                    fill="#fbbf24"
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    textAnchor="middle"
                  >
                    {useCustomWeighted ? `R${row.label}` : row.ratioTag} · {formatOhm(rVal)}
                  </text>

                  <text
                    x={292}
                    y={row.y - 6}
                    fill={isFlowing ? '#34d399' : '#64748b'}
                    fontSize={9}
                    fontFamily="IBM Plex Mono, monospace"
                    textAnchor="middle"
                  >
                    {iBranch.toFixed(2)}mA
                  </text>
                  <circle
                    cx={326}
                    cy={row.y}
                    r={3.5}
                    fill={isFlowing ? '#38bdf8' : '#64748b'}
                  />
                </g>
              );
            })}

            {/* Summing Node -> IC 741 Pin 2 (-) */}
            <line
              x1={326}
              y1={119}
              x2={428}
              y2={119}
              stroke={Math.abs(iOutMa) > 0.001 ? '#38bdf8' : '#475569'}
              strokeWidth={2.2}
            />
            {Math.abs(iOutMa) > 0.001 && (
              <line
                x1={332}
                y1={119}
                x2={384}
                y2={119}
                stroke="#38bdf8"
                strokeWidth={2}
                markerEnd="url(#arrowCyanW)"
              />
            )}
            <text
              x={376}
              y={109}
              fill="#38bdf8"
              fontSize={9.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              textAnchor="middle"
            >
              {iOutMa.toFixed(2)}mA
            </text>
            <text
              x={376}
              y={134}
              fill="#94a3b8"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="middle"
            >
              VG (0V)
            </text>

            {/* Feedback Loop & Rf */}
            <circle cx={396} cy={119} r={3.5} fill="#38bdf8" />
            <polyline
              points="396,119 396,34 446,34"
              fill="none"
              stroke={Math.abs(iOutMa) > 0.001 ? '#38bdf8' : '#475569'}
              strokeWidth={2}
            />
            <rect
              x={446}
              y={23}
              width={68}
              height={22}
              rx={3}
              fill="#111827"
              stroke="#f59e0b"
              strokeWidth={1.6}
            />
            <text
              x={480}
              y={38}
              fill="#fbbf24"
              fontSize={10}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              textAnchor="middle"
            >
              Rf · {formatOhm(rfKOhm)}
            </text>
            <polyline
              points="514,34 548,34 548,136"
              fill="none"
              stroke={Math.abs(iOutMa) > 0.001 ? '#38bdf8' : '#475569'}
              strokeWidth={2}
            />

            {/* IC 741 Op-Amp */}
            <polygon
              points="428,96 428,176 518,136"
              fill="#111827"
              stroke="#64748b"
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <text
              x={421}
              y={114}
              fill="#94a3b8"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="end"
            >
              2
            </text>
            <text
              x={437}
              y={124}
              fill="#38bdf8"
              fontSize={13}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              −
            </text>
            <text
              x={421}
              y={152}
              fill="#94a3b8"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="end"
            >
              3
            </text>
            <text
              x={437}
              y={160}
              fill="#94a3b8"
              fontSize={12}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              +
            </text>
            <text
              x={526}
              y={129}
              fill="#94a3b8"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
            >
              6
            </text>
            <text
              x={464}
              y={140}
              fill="#94a3b8"
              fontSize={9.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              textAnchor="middle"
            >
              IC 741
            </text>

            {/* Pin 3 (+) to GND */}
            <polyline
              points="428,156 404,156 404,186"
              fill="none"
              stroke="#64748b"
              strokeWidth={1.8}
            />
            <line x1={393} y1={186} x2={415} y2={186} stroke="#94a3b8" strokeWidth={1.8} />
            <line x1={397} y1={191} x2={411} y2={191} stroke="#94a3b8" strokeWidth={1.8} />
            <line x1={401} y1={196} x2={407} y2={196} stroke="#94a3b8" strokeWidth={1.8} />

            {/* Output Terminal & Vout Box */}
            <line
              x1={518}
              y1={136}
              x2={562}
              y2={136}
              stroke="#38bdf8"
              strokeWidth={2.2}
            />
            <circle cx={548} cy={136} r={3.5} fill="#38bdf8" />
            <circle
              cx={566}
              cy={136}
              r={4.5}
              fill="#070B14"
              stroke="#38bdf8"
              strokeWidth={2.2}
            />
            <rect
              x={548}
              y={158}
              width={110}
              height={48}
              rx={6}
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth={1.3}
            />
            <text
              x={603}
              y={174}
              fill="#94a3b8"
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="middle"
            >
              V_out (|V|={Math.abs(vOut).toFixed(2)})
            </text>
            <text
              x={603}
              y={196}
              fill="#38bdf8"
              fontSize={14}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
              textAnchor="middle"
            >
              {vOut.toFixed(3)} V
            </text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 670 236"
            className="w-full h-auto block select-none"
            role="img"
            aria-label="4-bit R-2R ladder DAC schematic with IC 741"
          >
            <defs>
              <marker
                id="arrowCyan"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38bdf8" />
              </marker>
            </defs>

            <pattern
              id="labGrid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#1e293b"
                strokeWidth="0.5"
                strokeOpacity="0.4"
              />
            </pattern>
            <rect width="670" height="236" fill="url(#labGrid)" />

            {/* Left 2R Termination Branch */}
            <g>
              <line
                x1={42}
                y1={LADDER_Y}
                x2={NODE_X[0]}
                y2={LADDER_Y}
                stroke={termActive ? '#38bdf8' : '#475569'}
                strokeWidth={2}
              />
              <line
                x1={42}
                y1={LADDER_Y}
                x2={42}
                y2={86}
                stroke={termActive ? '#38bdf8' : '#475569'}
                strokeWidth={2}
              />
              <rect
                x={32}
                y={86}
                width={20}
                height={34}
                rx={3}
                fill="#111827"
                stroke="#f59e0b"
                strokeWidth={1.6}
              />
              <text
                x={27}
                y={102}
                fill="#fbbf24"
                fontSize={10}
                fontFamily="IBM Plex Mono, monospace"
                fontWeight={600}
                textAnchor="end"
              >
                2R
              </text>
              <text
                x={27}
                y={114}
                fill="#94a3b8"
                fontSize={8.5}
                fontFamily="IBM Plex Mono, monospace"
                textAnchor="end"
              >
                {formatOhm(twoRKOhm)}
              </text>
              <line
                x1={42}
                y1={120}
                x2={42}
                y2={138}
                stroke={termActive ? '#38bdf8' : '#475569'}
                strokeWidth={2}
              />
              <line x1={32} y1={138} x2={52} y2={138} stroke="#94a3b8" strokeWidth={1.8} />
              <line x1={36} y1={143} x2={48} y2={143} stroke="#94a3b8" strokeWidth={1.8} />
              <line x1={39} y1={148} x2={45} y2={148} stroke="#94a3b8" strokeWidth={1.8} />
              <text
                x={42}
                y={160}
                fill="#64748b"
                fontSize={9}
                fontFamily="IBM Plex Mono, monospace"
                textAnchor="middle"
              >
                GND
              </text>
            </g>

            {/* Horizontal R Resistors */}
            {[0, 1, 2].map((idx) => {
              const xStart = NODE_X[idx];
              const xEnd = NODE_X[idx + 1];
              const midX = (xStart + xEnd) / 2;
              const iHoriz = horizontalCurrentsMa[idx];
              const isFlowing = Math.abs(iHoriz) > 0.001;

              return (
                <g key={`horiz-${idx}`}>
                  <line
                    x1={xStart}
                    y1={LADDER_Y}
                    x2={midX - 20}
                    y2={LADDER_Y}
                    stroke={isFlowing ? '#38bdf8' : '#475569'}
                    strokeWidth={2}
                  />
                  <line
                    x1={midX + 20}
                    y1={LADDER_Y}
                    x2={xEnd}
                    y2={LADDER_Y}
                    stroke={isFlowing ? '#38bdf8' : '#475569'}
                    strokeWidth={2}
                  />
                  {isFlowing && (
                    <line
                      x1={xStart + 6}
                      y1={LADDER_Y}
                      x2={xEnd - 6}
                      y2={LADDER_Y}
                      stroke="#7dd3fc"
                      strokeWidth={1.8}
                      className="animate-current-flow"
                    />
                  )}
                  <rect
                    x={midX - 20}
                    y={LADDER_Y - 9}
                    width={40}
                    height={18}
                    rx={3}
                    fill="#111827"
                    stroke="#f59e0b"
                    strokeWidth={1.6}
                  />
                  <text
                    x={midX}
                    y={LADDER_Y + 3.5}
                    fill="#fbbf24"
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    textAnchor="middle"
                  >
                    R
                  </text>
                  <text
                    x={midX}
                    y={LADDER_Y - 13}
                    fill="#94a3b8"
                    fontSize={8.5}
                    fontFamily="IBM Plex Mono, monospace"
                    textAnchor="middle"
                  >
                    {formatOhm(rKOhm)}
                  </text>
                </g>
              );
            })}

            {/* Nodes A..D, Vertical 2R Legs, and Compact Switches */}
            {([0, 1, 2, 3] as const).map((bitIndex) => {
              const x = NODE_X[bitIndex];
              const isHigh = bits[bitIndex] === 1;
              const vNode = nodeVoltages[bitIndex];
              const iLeg = legCurrentsMa[bitIndex];
              const legFlowing = Math.abs(iLeg) > 0.001;
              const switchColor = isHigh ? '#10b981' : '#f43f5e';
              const bitLetter = r2rLabels[bitIndex];
              const roleLabel =
                bitIndex === 3 ? 'MSB' : bitIndex === 0 ? 'LSB' : '';

              return (
                <g key={`leg-${bitIndex}`}>
                  <circle
                    cx={x}
                    cy={LADDER_Y}
                    r={4}
                    fill="#38bdf8"
                    stroke="#070B14"
                    strokeWidth={1.2}
                  />

                  {/* Node Voltage Tag */}
                  <rect
                    x={x - 28}
                    y={14}
                    width={56}
                    height={28}
                    rx={4}
                    fill="#0f172a"
                    stroke={bitIndex === 3 ? '#38bdf8' : '#1e293b'}
                    strokeWidth={1.1}
                  />
                  <text
                    x={x}
                    y={25}
                    fill="#94a3b8"
                    fontSize={8}
                    fontFamily="IBM Plex Mono, monospace"
                    textAnchor="middle"
                  >
                    N{bitIndex}
                    {bitIndex === 3 ? ' (VG)' : ''}
                  </text>
                  <text
                    x={x}
                    y={37}
                    fill="#f8fafc"
                    fontSize={9.5}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    textAnchor="middle"
                  >
                    {formatVolt(vNode)}
                  </text>
                  <line
                    x1={x}
                    y1={42}
                    x2={x}
                    y2={LADDER_Y - 4}
                    stroke="#334155"
                    strokeWidth={1}
                    strokeDasharray="2 2"
                  />

                  {/* Vertical 2R Leg */}
                  <line
                    x1={x}
                    y1={LADDER_Y + 4}
                    x2={x}
                    y2={84}
                    stroke={legFlowing ? switchColor : '#475569'}
                    strokeWidth={2}
                  />
                  <rect
                    x={x - 10}
                    y={84}
                    width={20}
                    height={34}
                    rx={3}
                    fill="#111827"
                    stroke="#f59e0b"
                    strokeWidth={1.6}
                  />
                  <text
                    x={x}
                    y={104}
                    fill="#fbbf24"
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    textAnchor="middle"
                  >
                    2R
                  </text>
                  <text
                    x={x + 13}
                    y={104}
                    fill="#94a3b8"
                    fontSize={8.5}
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {formatOhm(twoRKOhm)}
                  </text>

                  <line
                    x1={x}
                    y1={118}
                    x2={x}
                    y2={138}
                    stroke={legFlowing ? switchColor : '#475569'}
                    strokeWidth={2}
                  />
                  {legFlowing && (
                    <line
                      x1={x}
                      y1={iLeg >= 0 ? 138 : 72}
                      x2={x}
                      y2={iLeg >= 0 ? 72 : 138}
                      stroke={switchColor}
                      strokeWidth={1.8}
                      className="animate-current-flow"
                    />
                  )}

                  {/* Compact Clickable Switch */}
                  <g
                    role="switch"
                    aria-checked={isHigh}
                    aria-label={`Toggle ${bitLetter}, currently ${isHigh ? '1 Vref' : '0 GND'}`}
                    tabIndex={0}
                    onClick={() => onToggleBit(bitIndex)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggleBit(bitIndex);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      x={x - 32}
                      y={135}
                      width={64}
                      height={88}
                      rx={6}
                      fill="#0f172a"
                      fillOpacity={0.85}
                      stroke={isHigh ? '#10b981' : '#334155'}
                      strokeWidth={isHigh ? 1.5 : 1}
                    />
                    <circle cx={x} cy={143} r={3} fill="#cbd5e1" />
                    <circle
                      cx={x - 14}
                      cy={171}
                      r={3}
                      fill={!isHigh ? '#f43f5e' : '#334155'}
                    />
                    <text
                      x={x - 14}
                      y={184}
                      fill={!isHigh ? '#fda4af' : '#64748b'}
                      fontSize={8}
                      fontFamily="IBM Plex Mono, monospace"
                      textAnchor="middle"
                    >
                      GND
                    </text>
                    <circle
                      cx={x + 14}
                      cy={171}
                      r={3}
                      fill={isHigh ? '#10b981' : '#334155'}
                    />
                    <text
                      x={x + 14}
                      y={184}
                      fill={isHigh ? '#6ee7b7' : '#64748b'}
                      fontSize={8}
                      fontFamily="IBM Plex Mono, monospace"
                      textAnchor="middle"
                    >
                      Vref
                    </text>
                    <line
                      x1={x}
                      y1={143}
                      x2={isHigh ? x + 13 : x - 13}
                      y2={169}
                      stroke={switchColor}
                      strokeWidth={2.4}
                      strokeLinecap="round"
                    />
                    <text
                      x={x}
                      y={200}
                      fill="#f8fafc"
                      fontSize={10}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontWeight={700}
                      textAnchor="middle"
                    >
                      {bitLetter}{roleLabel ? ` (${roleLabel})` : ''}
                    </text>
                    <text
                      x={x}
                      y={215}
                      fill={switchColor}
                      fontSize={9}
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight={700}
                      textAnchor="middle"
                    >
                      {isHigh ? `1 · ${vRef.toFixed(1)}V` : '0 · GND'}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Right Stage: IC 741 Inverting Summing Op-Amp */}
            <polyline
              points={`${NODE_X[3]},${LADDER_Y} 440,${LADDER_Y} 440,114 472,114`}
              fill="none"
              stroke={Math.abs(iOutMa) > 0.001 ? '#38bdf8' : '#475569'}
              strokeWidth={2.2}
            />
            {Math.abs(iOutMa) > 0.001 && (
              <line
                x1={394}
                y1={LADDER_Y}
                x2={434}
                y2={LADDER_Y}
                stroke="#38bdf8"
                strokeWidth={2}
                markerEnd="url(#arrowCyan)"
              />
            )}
            <text
              x={414}
              y={LADDER_Y - 9}
              fill="#38bdf8"
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              textAnchor="middle"
            >
              {iOutMa.toFixed(2)}mA
            </text>

            <circle cx={440} cy={114} r={3.5} fill="#38bdf8" />
            <polyline
              points="440,114 440,34 484,34"
              fill="none"
              stroke={Math.abs(iOutMa) > 0.001 ? '#38bdf8' : '#475569'}
              strokeWidth={2}
            />
            <rect
              x={484}
              y={23}
              width={64}
              height={22}
              rx={3}
              fill="#111827"
              stroke="#f59e0b"
              strokeWidth={1.6}
            />
            <text
              x={516}
              y={38}
              fill="#fbbf24"
              fontSize={9.5}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              textAnchor="middle"
            >
              Rf · {formatOhm(rfKOhm)}
            </text>
            <polyline
              points="548,34 576,34 576,132"
              fill="none"
              stroke={Math.abs(iOutMa) > 0.001 ? '#38bdf8' : '#475569'}
              strokeWidth={2}
            />

            {/* IC 741 Triangle */}
            <polygon
              points="472,92 472,172 554,132"
              fill="#111827"
              stroke="#64748b"
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <text
              x={465}
              y={110}
              fill="#94a3b8"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="end"
            >
              2
            </text>
            <text
              x={481}
              y={119}
              fill="#38bdf8"
              fontSize={13}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              −
            </text>
            <text
              x={465}
              y={148}
              fill="#94a3b8"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="end"
            >
              3
            </text>
            <text
              x={481}
              y={156}
              fill="#94a3b8"
              fontSize={12}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
            >
              +
            </text>
            <text
              x={562}
              y={125}
              fill="#94a3b8"
              fontSize={8.5}
              fontFamily="IBM Plex Mono, monospace"
            >
              6
            </text>
            <text
              x={504}
              y={136}
              fill="#94a3b8"
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
              textAnchor="middle"
            >
              IC 741
            </text>

            {/* Pin 3 to GND */}
            <polyline
              points="472,152 450,152 450,182"
              fill="none"
              stroke="#64748b"
              strokeWidth={1.8}
            />
            <line x1={440} y1={182} x2={460} y2={182} stroke="#94a3b8" strokeWidth={1.8} />
            <line x1={444} y1={187} x2={456} y2={187} stroke="#94a3b8" strokeWidth={1.8} />
            <line x1={448} y1={192} x2={452} y2={192} stroke="#94a3b8" strokeWidth={1.8} />

            {/* Output Terminal & Vout Box */}
            <line
              x1={554}
              y1={132}
              x2={590}
              y2={132}
              stroke="#38bdf8"
              strokeWidth={2.2}
            />
            <circle cx={576} cy={132} r={3.5} fill="#38bdf8" />
            <circle
              cx={594}
              cy={132}
              r={4.5}
              fill="#070B14"
              stroke="#38bdf8"
              strokeWidth={2.2}
            />
            <rect
              x={552}
              y={156}
              width={108}
              height={48}
              rx={6}
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth={1.3}
            />
            <text
              x={606}
              y={172}
              fill="#94a3b8"
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="middle"
            >
              V_out (|V|={Math.abs(vOut).toFixed(2)})
            </text>
            <text
              x={606}
              y={194}
              fill="#38bdf8"
              fontSize={14}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={700}
              textAnchor="middle"
            >
              {vOut.toFixed(3)} V
            </text>
          </svg>
        )}
      </div>
    </div>
  );
};
