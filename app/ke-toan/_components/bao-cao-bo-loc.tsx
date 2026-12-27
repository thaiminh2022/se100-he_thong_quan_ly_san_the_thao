import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { congNgayYYYYMMDD, layNgayHienTaiVN } from "@/lib/dat-san/types";
import type { BaoCaoTab, BaoCaoTongHopData } from "./types";

interface PresetLink {
  readonly label: string;
  readonly tuNgay: string;
  readonly denNgay: string;
  readonly loaiKy: "ngay" | "thang";
  readonly active: boolean;
  readonly title?: string;
}

export function BaoCaoBoLoc({
  baoCao,
  tab,
}: {
  readonly baoCao: BaoCaoTongHopData;
  readonly tab: BaoCaoTab;
}) {
  const homNay = layNgayHienTaiVN();
  const bayNgayTruoc = congNgayYYYYMMDD(homNay, -6);
  const dauThang = `${homNay.slice(0, 7)}-01`;

  const presets: readonly PresetLink[] = [
    {
      label: "Hôm nay",
      tuNgay: homNay,
      denNgay: homNay,
      loaiKy: "ngay",
      active: baoCao.tu_ngay === homNay && baoCao.den_ngay === homNay,
    },
    {
      label: "7 ngày qua",
      tuNgay: bayNgayTruoc,
      denNgay: homNay,
      loaiKy: "ngay",
      active: baoCao.tu_ngay === bayNgayTruoc && baoCao.den_ngay === homNay,
    },
    {
      label: "Tháng này",
      tuNgay: dauThang,
      denNgay: homNay,
      loaiKy: "ngay",
      active: baoCao.tu_ngay === dauThang && baoCao.den_ngay === homNay,
    },
    {
      label: "Tuần mẫu (16–22/11/2026)",
      title: "Tuần đối chiếu mẫu (16–22/11/2026)",
      tuNgay: "2026-11-16",
      denNgay: "2026-11-22",
      loaiKy: "ngay",
      active: baoCao.tu_ngay === "2026-11-16" && baoCao.den_ngay === "2026-11-22",
    },
    {
      label: "Ngày lễ (02/09/2026)",
      title: "Ngày lễ mẫu (02/09/2026)",
      tuNgay: "2026-09-02",
      denNgay: "2026-09-02",
      loaiKy: "ngay",
      active: baoCao.tu_ngay === "2026-09-02" && baoCao.den_ngay === "2026-09-02",
    },
    {
      label: "Cả năm 2026",
      tuNgay: "2026-01-01",
      denNgay: "2026-12-31",
      loaiKy: "thang",
      active: baoCao.tu_ngay === "2026-01-01" && baoCao.den_ngay === "2026-12-31",
    },
  ];

  return (
    <Panel className="overflow-hidden">
      <div className="p-4 sm:p-5">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="tab" value={tab} />
          <div>
            <FieldLabel htmlFor="tuNgay" className="sm:text-xs">
              Từ ngày
            </FieldLabel>
            <Input
              id="tuNgay"
              name="tuNgay"
              type="date"
              mono
              defaultValue={baoCao.tu_ngay}
              className="mt-1 w-auto"
            />
          </div>
          <div>
            <FieldLabel htmlFor="denNgay" className="sm:text-xs">
              Đến ngày
            </FieldLabel>
            <Input
              id="denNgay"
              name="denNgay"
              type="date"
              mono
              defaultValue={baoCao.den_ngay}
              className="mt-1 w-auto"
            />
          </div>
          <div>
            <FieldLabel htmlFor="loaiKy" className="sm:text-xs">
              Nhóm theo
            </FieldLabel>
            <Select id="loaiKy" name="loaiKy" defaultValue={baoCao.loai_ky} className="mt-1 w-auto">
              <option value="ngay">Ngày</option>
              <option value="tuan">Tuần</option>
              <option value="thang">Tháng</option>
            </Select>
          </div>
          <button type="submit" className={buttonClasses({ variant: "forest", size: "md" })}>
            Xem báo cáo
          </button>
          <a
            href={`/api/xuat-bao-cao/doanh-thu?tuNgay=${encodeURIComponent(baoCao.tu_ngay)}&denNgay=${encodeURIComponent(baoCao.den_ngay)}&loaiKy=${encodeURIComponent(baoCao.loai_ky)}`}
            download
            className={buttonClasses({ variant: "secondary", size: "md" })}
          >
            Xuất CSV
          </a>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3 text-xs sm:px-5">
        <span className="mr-1 font-semibold text-[var(--ink-muted)]">Chọn nhanh kỳ:</span>
        {presets.map((preset) => (
          <Link
            key={preset.label}
            href={`/ke-toan?tab=${tab}&tuNgay=${preset.tuNgay}&denNgay=${preset.denNgay}&loaiKy=${preset.loaiKy}`}
            title={preset.title}
            className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] border px-3 py-1 font-semibold transition-colors sm:min-h-8 ${
              preset.active
                ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            {preset.label}
          </Link>
        ))}
        <StatusBadge tone="emerald" shape="tag" className="ml-auto">
          Theo kỳ chọn: {baoCao.tu_ngay} → {baoCao.den_ngay}
        </StatusBadge>
      </div>
    </Panel>
  );
}
