import React, { useState } from 'react';
import type { DacSimulationResult } from '../utils/r2rSimulation';

interface TransferStaircaseChartProps {
  sim: DacSimulationResult;
  onSelectCode: (code: number) => void;
}

export const TransferStaircaseChart: React.FC<TransferStaircaseChartProps> = ({
  sim,
  onSelectCode,
}) => {
  const [hoveredCode, setHoveredCode] = useState<number | null>(null);

  const { truthTable, decimalCode, idealFullScaleStep16V } = sim;

  const width = 670;
  const height = 225;
  const padLeft = 62;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 40;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxMagnitude = Math.max(
    0.5,
    Math.abs(idealFullScaleStep16V),
    ...truthTable.map((pt) => Math.abs(pt.vOutActual))
  );

  const xForCode = (code: number) => padLeft + (code / 16) * plotW;

  const yForVoltage = (v: number) => {
    const ratio = Math.min(1, Math.max(0, Math.abs(v) / maxMagnitude));
    return padTop + ratio * plotH;
  };

  const staircasePath = truthTable
    .map((pt, i) => {
      const x0 = xForCode(pt.code);
      const x1 = xForCode(pt.code + 1);
      const y = yForVoltage(pt.vOutActual);
      return i === 0 ? `M ${x0} ${y} L ${x1} ${y}` : `L ${x0} ${y} L ${x1} ${y}`;
    })
    .join(' ');

  const idealX0 = xForCode(0);
  const idealY0 = yForVoltage(0);
  const idealX1 = xForCode(16);
  const idealY1 = yForVoltage(idealFullScaleStep16V);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((frac) => {
    const val = -frac * maxMagnitude;
    return {
      val,
      y: yForVoltage(val),
    };
  });

  const activePoint = truthTable[decimalCode];
  const inspectCode = hoveredCode !== null ? hoveredCode : decimalCode;
  const inspectPoint = truthTable[inspectCode];

  const activeMidX =
    (xForCode(activePoint.code) + xForCode(activePoint.code + 1)) / 2;
  const activeY = yForVoltage(activePoint.vOutActual);

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Transfer Characteristic Staircase
          </h2>
          <p className="text-[11px] text-slate-400">
            Tap any digital code (0000–1111) to jump directly to that step.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-md border border-slate-800 bg-[#0B111E] px-2.5 py-1 text-xs font-mono tabular-nums">
          <span className="text-slate-400">
            {hoveredCode !== null ? 'Hover' : 'Active'}:
          </span>
          <span className="text-slate-100 font-semibold">
            {inspectPoint.binary} ({inspectPoint.code})
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-sky-400 font-semibold">
            {inspectPoint.vOutActual.toFixed(3)} V
          </span>
        </div>
      </div>

      <div className="w-full rounded-lg border border-slate-800 bg-[#070B14] p-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="4-bit DAC transfer characteristic staircase plot"
        >
          {yTicks.map((tick, idx) => (
            <g key={`ytick-${idx}`}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={width - padRight}
                y2={tick.y}
                stroke={tick.val === 0 ? '#475569' : '#1e293b'}
                strokeWidth={tick.val === 0 ? 1.4 : 1}
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                fill="#94a3b8"
                fontSize={10}
                fontFamily="IBM Plex Mono, monospace"
                textAnchor="end"
              >
                {tick.val.toFixed(2)}V
              </text>
            </g>
          ))}

          {truthTable.map((pt) => {
            const x = xForCode(pt.code);
            const midX = (x + xForCode(pt.code + 1)) / 2;
            const isActive = pt.code === decimalCode;
            const isHovered = pt.code === hoveredCode;

            return (
              <g key={`xcol-${pt.code}`}>
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={padTop + plotH}
                  stroke="#1e293b"
                  strokeWidth={0.8}
                />
                {(isActive || isHovered) && (
                  <rect
                    x={x}
                    y={padTop}
                    width={plotW / 16}
                    height={plotH}
                    fill={isActive ? '#38bdf8' : '#94a3b8'}
                    fillOpacity={isActive ? 0.1 : 0.06}
                  />
                )}
                <text
                  x={midX}
                  y={padTop + plotH + 14}
                  fill={isActive ? '#38bdf8' : '#94a3b8'}
                  fontSize={9.5}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={isActive ? 700 : 400}
                  textAnchor="middle"
                >
                  {pt.code}
                </text>
                <text
                  x={midX}
                  y={padTop + plotH + 26}
                  fill={isActive ? '#7dd3fc' : '#475569'}
                  fontSize={7.5}
                  fontFamily="IBM Plex Mono, monospace"
                  textAnchor="middle"
                >
                  {pt.binary}
                </text>
              </g>
            );
          })}
          <line
            x1={xForCode(16)}
            y1={padTop}
            x2={xForCode(16)}
            y2={padTop + plotH}
            stroke="#1e293b"
            strokeWidth={1}
          />

          <line
            x1={idealX0}
            y1={idealY0}
            x2={idealX1}
            y2={idealY1}
            stroke="#64748b"
            strokeWidth={1.3}
            strokeDasharray="5 5"
          />

          <path
            d={staircasePath}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={2.3}
            strokeLinejoin="miter"
          />

          <line
            x1={padLeft}
            y1={activeY}
            x2={activeMidX}
            y2={activeY}
            stroke="#38bdf8"
            strokeWidth={1}
            strokeDasharray="3 3"
            strokeOpacity={0.75}
          />
          <circle
            cx={activeMidX}
            cy={activeY}
            r={5}
            fill="#38bdf8"
            stroke="#070B14"
            strokeWidth={2}
          />

          {truthTable.map((pt) => {
            const x = xForCode(pt.code);
            return (
              <rect
                key={`hit-${pt.code}`}
                x={x}
                y={padTop}
                width={plotW / 16}
                height={plotH + 30}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredCode(pt.code)}
                onMouseLeave={() => setHoveredCode(null)}
                onClick={() => onSelectCode(pt.code)}
              />
            );
          })}

          <g transform={`translate(${width - 196}, ${padTop + 10})`}>
            <rect
              x={0}
              y={0}
              width={168}
              height={22}
              rx={4}
              fill="#0b111e"
              fillOpacity={0.85}
              stroke="#1e293b"
              strokeWidth={1}
            />
            <line
              x1={10}
              y1={11}
              x2={26}
              y2={11}
              stroke="#38bdf8"
              strokeWidth={2.3}
            />
            <text
              x={31}
              y={14}
              fill="#cbd5e1"
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
            >
              Actual Step
            </text>
            <line
              x1={94}
              y1={11}
              x2={110}
              y2={11}
              stroke="#64748b"
              strokeWidth={1.4}
              strokeDasharray="3 3"
            />
            <text
              x={115}
              y={14}
              fill="#94a3b8"
              fontSize={9}
              fontFamily="IBM Plex Mono, monospace"
            >
              Ideal
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};
