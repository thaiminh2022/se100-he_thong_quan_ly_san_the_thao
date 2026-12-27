import type { FormEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangTienVnd } from "@/lib/dat-san/types";
import type { HangHoaOption } from "./types";

export function PosAndRentalForms({
  hangBanDut,
  hangChoThue,
  fbId,
  onFbIdChange,
  fbSoLuong,
  onFbSoLuongChange,
  thueId,
  onThueIdChange,
  thueSoLuong,
  onThueSoLuongChange,
  isPending,
  onSubmitFb,
  onSubmitThue,
}: {
  readonly hangBanDut: readonly HangHoaOption[];
  readonly hangChoThue: readonly HangHoaOption[];
  readonly fbId: string;
  readonly onFbIdChange: (v: string) => void;
  readonly fbSoLuong: number;
  readonly onFbSoLuongChange: (v: number) => void;
  readonly thueId: string;
  readonly onThueIdChange: (v: string) => void;
  readonly thueSoLuong: number;
  readonly onThueSoLuongChange: (v: number) => void;
  readonly isPending: boolean;
  readonly onSubmitFb: (e: FormEvent) => void;
  readonly onSubmitThue: (e: FormEvent) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Panel className="overflow-hidden">
        <PanelHeader title="Bán nước / F&B" />
        <form onSubmit={onSubmitFb} className="space-y-3 p-4 sm:p-5">
          <div>
            <FieldLabel htmlFor="chon-hang-fb" className="sm:text-xs">
              Mặt hàng
            </FieldLabel>
            <Select
              id="chon-hang-fb"
              aria-label="Mặt hàng"
              value={fbId}
              onChange={(e) => onFbIdChange(e.target.value)}
              className="mt-1"
            >
              {hangBanDut.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.ten_hang} ({dinhDangTienVnd(h.gia_ban)} · còn {h.so_luong_kha_dung})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="so-luong-fb" className="sm:text-xs">
              Số lượng bán
            </FieldLabel>
            <Input
              id="so-luong-fb"
              type="number"
              mono
              min={1}
              aria-label="Số lượng bán"
              value={fbSoLuong}
              onChange={(e) => onFbSoLuongChange(Number(e.target.value))}
              className="mt-1"
            />
          </div>
          <button
            type="submit"
            disabled={isPending || hangBanDut.length === 0}
            className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
          >
            Thêm vào hóa đơn
          </button>
        </form>
      </Panel>

      <Panel className="overflow-hidden">
        <PanelHeader title="Cho thuê dụng cụ" />
        <form onSubmit={onSubmitThue} className="space-y-3 p-4 sm:p-5">
          <div>
            <FieldLabel htmlFor="chon-dung-cu" className="sm:text-xs">
              Dụng cụ
            </FieldLabel>
            <Select
              id="chon-dung-cu"
              aria-label="Dụng cụ"
              value={thueId}
              onChange={(e) => onThueIdChange(e.target.value)}
              className="mt-1"
            >
              {hangChoThue.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.ten_hang} (thuê {dinhDangTienVnd(h.gia_thue)} · còn {h.so_luong_kha_dung})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="so-luong-thue" className="sm:text-xs">
              Số lượng thuê
            </FieldLabel>
            <Input
              id="so-luong-thue"
              type="number"
              mono
              min={1}
              aria-label="Số lượng thuê"
              value={thueSoLuong}
              onChange={(e) => onThueSoLuongChange(Number(e.target.value))}
              className="mt-1"
            />
          </div>
          <button
            type="submit"
            disabled={isPending || hangChoThue.length === 0}
            className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
          >
            Lập phiếu thuê
          </button>
        </form>
      </Panel>
    </div>
  );
}
