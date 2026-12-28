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
  readonly matHang: readonly HangHoaKhoRow[];
  readonly dangThue: readonly PhieuThueDangMoRow[];
  readonly lichSuPhieu: readonly PhieuKhoLichSuRow[];
  readonly yeuCauBoSung: readonly YeuCauBoSungRow[];
  readonly phieuBaoHong: readonly PhieuBaoHongRow[];
}

export function VatTuManager({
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
  const [xacNhanDuyetId, setXacNhanDuyetId] = useState<string | null>(null);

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

  function thucHienDuyetYeuCau(yeuCauId: string) {
    setXacNhanDuyetId(null);
    startTransition(async () => {
      const res = await capNhatYeuCauBoSungAction({
        yeuCauId,
        trangThai: "da_duyet",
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
        matHang={matHang}
        yeuCauBoSung={yeuCauBoSung}
        isPending={isPending}
        onCreate={handleTaoYeuCauBoSung}
        onApprove={(id) => setXacNhanDuyetId(id)}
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
        open={Boolean(xacNhanDuyetId)}
        title="Duyệt yêu cầu bổ sung kho?"
        description="Xác nhận phê duyệt đề xuất nhập bổ sung vật tư này?"
        confirmLabel="Xác nhận duyệt"
        tone="primary"
        isPending={isPending}
        onCancel={() => setXacNhanDuyetId(null)}
        onConfirm={() => {
          if (xacNhanDuyetId) thucHienDuyetYeuCau(xacNhanDuyetId);
        }}
      />
    </div>
  );
}
