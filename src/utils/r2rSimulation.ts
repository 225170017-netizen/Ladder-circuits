export type DacMode = 'r2r' | 'weighted';

export type BitArray = [number, number, number, number]; // [A(D0), B(D1), C(D2), D(D3)]
export type BranchResistors = [number, number, number, number]; // [R_A(D0), R_B(D1), R_C(D2), R_D(D3)] in kOhm

export interface BitDetail {
  bitIndex: 0 | 1 | 2 | 3;
  name: string; // D, C, B, A (matching lab manual)
  dName: string; // D3, D2, D1, D0
  roleLabel: string; // MSB, Bit 2, Bit 1, LSB
  state: 0 | 1;
  resistorLabel: string; // e.g. '2R' or 'R_D (1k)'
  resistorKOhm: number; // Branch resistor value in kOhm
  weightFraction: string;
  vContribution: number; // Signed output voltage contribution (V)
  legCurrentMa: number; // Branch current (mA)
  nodeVoltage: number; // Ladder node voltage (V)
}

export interface TruthTableRow {
  sNo: number; // 1..16
  code: number; // 0..15
  d: 0 | 1;
  c: 0 | 1;
  b: 0 | 1;
  a: 0 | 1;
  binary: string;
  vOutActual: number; // Output with actual resistors
  vOutIdeal: number; // Ideal calculated output (R, 2R, 4R, 8R or exact R-2R)
}

export interface DacSimulationResult {
  mode: DacMode;
  vRef: number;
  rKOhm: number;
  rfKOhm: number;
  bits: BitArray;
  weightedResistors: BranchResistors; // [R_A, R_B, R_C, R_D]
  useCustomWeighted: boolean;
  decimalCode: number;
  binaryString: string;
  nodeVoltages: [number, number, number, number]; // [V_N0(A), V_N1(B), V_N2(C), V_N3(D)]
  horizontalCurrentsMa: [number, number, number]; // A->B, B->C, C->D
  terminationCurrentMa: number;
  legCurrentsMa: [number, number, number, number];
  iOutMa: number;
  vOut: number;
  lsbStepV: number;
  fullScaleV: number;
  idealFullScaleStep16V: number;
  gainRatio: number;
  bitDetails: BitDetail[]; // Ordered D (MSB) -> A (LSB)
  truthTable: TruthTableRow[];
}

function solveLinearSystem(a: number[][], b: number[]): number[] {
  const n = b.length;
  const mat = a.map((row, idx) => [...row, b[idx]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(mat[row][col]) > Math.abs(mat[pivotRow][col])) {
        pivotRow = row;
      }
    }
    [mat[col], mat[pivotRow]] = [mat[pivotRow], mat[col]];

    const pivot = mat[col][col];
    for (let j = col; j <= n; j++) {
      mat[col][j] /= pivot;
    }

    for (let row = 0; row < n; row++) {
      if (row !== col) {
        const factor = mat[row][col];
        for (let j = col; j <= n; j++) {
          mat[row][j] -= factor * mat[col][j];
        }
      }
    }
  }

  return mat.map((row) => row[n]);
}

export function codeToBits(code: number): BitArray {
  const clamped = ((Math.round(code) % 16) + 16) % 16;
  return [
    (clamped >> 0) & 1, // A (LSB)
    (clamped >> 1) & 1, // B
    (clamped >> 2) & 1, // C
    (clamped >> 3) & 1, // D (MSB)
  ];
}

export function bitsToCode(bits: BitArray): number {
  return (bits[3] << 3) | (bits[2] << 2) | (bits[1] << 1) | bits[0];
}

export function roundKOhm(val: number): number {
  return Math.round(val * 10) / 10;
}

export function getIdealWeightedResistors(rKOhm: number): BranchResistors {
  return [
    roundKOhm(rKOhm * 8), // R_A (LSB = 8R)
    roundKOhm(rKOhm * 4), // R_B (4R)
    roundKOhm(rKOhm * 2), // R_C (2R)
    roundKOhm(rKOhm),     // R_D (MSB = R)
  ];
}

