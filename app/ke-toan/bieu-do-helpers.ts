export interface DiemDuLieuBieuDo {
  readonly nhan: string;
  readonly giaTri: number;
  readonly phuDe?: string;
}

export interface CotSvg {
  readonly nhan: string;
  readonly giaTri: number;
  readonly phuDe?: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly centerX: number;
}

export interface MocTrucY {
  readonly giaTri: number;
  readonly y: number;
}

export interface BoCucBieuDoSvg {
  readonly width: number;
  readonly height: number;
  readonly plotLeft: number;
  readonly plotRight: number;
  readonly baselineY: number;
  readonly maxTick: number;
  readonly ticks: readonly MocTrucY[];
  readonly bars: readonly CotSvg[];
}

export function dinhDangNhanTrucVnd(giaTri: number): string {
  if (giaTri <= 0) return "0";
  if (giaTri >= 1_000_000) {
    const trieu = Math.round((giaTri / 1_000_000) * 10) / 10;
    const text = Number.isInteger(trieu) ? String(trieu) : trieu.toFixed(1).replace(".", ",");
    return `${text}tr`;
  }
  if (giaTri >= 1_000) {
    return `${Math.round(giaTri / 1_000)}k`;
  }
  return String(Math.round(giaTri));
}

function tinhMocTranDep(maxVal: number): number {
  if (maxVal <= 0) return 0;
  const bac = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const heSo = maxVal / bac;
  const heSoDep = heSo <= 1 ? 1 : heSo <= 2 ? 2 : heSo <= 5 ? 5 : 10;
  return heSoDep * bac;
}

export function tinhBoCucCotSvg(
  duLieu: readonly DiemDuLieuBieuDo[],
  width: number,
  height: number,
): BoCucBieuDoSvg {
  const plotLeft = 52;
  const plotRight = width - 16;
  const plotTop = 18;
  const baselineY = height - 34;
  const plotWidth = Math.max(1, plotRight - plotLeft);
  const plotHeight = Math.max(1, baselineY - plotTop);

  if (duLieu.length === 0) {
    return {
      width,
      height,
      plotLeft,
      plotRight,
      baselineY,
      maxTick: 0,
      ticks: [],
      bars: [],
    };
  }

  const maxRaw = Math.max(0, ...duLieu.map((d) => d.giaTri));
  const maxTick = tinhMocTranDep(maxRaw);

  const ticks: MocTrucY[] =
    maxTick > 0
      ? [0, 1, 2, 3].map((i) => {
          const giaTri = Math.round((maxTick * i) / 3);
          const y = baselineY - (plotHeight * i) / 3;
          return { giaTri, y };
        })
      : [{ giaTri: 0, y: baselineY }];

  const step = plotWidth / duLieu.length;
  const barWidth = Math.min(48, Math.max(10, step * 0.62));

  const bars: CotSvg[] = duLieu.map((d, idx) => {
    const val = Math.max(0, d.giaTri);
    const ratio = maxTick > 0 ? Math.min(1, val / maxTick) : 0;
    const barHeight = ratio * plotHeight;
    const centerX = plotLeft + step * idx + step / 2;
    const x = centerX - barWidth / 2;
    const y = baselineY - barHeight;
    return {
      nhan: d.nhan,
      giaTri: val,
      phuDe: d.phuDe,
      x,
      y,
      width: barWidth,
      height: barHeight,
      centerX,
    };
  });

  return {
    width,
    height,
    plotLeft,
    plotRight,
    baselineY,
    maxTick,
    ticks,
    bars,
  };
}
