"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { SanItem } from "@/lib/dat-san/types";
import {
  capNhatTicketSuCoAction,
  taoTicketSuCoAction,
  xacNhanTicketSuCoAction,
  xuLyLuotBiAnhHuongAction,
} from "@/lib/su-co/actions";
import { BaoSuCoForm } from "./_components/bao-su-co-form";
import { LuotAnhHuongTable } from "./_components/luot-anh-huong-table";
import { TicketListTable } from "./_components/ticket-list-table";
import { NHAN_PHUONG_AN_XU_LY, type LuotAnhHuongRow, type SuCoRow } from "./_components/types";

export type { LuotAnhHuongRow, SuCoRow };

interface SuCoPanelProps {
  readonly laNhanVien: boolean;
  readonly laQuanLyQuay: boolean;
  readonly danhSachSan: readonly SanItem[];
  readonly danhSachTicket: readonly SuCoRow[];
  readonly luotAnhHuong: readonly LuotAnhHuongRow[];
}

export function SuCoPanel({
  laNhanVien,
  laQuanLyQuay,
  danhSachSan,
  danhSachTicket,
  luotAnhHuong,
}: SuCoPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);
  const [sanDoiMap, setSanDoiMap] = useState<Record<string, string>>({});

  const sanHoatDong = danhSachSan.filter((s) => s.trang_thai !== "bao_tri");

  function handleTaoTicket(
    payload: {
      readonly sanId: string;
      readonly viTriChiTiet: string;
      readonly mucDo: "thap" | "trung_binh" | "nghiem_trong";
      readonly moTa: string;
      readonly chanDatSan: boolean;
      readonly anhDinhKem: readonly string[];
    },
    onSuccess: () => void,
  ) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await taoTicketSuCoAction(payload);
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      const maTicket = String(kq.duLieu["ma_ticket"] ?? "");
      setThongBao(
        kq.duLieu["cho_xac_nhan"] === true
          ? `Đã gửi ticket ${maTicket}. Lễ tân sẽ kiểm tra và xác nhận trước khi sân chuyển sang Bảo trì.`
          : `Đã tạo ticket ${maTicket}. Số lượt tương lai bị ảnh hưởng: ${String(kq.duLieu["so_luot_anh_huong"] ?? 0)}.`,
      );
      onSuccess();
      router.refresh();
    });
  }

  function handleCapNhatTicket(suCoId: string, trangThai: "dang_xu_ly" | "da_khac_phuc") {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await capNhatTicketSuCoAction({
        suCoId,
        trangThai,
        ketQuaXuLy: trangThai === "da_khac_phuc" ? "Đã kiểm tra và khắc phục xong" : undefined,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã cập nhật trạng thái ticket sự cố.");
      router.refresh();
    });
  }

  function handleXacNhanTicket(
    suCoId: string,
    mucDo: "thap" | "trung_binh" | "nghiem_trong",
    chanDatSan: boolean,
  ) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await xacNhanTicketSuCoAction({ suCoId, mucDo, chanDatSan });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(
        chanDatSan
          ? `Đã phân loại & xác nhận ticket, sân chuyển sang Bảo trì. Số lượt tương lai bị ảnh hưởng: ${String(kq.duLieu["so_luot_anh_huong"] ?? 0)}.`
          : "Đã phân loại mức độ và chuyển ticket sang trạng thái Đang xử lý.",
      );
      router.refresh();
    });
  }

  function handleXuLyAnhHuong(
    item: LuotAnhHuongRow,
    phuongAn: "doi_san_gio" | "huy_hoan_tien" | "cong_vi_diem",
  ) {
    setLoi(null);
    setThongBao(null);
    const sanMoiId = sanDoiMap[item.id] ?? sanHoatDong[0]?.id;

    if (phuongAn === "doi_san_gio" && !sanMoiId) {
      setLoi("Không có sân trống khác khả dụng để đổi.");
      return;
    }

    startTransition(async () => {
      const kq = await xuLyLuotBiAnhHuongAction({
        sanId: item.san_id,
        luotDatId: item.id,
        maDat: item.ma_dat,
        phuongAn,
        sanMoiId: phuongAn === "doi_san_gio" ? sanMoiId : undefined,
        batDauMoiIso: phuongAn === "doi_san_gio" ? item.bat_dau : undefined,
        ketThucMoiIso: phuongAn === "doi_san_gio" ? item.ket_thuc : undefined,
        khachEmail: item.khach_email,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã xử lý lượt ${item.ma_dat} (${NHAN_PHUONG_AN_XU_LY[phuongAn]}).`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {loi ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)]"
        >
          {loi}
        </div>
      ) : null}
      {thongBao ? (
        <div className="rounded-[var(--radius-panel)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] px-4 py-3 text-sm text-[var(--emerald-ink)]">
          {thongBao}
        </div>
      ) : null}

      <BaoSuCoForm
        laNhanVien={laNhanVien}
        danhSachSan={danhSachSan}
        isPending={isPending}
        onSubmit={handleTaoTicket}
      />

      {laQuanLyQuay && luotAnhHuong.length > 0 ? (
        <LuotAnhHuongTable
          luotAnhHuong={luotAnhHuong}
          sanHoatDong={sanHoatDong}
          sanDoiMap={sanDoiMap}
          isPending={isPending}
          onChangeSanDoi={(luotDatId, sanId) =>
            setSanDoiMap((prev) => ({ ...prev, [luotDatId]: sanId }))
          }
          onXuLy={handleXuLyAnhHuong}
        />
      ) : null}

      <TicketListTable
        danhSachTicket={danhSachTicket}
        laNhanVien={laNhanVien}
        laQuanLyQuay={laQuanLyQuay}
        isPending={isPending}
        onCapNhatTicket={handleCapNhatTicket}
        onXacNhanTicket={handleXacNhanTicket}
      />
    </div>
  );
}