export function simulateDac(
  mode: DacMode,
  vRef: number,
  rKOhm: number,
  rfKOhm: number,
  bits: BitArray,
  customWeightedResistors: BranchResistors,
  useCustomWeighted: boolean
): DacSimulationResult {
  const [a, b, c, d] = bits;
  const decimalCode = bitsToCode(bits);
  const binaryString = `${d}${c}${b}${a}`;

  if (mode === 'weighted') {
    const activeResistors: BranchResistors = useCustomWeighted
      ? customWeightedResistors
      : getIdealWeightedResistors(rKOhm);

    const legCurrentsMa: [number, number, number, number] = [
      (a * vRef) / activeResistors[0],
      (b * vRef) / activeResistors[1],
      (c * vRef) / activeResistors[2],
      (d * vRef) / activeResistors[3],
    ];

    const iOutMa =
      legCurrentsMa[0] + legCurrentsMa[1] + legCurrentsMa[2] + legCurrentsMa[3];
    const vOut = -iOutMa * rfKOhm;

    // Ideal 1-2-4-8 ratio referenced to R_D (MSB resistor)
    const rMsb = activeResistors[3];
    const gainRatio = -(rfKOhm / rMsb);
    const lsbStepV = -(rfKOhm / activeResistors[0]) * vRef;
    const idealFullScaleStep16V = -(rfKOhm / rMsb) * vRef * 2;

    const truthTable: TruthTableRow[] = Array.from({ length: 16 }, (_, code) => {
      const bitArr = codeToBits(code);
      const currentSum =
        (bitArr[0] * vRef) / activeResistors[0] +
        (bitArr[1] * vRef) / activeResistors[1] +
        (bitArr[2] * vRef) / activeResistors[2] +
        (bitArr[3] * vRef) / activeResistors[3];

      // Ideal calculated value using exact R, 2R, 4R, 8R anchored at R_D
      const idealCurrentSum =
        (vRef / rMsb) *
        (bitArr[3] + bitArr[2] / 2 + bitArr[1] / 4 + bitArr[0] / 8);

      return {
        sNo: code + 1,
        code,
        d: bitArr[3] as 0 | 1,
        c: bitArr[2] as 0 | 1,
        b: bitArr[1] as 0 | 1,
        a: bitArr[0] as 0 | 1,
        binary: code.toString(2).padStart(4, '0'),
        vOutActual: -currentSum * rfKOhm,
        vOutIdeal: -idealCurrentSum * rfKOhm,
      };
    });

    const fullScaleV = truthTable[15].vOutActual;

    const meta = [
      { bitIndex: 3 as const, name: 'D', dName: 'D3', roleLabel: 'MSB', ratio: 'R' },
      { bitIndex: 2 as const, name: 'C', dName: 'D2', roleLabel: '2²', ratio: '2R' },
      { bitIndex: 1 as const, name: 'B', dName: 'D1', roleLabel: '2¹', ratio: '4R' },
      { bitIndex: 0 as const, name: 'A', dName: 'D0', roleLabel: 'LSB', ratio: '8R' },
    ];

    const bitDetails: BitDetail[] = meta.map((m) => {
      const state = (bits[m.bitIndex] ? 1 : 0) as 0 | 1;
      const rVal = activeResistors[m.bitIndex];
      const effectiveGain = rfKOhm / rVal;
      return {
        bitIndex: m.bitIndex,
        name: m.name,
        dName: m.dName,
        roleLabel: m.roleLabel,
        state,
        resistorLabel: useCustomWeighted ? `R_${m.name}` : m.ratio,
        resistorKOhm: rVal,
        weightFraction: `Rf/${rVal.toFixed(1)}k`,
        vContribution: -state * effectiveGain * vRef,
        legCurrentMa: legCurrentsMa[m.bitIndex],
        nodeVoltage: 0,
      };
    });

    return {
      mode,
      vRef,
      rKOhm,
      rfKOhm,
      bits,
      weightedResistors: activeResistors,
      useCustomWeighted,
      decimalCode,
      binaryString,
      nodeVoltages: [0, 0, 0, 0],
      horizontalCurrentsMa: [0, 0, 0],
      terminationCurrentMa: 0,
      legCurrentsMa,
      iOutMa,
      vOut,
      lsbStepV,
      fullScaleV,
      idealFullScaleStep16V,
      gainRatio,
      bitDetails,
      truthTable,
    };
  }

  // R-2R Ladder Inverting Op-Amp Mode
  const [v0, v1, v2] = solveLinearSystem(
    [
      [4, -2, 0],
      [-2, 5, -2],
      [0, -2, 5],
    ],
    [a * vRef, b * vRef, c * vRef]
  );
  const nodeVoltages: [number, number, number, number] = [v0, v1, v2, 0];

  const twoRKOhm = roundKOhm(2 * rKOhm);
  const terminationCurrentMa = nodeVoltages[0] / twoRKOhm;

  const legCurrentsMa: [number, number, number, number] = [
    (a * vRef - nodeVoltages[0]) / twoRKOhm,
    (b * vRef - nodeVoltages[1]) / twoRKOhm,
    (c * vRef - nodeVoltages[2]) / twoRKOhm,
    (d * vRef - nodeVoltages[3]) / twoRKOhm,
  ];

  const horizontalCurrentsMa: [number, number, number] = [
    (nodeVoltages[0] - nodeVoltages[1]) / rKOhm,
    (nodeVoltages[1] - nodeVoltages[2]) / rKOhm,
    (nodeVoltages[2] - nodeVoltages[3]) / rKOhm,
  ];

  const iOutMa = horizontalCurrentsMa[2] + legCurrentsMa[3];
  const gainRatio = -(rfKOhm / rKOhm);
  const vOut = -iOutMa * rfKOhm;

  const lsbStepV = (gainRatio * vRef) / 16;
  const fullScaleV = 15 * lsbStepV;
  const idealFullScaleStep16V = gainRatio * vRef;

  const truthTable: TruthTableRow[] = Array.from({ length: 16 }, (_, code) => {
    const bitArr = codeToBits(code);
    const val = (code / 16) * gainRatio * vRef;
    return {
      sNo: code + 1,
      code,
      d: bitArr[3] as 0 | 1,
      c: bitArr[2] as 0 | 1,
      b: bitArr[1] as 0 | 1,
      a: bitArr[0] as 0 | 1,
      binary: code.toString(2).padStart(4, '0'),
      vOutActual: val,
      vOutIdeal: val,
    };
  });

  const meta = [
    { bitIndex: 3 as const, name: 'D', dName: 'D3', roleLabel: 'MSB', frac: '1/2', dec: 0.5 },
    { bitIndex: 2 as const, name: 'C', dName: 'D2', roleLabel: '2²', frac: '1/4', dec: 0.25 },
    { bitIndex: 1 as const, name: 'B', dName: 'D1', roleLabel: '2¹', frac: '1/8', dec: 0.125 },
    { bitIndex: 0 as const, name: 'A', dName: 'D0', roleLabel: 'LSB', frac: '1/16', dec: 0.0625 },
  ];

  const bitDetails: BitDetail[] = meta.map((m) => {
    const state = (bits[m.bitIndex] ? 1 : 0) as 0 | 1;
    return {
      bitIndex: m.bitIndex,
      name: m.name,
      dName: m.dName,
      roleLabel: m.roleLabel,
      state,
      resistorLabel: '2R',
      resistorKOhm: twoRKOhm,
      weightFraction: m.frac,
      vContribution: state * gainRatio * vRef * m.dec,
      legCurrentMa: legCurrentsMa[m.bitIndex],
      nodeVoltage: nodeVoltages[m.bitIndex],
    };
  });

  return {
    mode,
    vRef,
    rKOhm,
    rfKOhm,
    bits,
    weightedResistors: [twoRKOhm, twoRKOhm, twoRKOhm, twoRKOhm],
    useCustomWeighted: false,
    decimalCode,
    binaryString,
    nodeVoltages,
    horizontalCurrentsMa,
    terminationCurrentMa,
    legCurrentsMa,
    iOutMa,
    vOut,
    lsbStepV,
    fullScaleV,
    idealFullScaleStep16V,
    gainRatio,
    bitDetails,
    truthTable,
  };
}
