import type { FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangTienVnd } from "@/lib/dat-san/types";

export function PaymentCollectForm({
  caDangMoMa,
  phuongThuc,
  onPhuongThucChange,
  soTienThu,
  onSoTienThuChange,
  tienKhachDua,
  onTienKhachDuaChange,
  maThamChieu,
  onMaThamChieuChange,
  tienTraLai,
  isPending,
  onSubmit,
}: {
  readonly caDangMoMa: string | null;
  readonly phuongThuc: "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap";
  readonly onPhuongThucChange: (v: "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap") => void;
  readonly soTienThu: number;
  readonly onSoTienThuChange: (v: number) => void;
  readonly tienKhachDua: number;
  readonly onTienKhachDuaChange: (v: number) => void;
  readonly maThamChieu: string;
  readonly onMaThamChieuChange: (v: string) => void;
  readonly tienTraLai: number;
  readonly isPending: boolean;
  readonly onSubmit: (e: FormEvent) => void;
}) {
  return (
    <Panel className="overflow-hidden">
      <PanelHeader title={`Thu tiền tại quầy (Ca ${caDangMoMa ?? "chưa mở"})`} />
      <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="phuongThuc" className="sm:text-xs">
            Phương thức thu
          </FieldLabel>
          <Select
            id="phuongThuc"
            value={phuongThuc}
            onChange={(e) =>
              onPhuongThucChange(e.target.value as "tien_mat" | "pos_gia_lap" | "qr_tinh_gia_lap")
            }
            className="mt-1"
          >
            <option value="tien_mat">Tiền mặt</option>
            <option value="pos_gia_lap">POS (giả lập)</option>
            <option value="qr_tinh_gia_lap">QR tĩnh (giả lập)</option>
          </Select>
        </div>

        <div>
          <FieldLabel htmlFor="soTienThu" className="sm:text-xs">
            Số tiền thu (VNĐ)
          </FieldLabel>
          <Input
            id="soTienThu"
            type="number"
            mono
            min={1000}
            step={1000}
            value={soTienThu}
            onChange={(e) => onSoTienThuChange(Number(e.target.value))}
            required
            className="mt-1"
          />
        </div>

        {phuongThuc === "tien_mat" ? (
          <>
            <div>
              <FieldLabel htmlFor="tienKhachDua" className="sm:text-xs">
                Tiền khách đưa (VNĐ)
              </FieldLabel>
              <Input
                id="tienKhachDua"
                type="number"
                mono
                min={0}
                step={1000}
                value={tienKhachDua}
                onChange={(e) => onTienKhachDuaChange(Number(e.target.value))}
                required
                className="mt-1"
              />
            </div>
            <div className="flex items-end">
              <div className="w-full border-l-2 border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--ink-secondary)]">
                Tiền trả lại khách:{" "}
                <strong className="font-ledger text-[var(--ink-primary)]">
                  {dinhDangTienVnd(tienTraLai)}
                </strong>
              </div>
            </div>
          </>
        ) : (
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="maThamChieu" className="sm:text-xs">
              Mã tham chiếu giao dịch POS / QR (bắt buộc)
            </FieldLabel>
            <Input
              id="maThamChieu"
              type="text"
              mono
              value={maThamChieu}
              onChange={(e) => onMaThamChieuChange(e.target.value)}
              required
              placeholder="Ví dụ: POS-998811 hoặc VCB-123456"
              className="mt-1"
            />
          </div>
        )}

        <div className="flex justify-end sm:col-span-2">
          <button
            type="submit"
            disabled={isPending || !caDangMoMa || soTienThu <= 0}
            className={buttonClasses({ variant: "accent", size: "md" })}
          >
            {isPending ? "Đang ghi nhận…" : "Xác nhận thu tiền"}
          </button>
        </div>
      </form>
    </Panel>
  );
}
