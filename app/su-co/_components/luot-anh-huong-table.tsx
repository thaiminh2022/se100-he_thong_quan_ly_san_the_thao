import { buttonClasses } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { dinhDangNgayGioVN, type SanItem } from "@/lib/dat-san/types";
import type { LuotAnhHuongRow } from "./types";

interface LuotAnhHuongTableProps {
  readonly luotAnhHuong: readonly LuotAnhHuongRow[];
  readonly sanHoatDong: readonly SanItem[];
  readonly sanDoiMap: Record<string, string>;
  readonly isPending: boolean;
  readonly onChangeSanDoi: (luotDatId: string, sanId: string) => void;
  readonly onXuLy: (
    item: LuotAnhHuongRow,
    phuongAn: "doi_san_gio" | "huy_hoan_tien" | "cong_vi_diem",
  ) => void;
}

export function LuotAnhHuongTable({
  luotAnhHuong,
  sanHoatDong,
  sanDoiMap,
  isPending,
  onChangeSanDoi,
  onXuLy,
}: LuotAnhHuongTableProps) {
  return (
    <Panel className="overflow-hidden border-[var(--status-amber-line)]">
      <div className="border-b border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] px-6 py-3.5">
        <h2 className="text-base font-bold text-[var(--status-amber)]">
          Lượt đặt tương lai trên sân Bảo trì cần xử lý ({luotAnhHuong.length})
        </h2>
      </div>
      <div tabIndex={0} className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-hairline)] text-left text-sm">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Mã đặt &amp; Sân
              </th>
              <th scope="col" className="px-4 py-2.5">
                Khách hàng
              </th>
              <th scope="col" className="px-4 py-2.5">
                Thời gian
              </th>
              <th scope="col" className="px-4 py-2.5">
                Đổi sang sân
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Phương án xử lý
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {luotAnhHuong.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-2.5">
                  <p className="font-ledger text-xs font-bold text-[var(--ink-primary)]">
                    {item.ma_dat}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">{item.san_ten}</p>
                </td>
                <td className="px-4 py-2.5 text-xs">
                  <p className="font-medium text-[var(--ink-primary)]">{item.khach_ten}</p>
                  <p className="text-[var(--ink-muted)]">{item.khach_email ?? "Không có email"}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 font-ledger text-xs text-[var(--ink-secondary)]">
                  {dinhDangNgayGioVN(item.bat_dau)}
                </td>
                <td className="px-4 py-2.5">
                  <Select
                    controlSize="sm"
                    mono
                    aria-label={`Chọn sân đổi cho lượt ${item.ma_dat}`}
                    value={sanDoiMap[item.id] ?? sanHoatDong[0]?.id ?? ""}
                    onChange={(e) => onChangeSanDoi(item.id, e.target.value)}
                    className="w-auto"
                  >
                    {sanHoatDong.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.ma_san}
                      </option>
                    ))}
                  </Select>
                </td>
                <td className="space-x-1 whitespace-nowrap px-4 py-2.5 text-right">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => onXuLy(item, "doi_san_gio")}
                    className={buttonClasses({ variant: "accent", size: "sm" })}
                  >
                    Đổi sân
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => onXuLy(item, "huy_hoan_tien")}
                    className={buttonClasses({ variant: "danger", size: "sm" })}
                  >
                    Hủy &amp; Hoàn 100%
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => onXuLy(item, "cong_vi_diem")}
                    className={buttonClasses({ variant: "forest", size: "sm" })}
                  >
                    Cộng điểm bù
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
