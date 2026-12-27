import { dinhDangTienVnd } from "@/lib/dat-san/types";
import { dinhDangNhanTrucVnd, tinhBoCucCotSvg, type DiemDuLieuBieuDo } from "./bieu-do-helpers";

interface BieuDoDoanhThuProps {
  readonly tieuDe: string;
  readonly duLieu: readonly DiemDuLieuBieuDo[];
  readonly tone?: "emerald" | "forest";
  readonly height?: number;
}

export function BieuDoDoanhThu({
  tieuDe,
  duLieu,
  tone = "emerald",
  height = 190,
}: BieuDoDoanhThuProps) {
  if (duLieu.length === 0) {
    return null;
  }

  // Giữ bề rộng hợp lý khi nhiều kỳ (vd: 30 ngày) để trục X không bị chồng nhãn.
  const viewWidth = Math.max(420, Math.min(960, duLieu.length * 64 + 68));
  const layout = tinhBoCucCotSvg(duLieu, viewWidth, height);
  const barFill = tone === "forest" ? "var(--forest-primary)" : "var(--emerald-accent)";
  const showValueLabels = duLieu.length <= 8;
  const labelEvery = duLieu.length > 14 ? 3 : duLieu.length > 9 ? 2 : 1;
  const tongGiaTri = duLieu.reduce((sum, item) => sum + Math.max(0, item.giaTri), 0);

  return (
    <figure className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pt-4 pb-3">
      <figcaption className="sr-only">
        {tieuDe}. Tổng cộng {dinhDangTienVnd(tongGiaTri)} trên {duLieu.length} cột dữ liệu.
      </figcaption>
      <div tabIndex={0} className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          role="img"
          aria-label={`${tieuDe} – tổng ${dinhDangTienVnd(tongGiaTri)}`}
          className="h-auto w-full min-w-[360px]"
          style={{ maxHeight: `${height + 24}px` }}
        >
          {layout.ticks.map((tick) => (
            <g key={tick.giaTri}>
              <line
                x1={layout.plotLeft}
                x2={layout.plotRight}
                y1={tick.y}
                y2={tick.y}
                stroke="var(--border-hairline)"
                strokeWidth="1"
              />
              <text
                x={layout.plotLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                fill="var(--ink-muted)"
                fontSize="11"
                className="font-ledger"
              >
                {dinhDangNhanTrucVnd(tick.giaTri)}
              </text>
            </g>
          ))}

          {layout.bars.map((bar, idx) => {
            const hienNhanX = idx % labelEvery === 0 || idx === layout.bars.length - 1;
            const nhanRutGon = bar.nhan.length > 12 ? `${bar.nhan.slice(0, 11)}…` : bar.nhan;
            return (
              <g key={`${bar.nhan}-${idx}`}>
                <rect
                  x={bar.x}
                  y={bar.y}
                  width={bar.width}
                  height={bar.height}
                  rx="2"
                  fill={barFill}
                >
                  <title>
                    {bar.nhan}: {dinhDangTienVnd(bar.giaTri)}
                    {bar.phuDe ? ` (${bar.phuDe})` : ""}
                  </title>
                </rect>

                {showValueLabels && bar.giaTri > 0 ? (
                  <text
                    x={bar.centerX}
                    y={Math.max(12, bar.y - 5)}
                    textAnchor="middle"
                    fill="var(--ink-secondary)"
                    fontSize="11"
                    fontWeight="600"
                    className="font-ledger"
                  >
                    {dinhDangNhanTrucVnd(bar.giaTri)}
                  </text>
                ) : null}

                {hienNhanX ? (
                  <text
                    x={bar.centerX}
                    y={layout.baselineY + 18}
                    textAnchor="middle"
                    fill="var(--ink-secondary)"
                    fontSize="11"
                  >
                    {nhanRutGon}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}
