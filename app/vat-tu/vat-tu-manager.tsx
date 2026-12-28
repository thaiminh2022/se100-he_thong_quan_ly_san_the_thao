"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastNotice, type ToastMessage } from "@/components/ui/toast";
import type { MucDoHuHong } from "@/domain/den-bu-dung-cu";
import { nhanTraDungCuAction } from "@/lib/hoa-don/actions";
import {
  capNhatYeuCauBoSungAction,
  lapPhieuKhoAction,
  taoYeuCauBoSungKhoAction,
  xuLyHuHongDungCuAction,
} from "@/lib/vat-tu/actions";
import { BangPhuVatTu } from "./_components/bang-phu-vat-tu";
import { HuHongModalPanel } from "./_components/hu-hong-modal-panel";
import { PhieuKhoForm } from "./_components/phieu-kho-form";
import { TonKhoTable } from "./_components/ton-kho-table";
import type {
  HangHoaKhoRow,
  PhieuBaoHongRow,
  PhieuKhoLichSuRow,
  PhieuThueDangMoRow,
  YeuCauBoSungRow,
} from "./_components/types";
import { YeuCauBoSungPanel } from "./_components/yeu-cau-bo-sung-panel";

export type {
  HangHoaKhoRow,
  PhieuBaoHongRow,
  PhieuKhoLichSuRow,
  PhieuThueDangMoRow,
  YeuCauBoSungRow,
};

interface VatTuManagerProps {
  readonly laChuTrungTam: boolean;
  readonly matHang: readonly HangHoaKhoRow[];
  readonly dangThue: readonly PhieuThueDangMoRow[];
  readonly lichSuPhieu: readonly PhieuKhoLichSuRow[];
  readonly yeuCauBoSung: readonly YeuCauBoSungRow[];
  readonly phieuBaoHong: readonly PhieuBaoHongRow[];
}

