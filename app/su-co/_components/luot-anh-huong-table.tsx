"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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

type PhuongAnXuLy = "doi_san_gio" | "huy_hoan_tien" | "cong_vi_diem";

export function LuotAnhHuongTable({
  luotAnhHuong,
  sanHoatDong,
  sanDoiMap,
  isPending,
  onChangeSanDoi,
  onXuLy,
}: LuotAnhHuongTableProps) {
  const [choXacNhan, setChoXacNhan] = useState<{
    readonly item: LuotAnhHuongRow;
    readonly phuongAn: PhuongAnXuLy;
  } | null>(null);

  const sanMoiDuocChon = choXacNhan
    ? sanHoatDong.find((s) => s.id === (sanDoiMap[choXacNhan.item.id] ?? sanHoatDong[0]?.id))
    : undefined;

  function moTaXacNhan(): {
    title: string;
    description: string;
    confirmLabel: string;
    tone: "primary" | "danger";
  } {
    if (!choXacNhan) {
      return { title: "", description: "", confirmLabel: "Xác nhận", tone: "primary" };
    }
    const { item, phuongAn } = choXacNhan;
    if (phuongAn === "doi_san_gio") {
      const tenSanMoi = sanMoiDuocChon
        ? `${sanMoiDuocChon.ma_san} (${sanMoiDuocChon.ten_san})`
        : "sân thay thế";
      return {
        title: "Xác nhận đổi sân cho khách",
        description: `Chuyển lượt đặt ${item.ma_dat} của khách ${item.khach_ten} (${dinhDangNgayGioVN(item.bat_dau)}) sang ${tenSanMoi} và gửi thông báo cho khách?`,
        confirmLabel: "Xác nhận đổi sân",
        tone: "primary",
      };
    }
    if (phuongAn === "huy_hoan_tien") {
      return {
        title: "Xác nhận hủy lượt & hoàn 100%",
        description: `Hủy lượt đặt ${item.ma_dat} của khách ${item.khach_ten} và tạo yêu cầu hoàn tiền 100% do sự cố đóng sân? Thao tác này không thể hoàn tác.`,
        confirmLabel: "Hủy & Hoàn 100%",
        tone: "danger",
      };
    }
    return {
      title: "Xác nhận hủy lượt & cộng điểm bù",
      description: `Hủy lượt đặt ${item.ma_dat} của khách ${item.khach_ten} và cộng điểm bù vào tài khoản hội viên do sự cố đóng sân?`,
      confirmLabel: "Xác nhận cộng điểm bù",
      tone: "primary",
    };
  }

  const infoXacNhan = moTaXacNhan();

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
                    onClick={() => setChoXacNhan({ item, phuongAn: "doi_san_gio" })}
                    className={buttonClasses({ variant: "accent", size: "sm" })}
                  >
                    Đổi sân
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setChoXacNhan({ item, phuongAn: "huy_hoan_tien" })}
                    className={buttonClasses({ variant: "danger", size: "sm" })}
                  >
                    Hủy &amp; Hoàn 100%
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setChoXacNhan({ item, phuongAn: "cong_vi_diem" })}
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

      <ConfirmDialog
        open={Boolean(choXacNhan)}
        title={infoXacNhan.title}
        description={infoXacNhan.description}
        confirmLabel={infoXacNhan.confirmLabel}
        cancelLabel="Quay lại"
        tone={infoXacNhan.tone}
        isPending={isPending}
        onConfirm={() => {
          if (choXacNhan) {
            onXuLy(choXacNhan.item, choXacNhan.phuongAn);
          }
          setChoXacNhan(null);
        }}
        onCancel={() => setChoXacNhan(null)}
      />
    </Panel>
  );
}
