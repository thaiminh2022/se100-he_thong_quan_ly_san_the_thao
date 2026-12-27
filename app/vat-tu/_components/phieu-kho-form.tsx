"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { HangHoaKhoRow } from "./types";

interface PhieuKhoFormProps {
  readonly matHang: readonly HangHoaKhoRow[];
  readonly isPending: boolean;
  readonly onSubmit: (
    payload: {
      readonly loaiPhieu: "nhap" | "xuat" | "bao_hong";
      readonly hangHoaId: string;
      readonly soLuong: number;
      readonly donGia: number;
      readonly ghiChu: string;
    },
    onSuccess: () => void,
  ) => void;
}

export function PhieuKhoForm({ matHang, isPending, onSubmit }: PhieuKhoFormProps) {
  const [loaiPhieu, setLoaiPhieu] = useState<"nhap" | "xuat" | "bao_hong">("nhap");
  const [hangHoaId, setHangHoaId] = useState(matHang[0]?.id ?? "");
  const [soLuong, setSoLuong] = useState(1);
  const [donGia, setDonGia] = useState(0);
  const [ghiChu, setGhiChu] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hangHoaId) return;
    onSubmit({ loaiPhieu, hangHoaId, soLuong, donGia, ghiChu }, () => setGhiChu(""));
  }

  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Lập phiếu biến động kho (Nhập / Xuất / Báo hỏng)" />
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div>
          <FieldLabel htmlFor="loaiPhieu">Loại phiếu</FieldLabel>
          <Select
            id="loaiPhieu"
            value={loaiPhieu}
            onChange={(e) => setLoaiPhieu(e.target.value as "nhap" | "xuat" | "bao_hong")}
            className="mt-1"
          >
            <option value="nhap">Phiếu nhập kho</option>
            <option value="xuat">Phiếu xuất kho</option>
            <option value="bao_hong">Phiếu báo hỏng/mất</option>
          </Select>
        </div>

        <div className="lg:col-span-2">
          <FieldLabel htmlFor="hangHoaId">Mặt hàng / Dụng cụ</FieldLabel>
          <Select
            id="hangHoaId"
            value={hangHoaId}
            onChange={(e) => setHangHoaId(e.target.value)}
            className="mt-1"
          >
            {matHang.map((m) => (
              <option key={m.id} value={m.id}>
                {m.ma_hang} – {m.ten_hang} (tồn {m.ton_kho}, khả dụng {m.so_luong_kha_dung})
              </option>
            ))}
          </Select>
        </div>

        <div>
          <FieldLabel htmlFor="soLuongKho">Số lượng</FieldLabel>
          <Input
            id="soLuongKho"
            type="number"
            min={1}
            value={soLuong}
            onChange={(e) => setSoLuong(Number(e.target.value))}
            required
            mono
            className="mt-1"
          />
        </div>

        <div>
          <FieldLabel htmlFor="donGiaKho">Đơn giá (VNĐ)</FieldLabel>
          <Input
            id="donGiaKho"
            type="number"
            min={0}
            step={1000}
            value={donGia}
            onChange={(e) => setDonGia(Number(e.target.value))}
            required
            mono
            className="mt-1"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-4">
          <FieldLabel htmlFor="ghiChuKho">Ghi chú / Lý do biến động</FieldLabel>
          <Input
            id="ghiChuKho"
            type="text"
            value={ghiChu}
            onChange={(e) => setGhiChu(e.target.value)}
            placeholder="Ví dụ: Nhập bổ sung nước suối đầu tuần"
            className="mt-1"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={isPending || matHang.length === 0}
            className={buttonClasses({ variant: "forest", size: "md", className: "w-full" })}
          >
            {isPending ? "Đang lưu…" : "Ghi nhận phiếu kho"}
          </button>
        </div>
      </form>
    </Panel>
  );
}
