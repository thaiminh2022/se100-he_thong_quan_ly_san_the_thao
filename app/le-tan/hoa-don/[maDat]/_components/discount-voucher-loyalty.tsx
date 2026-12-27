import type { FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";

export function DiscountVoucherLoyalty({
  tenGiamGia,
  onTenGiamGiaChange,
  maGiamGia,
  onMaGiamGiaChange,
  soTienGiam,
  onSoTienGiamChange,
  maVoucherInput,
  onMaVoucherInputChange,
  coTheTichDiem,
  isPending,
  onSubmitGiamGia,
  onApDungVoucher,
  onTichDiem,
}: {
  readonly tenGiamGia: string;
  readonly onTenGiamGiaChange: (v: string) => void;
  readonly maGiamGia: string;
  readonly onMaGiamGiaChange: (v: string) => void;
  readonly soTienGiam: number;
  readonly onSoTienGiamChange: (v: number) => void;
  readonly maVoucherInput: string;
  readonly onMaVoucherInputChange: (v: string) => void;
  readonly coTheTichDiem: boolean;
  readonly isPending: boolean;
  readonly onSubmitGiamGia: (e: FormEvent) => void;
  readonly onApDungVoucher: () => void;
  readonly onTichDiem: () => void;
}) {
  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Giảm giá, Voucher & Tích điểm" />
      <div className="space-y-5 p-4 sm:p-5">
        <div className="space-y-2">
          <FieldLabel htmlFor="ma-voucher-hoa-don" className="sm:text-xs">
            Áp dụng mã Voucher đã duyệt
          </FieldLabel>
          <div className="flex gap-2">
            <Input
              id="ma-voucher-hoa-don"
              type="text"
              mono
              value={maVoucherInput}
              onChange={(e) => onMaVoucherInputChange(e.target.value)}
              placeholder="Nhập mã voucher…"
              className="flex-1 uppercase"
            />
            <button
              type="button"
              disabled={isPending || !maVoucherInput.trim()}
              onClick={onApDungVoucher}
              className={buttonClasses({ variant: "accent", size: "md" })}
            >
              Áp dụng
            </button>
          </div>
        </div>

        <form
          onSubmit={onSubmitGiamGia}
          className="space-y-3 border-t border-[var(--border-hairline)] pt-4"
        >
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            Giảm giá trực tiếp tại quầy
          </p>
          <div>
            <FieldLabel htmlFor="ten-giam-gia" className="sm:text-xs">
              Tên khoản giảm
            </FieldLabel>
            <Input
              id="ten-giam-gia"
              type="text"
              value={tenGiamGia}
              onChange={(e) => onTenGiamGiaChange(e.target.value)}
              placeholder="Tên khoản giảm"
              className="mt-1"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="ma-giam-gia" className="sm:text-xs">
                Mã (nếu có)
              </FieldLabel>
              <Input
                id="ma-giam-gia"
                type="text"
                mono
                value={maGiamGia}
                onChange={(e) => onMaGiamGiaChange(e.target.value)}
                placeholder="Mã (nếu có)"
                className="mt-1"
              />
            </div>
            <div>
              <FieldLabel htmlFor="so-tien-giam" className="sm:text-xs">
                Số tiền (VNĐ)
              </FieldLabel>
              <Input
                id="so-tien-giam"
                type="number"
                mono
                min={1000}
                step={1000}
                value={soTienGiam}
                onChange={(e) => onSoTienGiamChange(Number(e.target.value))}
                placeholder="Số tiền"
                className="mt-1"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={isPending || soTienGiam <= 0}
            className={buttonClasses({ variant: "secondary", size: "md", className: "w-full" })}
          >
            Áp dụng giảm giá
          </button>
        </form>

        {coTheTichDiem ? (
          <div className="border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              disabled={isPending}
              onClick={onTichDiem}
              className={buttonClasses({
                variant: "secondary",
                size: "md",
                className: "w-full",
              })}
            >
              Chốt tích điểm hội viên
            </button>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
