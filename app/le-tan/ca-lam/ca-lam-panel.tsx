"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import { capNhatXuLyChenhLechAction, chotCaLamAction, moCaLamAction } from "@/lib/ca-lam/actions";
import { ChotCaPanel } from "./_components/chot-ca-panel";
import { LichSuCaTable } from "./_components/lich-su-ca-table";
import { MoCaForm } from "./_components/mo-ca-form";
import type { CaLamRow, NhanVienOption } from "./_components/types";

export type { CaLamRow, NhanVienOption };

interface CaLamPanelProps {
  readonly vaiTro: VaiTroNhanVien;
  readonly caDangMo: CaLamRow | null;
  readonly duKienCaMo: {
    readonly tienMat: number;
    readonly pos: number;
    readonly qr: number;
    readonly hoan: number;
  };
  readonly lichSuCa: readonly CaLamRow[];
  readonly danhSachNhanVien: readonly NhanVienOption[];
}

export function CaLamPanel({
  vaiTro,
  caDangMo,
  duKienCaMo,
  lichSuCa,
  danhSachNhanVien,
}: CaLamPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);
  const [choXacNhanChotCa, setChoXacNhanChotCa] = useState<{
    readonly caLamId: string;
    readonly thucTeTienMat: number;
    readonly thucTePos: number;
    readonly thucTeQr: number;
    readonly lyDoChenhLech: string;
    readonly nguoiPhuTrachId: string;
    readonly ghiChu: string;
  } | null>(null);

  const coTheMoCa = vaiTro === "chu_trung_tam" || vaiTro === "le_tan";
  const coTheXuLyChenhLech = vaiTro === "chu_trung_tam" || vaiTro === "ke_toan";

  function handleMoCa(payload: { readonly tienMatDauCa: number; readonly ghiChu: string }) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await moCaLamAction(payload);
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã mở ca ${String(kq.duLieu["ma_ca"] ?? "")}.`);
      router.refresh();
    });
  }

  function handleChotCa(payload: {
    readonly caLamId: string;
    readonly thucTeTienMat: number;
    readonly thucTePos: number;
    readonly thucTeQr: number;
    readonly lyDoChenhLech: string;
    readonly nguoiPhuTrachId: string;
    readonly ghiChu: string;
  }) {
    setLoi(null);
    setThongBao(null);
    setChoXacNhanChotCa(payload);
  }

  function thucHienChotCa() {
    if (!choXacNhanChotCa) return;
    const payload = choXacNhanChotCa;
    startTransition(async () => {
      const kq = await chotCaLamAction(payload);
      setChoXacNhanChotCa(null);
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã chốt ca ${caDangMo?.ma_ca ?? ""} thành công.`);
      router.refresh();
    });
  }

  function handleDanhDauDaXuLy(caId: string) {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await capNhatXuLyChenhLechAction({
        caLamId: caId,
        trangThaiXuLy: "da_xu_ly",
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã cập nhật trạng thái xử lý chênh lệch.");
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

      {!caDangMo && coTheMoCa ? <MoCaForm isPending={isPending} onSubmit={handleMoCa} /> : null}

      {caDangMo ? (
        <ChotCaPanel
          key={caDangMo.id}
          caDangMo={caDangMo}
          duKienCaMo={duKienCaMo}
          danhSachNhanVien={danhSachNhanVien}
          isPending={isPending}
          onSubmit={handleChotCa}
        />
      ) : null}

      <LichSuCaTable
        lichSuCa={lichSuCa}
        coTheXuLyChenhLech={coTheXuLyChenhLech}
        isPending={isPending}
        onDanhDauDaXuLy={handleDanhDauDaXuLy}
      />

      <ConfirmDialog
        open={Boolean(choXacNhanChotCa)}
        title="Xác nhận chốt ca làm"
        description={`Bạn chắc chắn muốn chốt ca ${caDangMo?.ma_ca ?? ""}? Sau khi chốt, số liệu đối soát ca sẽ được khóa và không thể mở lại.`}
        confirmLabel="Xác nhận chốt ca"
        cancelLabel="Quay lại"
        tone="danger"
        isPending={isPending}
        onConfirm={thucHienChotCa}
        onCancel={() => setChoXacNhanChotCa(null)}
      />
    </div>
  );
}