export function VatTuManager({
  laChuTrungTam,
  matHang,
  dangThue,
  lichSuPhieu,
  yeuCauBoSung,
  phieuBaoHong,
}: VatTuManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [huHongTarget, setHuHongTarget] = useState<PhieuThueDangMoRow | null>(null);
  const [xacNhanTra, setXacNhanTra] = useState<{ phieuThueId: string; maDat: string } | null>(null);
  const [xacNhanYeuCau, setXacNhanYeuCau] = useState<{
    yeuCauId: string;
    trangThai: "da_duyet" | "tu_choi" | "da_nhap_kho";
  } | null>(null);

  function handleLapPhieu(
    payload: {
      readonly loaiPhieu: "nhap" | "xuat" | "bao_hong";
      readonly hangHoaId: string;
      readonly soLuong: number;
      readonly donGia: number;
      readonly ghiChu: string;
    },
    onSuccess: () => void,
  ) {
    startTransition(async () => {
      const kq = await lapPhieuKhoAction(payload);
      if (!kq.ok) {
        setToast({ ok: false, msg: kq.thongBao });
        return;
      }
      setToast({ ok: true, msg: `Đã lập phiếu ${kq.maPhieu} thành công.` });
      onSuccess();
      router.refresh();
    });
  }

  function thucHienNhanTra(phieuThueId: string, maDat: string) {
    setXacNhanTra(null);
    startTransition(async () => {
      const kq = await nhanTraDungCuAction({
        phieuThueId,
        maDat,
        hoanCoc: true,
      });
      if (!kq.ok) {
        setToast({ ok: false, msg: kq.thongBao });
        return;
      }
      setToast({ ok: true, msg: "Đã cập nhật trạng thái trả dụng cụ." });
      router.refresh();
    });
  }

  function handleConfirmHuHong(payload: {
    readonly phieuThueId: string;
    readonly tinhTrang: "hu_hong" | "mat";
    readonly mucDoHuHong: MucDoHuHong;
    readonly mucDenXacNhan: number;
    readonly xacNhanDenBu: boolean;
    readonly lyDo: string;
    readonly bangChung: string;
    readonly anhDinhKem: readonly string[];
  }) {
    startTransition(async () => {
      const res = await xuLyHuHongDungCuAction(payload);
      if (!res.ok) {
        setToast({ ok: false, msg: res.thongBao });
        return;
      }
      setToast({ ok: true, msg: res.thongBao });
      setHuHongTarget(null);
      router.refresh();
    });
  }

  function handleTaoYeuCauBoSung(
    payload: {
      readonly hangHoaId: string;
      readonly soLuongDeXuat: number;
      readonly ghiChu: string;
    },
    onSuccess: () => void,
  ) {
    startTransition(async () => {
      const res = await taoYeuCauBoSungKhoAction(payload);
      if (!res.ok) {
        setToast({ ok: false, msg: res.thongBao });
        return;
      }
      setToast({ ok: true, msg: res.thongBao });
      onSuccess();
      router.refresh();
    });
  }

  function thucHienCapNhatYeuCau(
    yeuCauId: string,
    trangThai: "da_duyet" | "tu_choi" | "da_nhap_kho",
  ) {
    setXacNhanYeuCau(null);
    startTransition(async () => {
      const res = await capNhatYeuCauBoSungAction({
        yeuCauId,
        trangThai,
      });
      setToast({ ok: res.ok, msg: res.thongBao });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <PhieuKhoForm matHang={matHang} isPending={isPending} onSubmit={handleLapPhieu} />

      <TonKhoTable matHang={matHang} />

      {huHongTarget ? (
        <HuHongModalPanel
          key={huHongTarget.id}
          target={huHongTarget}
          isPending={isPending}
          onClose={() => setHuHongTarget(null)}
          onConfirm={handleConfirmHuHong}
        />
      ) : null}

      <YeuCauBoSungPanel
        laChuTrungTam={laChuTrungTam}
        matHang={matHang}
        yeuCauBoSung={yeuCauBoSung}
        isPending={isPending}
        onCreate={handleTaoYeuCauBoSung}
        onUpdateStatus={(yeuCauId, trangThai) => setXacNhanYeuCau({ yeuCauId, trangThai })}
      />

      <BangPhuVatTu
        phieuBaoHong={phieuBaoHong}
        dangThue={dangThue}
        lichSuPhieu={lichSuPhieu}
        isPending={isPending}
        onNhanTra={(phieuThueId, maDat) => setXacNhanTra({ phieuThueId, maDat })}
        onOpenHuHong={setHuHongTarget}
      />

      <ToastNotice thongBao={toast} onClose={() => setToast(null)} />

      <ConfirmDialog
        open={Boolean(xacNhanTra)}
        title="Xác nhận nhận trả dụng cụ?"
        description={
          xacNhanTra
            ? `Xác nhận khách của lượt đặt ${xacNhanTra.maDat} đã trả đủ dụng cụ nguyên vẹn và hoàn cọc dụng cụ?`
            : ""
        }
        confirmLabel="Xác nhận nhận trả"
        tone="primary"
        isPending={isPending}
        onCancel={() => setXacNhanTra(null)}
        onConfirm={() => {
          if (xacNhanTra) thucHienNhanTra(xacNhanTra.phieuThueId, xacNhanTra.maDat);
        }}
      />

      <ConfirmDialog
        open={Boolean(xacNhanYeuCau)}
        title={
          xacNhanYeuCau?.trangThai === "tu_choi"
            ? "Từ chối yêu cầu bổ sung kho?"
            : xacNhanYeuCau?.trangThai === "da_nhap_kho"
              ? "Xác nhận đã nhập kho?"
              : "Duyệt yêu cầu bổ sung kho?"
        }
        description={
          xacNhanYeuCau?.trangThai === "tu_choi"
            ? "Từ chối đề xuất nhập bổ sung vật tư này? Thao tác không thể hoàn tác."
            : xacNhanYeuCau?.trangThai === "da_nhap_kho"
              ? "Đánh dấu đề xuất bổ sung này đã hoàn tất, tự động lập phiếu nhập kho và cộng số lượng vào tồn kho?"
              : "Xác nhận phê duyệt đề xuất nhập bổ sung vật tư này?"
        }
        confirmLabel={
          xacNhanYeuCau?.trangThai === "tu_choi"
            ? "Xác nhận từ chối"
            : xacNhanYeuCau?.trangThai === "da_nhap_kho"
              ? "Xác nhận đã nhập kho"
              : "Xác nhận duyệt"
        }
        tone={xacNhanYeuCau?.trangThai === "tu_choi" ? "danger" : "primary"}
        isPending={isPending}
        onCancel={() => setXacNhanYeuCau(null)}
        onConfirm={() => {
          if (xacNhanYeuCau) {
            thucHienCapNhatYeuCau(xacNhanYeuCau.yeuCauId, xacNhanYeuCau.trangThai);
          }
        }}
      />
    </div>
  );
}
