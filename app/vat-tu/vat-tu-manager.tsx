"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);
  const [huHongTarget, setHuHongTarget] = useState<PhieuThueDangMoRow | null>(null);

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
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await lapPhieuKhoAction(payload);
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã lập phiếu ${kq.maPhieu} thành công.`);
      onSuccess();
      router.refresh();
    });
  }

  function handleNhanTra(phieuThueId: string, maDat: string) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await nhanTraDungCuAction({
        phieuThueId,
        maDat,
        hoanCoc: true,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã cập nhật trạng thái trả dụng cụ.");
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
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const res = await xuLyHuHongDungCuAction(payload);
      if (!res.ok) {
        setLoi(res.thongBao);
        return;
      }
      setThongBao(res.thongBao);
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
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const res = await taoYeuCauBoSungKhoAction(payload);
      if (!res.ok) {
        setLoi(res.thongBao);
        return;
      }
      setThongBao(res.thongBao);
      onSuccess();
      router.refresh();
    });
  }

  function handleDuyetYeuCau(yeuCauId: string) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const res = await capNhatYeuCauBoSungAction({
        yeuCauId,
        trangThai: "da_duyet",
      });
      if (res.ok) setThongBao(res.thongBao);
      else setLoi(res.thongBao);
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
        onApprove={handleDuyetYeuCau}
      />

      <BangPhuVatTu
        phieuBaoHong={phieuBaoHong}
        dangThue={dangThue}
        lichSuPhieu={lichSuPhieu}
        isPending={isPending}
        onNhanTra={handleNhanTra}
        onOpenHuHong={setHuHongTarget}
      />
    </div>
  );
}
