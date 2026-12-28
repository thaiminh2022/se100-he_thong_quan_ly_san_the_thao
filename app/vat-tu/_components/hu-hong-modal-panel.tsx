"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { ImageAttachmentPicker } from "@/components/ui/image-attachment-picker";
import { Panel } from "@/components/ui/panel";
import { DenBuDungCu, type MucDoHuHong } from "@/domain/den-bu-dung-cu";
import type { PhieuThueDangMoRow } from "./types";

interface HuHongModalPanelProps {
  readonly target: PhieuThueDangMoRow;
  readonly isPending: boolean;
  readonly onClose: () => void;
  readonly onConfirm: (payload: {
    readonly phieuThueId: string;
    readonly tinhTrang: "hu_hong" | "mat";
    readonly mucDoHuHong: MucDoHuHong;
    readonly mucDenXacNhan: number;
    readonly xacNhanDenBu: boolean;
    readonly lyDo: string;
    readonly bangChung: string;
    readonly anhDinhKem: readonly string[];
  }) => void;
}

const denBuCalc = new DenBuDungCu();

export function HuHongModalPanel({ target, isPending, onClose, onConfirm }: HuHongModalPanelProps) {
  const [mucDoHuHong, setMucDoHuHong] = useState<MucDoHuHong>("nang");
  const [mucDenXacNhan, setMucDenXacNhan] = useState(() =>
    denBuCalc.deXuatMucDen({
      giaTriMuaMoi: target.gia_tri_mua_moi,
      tienCocMacDinh: target.tien_coc_mac_dinh,
      giaThue: target.gia_thue,
      soLuong: target.so_luong,
      mucDo: "nang",
    }),
  );
  const [xacNhanDenBu, setXacNhanDenBu] = useState(false);
  const [lyDoHuHong, setLyDoHuHong] = useState("");
  const [bangChungHuHong, setBangChungHuHong] = useState("");
  const [anhDinhKem, setAnhDinhKem] = useState<readonly string[]>([]);

  return (
    <Panel className="border-2 border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[var(--status-crimson)]">
          Xử lý dụng cụ hư hỏng / mất: <span className="font-ledger">{target.ma_phieu_thue}</span> ·{" "}
          {target.ten_hang}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold text-[var(--status-crimson)] underline cursor-pointer"
        >
          Đóng
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 text-sm">
        <div>
          <FieldLabel htmlFor="mucDoHuHong">Mức độ hư hỏng</FieldLabel>
          <Select
            id="mucDoHuHong"
            value={mucDoHuHong}
            onChange={(e) => {
              const md = e.target.value as MucDoHuHong;
              setMucDoHuHong(md);
              setMucDenXacNhan(
                denBuCalc.deXuatMucDen({
                  giaTriMuaMoi: target.gia_tri_mua_moi,
                  tienCocMacDinh: target.tien_coc_mac_dinh,
                  giaThue: target.gia_thue,
                  soLuong: target.so_luong,
                  mucDo: md,
                }),
              );
            }}
            className="mt-1"
          >
            <option value="nhe">Hư hỏng nhẹ (30% khấu hao)</option>
            <option value="nang">Hư hỏng nặng (70% khấu hao)</option>
            <option value="mat">Mất dụng cụ (100% khấu hao)</option>
          </Select>
        </div>
        <div>
          <FieldLabel htmlFor="mucDenXacNhan">Mức đền bù đề xuất / xác nhận (VNĐ)</FieldLabel>
          <Input
            id="mucDenXacNhan"
            type="number"
            min={0}
            step={1000}
            value={mucDenXacNhan}
            onChange={(e) => setMucDenXacNhan(Number(e.target.value))}
            mono
            className="mt-1"
          />
        </div>
        <div>
          <FieldLabel htmlFor="bangChungHuHong">Chứng cứ / Ghi nhận hiện trường</FieldLabel>
          <Input
            id="bangChungHuHong"
            type="text"
            value={bangChungHuHong}
            onChange={(e) => setBangChungHuHong(e.target.value)}
            placeholder="Ảnh biên bản / mô tả vết hỏng"
            className="mt-1"
          />
        </div>
      </div>
      <div>
        <FieldLabel htmlFor="lyDoHuHong">Lý do hư hỏng / mất</FieldLabel>
        <Input
          id="lyDoHuHong"
          type="text"
          value={lyDoHuHong}
          onChange={(e) => setLyDoHuHong(e.target.value)}
          placeholder="Ví dụ: Gãy khung vợt trong lúc sử dụng"
          className="mt-1"
        />
      </div>
      <ImageAttachmentPicker
        folder="bao-hong"
        value={anhDinhKem}
        onChange={setAnhDinhKem}
        disabled={isPending}
        label="Ảnh minh chứng hư hỏng (tùy chọn)"
      />
      <label className="flex items-center gap-2 text-sm font-medium text-[var(--status-crimson)] cursor-pointer">
        <input
          type="checkbox"
          checked={xacNhanDenBu}
          onChange={(e) => setXacNhanDenBu(e.target.checked)}
          className="h-4 w-4 rounded border-[var(--border-control)]"
        />
        Nhân viên xác nhận mức đền bù này để trừ tồn kho, lập phiếu báo hỏng và cộng vào hóa đơn
        lượt <span className="font-ledger">{target.ma_dat}</span>
      </label>
      <button
        type="button"
        disabled={isPending || !xacNhanDenBu || !lyDoHuHong.trim()}
        onClick={() =>
          onConfirm({
            phieuThueId: target.id,
            tinhTrang: mucDoHuHong === "mat" ? "mat" : "hu_hong",
            mucDoHuHong,
            mucDenXacNhan,
            xacNhanDenBu,
            lyDo: lyDoHuHong,
            bangChung: bangChungHuHong,
            anhDinhKem,
          })
        }
        className={buttonClasses({ variant: "danger", size: "md" })}
      >
        {isPending ? "Đang xử lý…" : "Xác nhận lập phiếu báo hỏng & cộng hóa đơn"}
      </button>
    </Panel>
  );
}
