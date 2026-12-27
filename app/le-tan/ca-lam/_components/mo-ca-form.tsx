"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";

interface MoCaFormProps {
  readonly isPending: boolean;
  readonly onSubmit: (payload: { readonly tienMatDauCa: number; readonly ghiChu: string }) => void;
}

export function MoCaForm({ isPending, onSubmit }: MoCaFormProps) {
  const [tienMatDauCa, setTienMatDauCa] = useState(500000);
  const [ghiChuMoCa, setGhiChuMoCa] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({ tienMatDauCa, ghiChu: ghiChuMoCa });
  }

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Mở ca làm mới"
        description="Bạn cần mở ca trước khi thực hiện thu tiền mặt, POS hoặc QR tĩnh tại quầy."
      />
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="tienMatDauCa" className="sm:text-xs">
            Tiền mặt đầu ca (VNĐ)
          </FieldLabel>
          <Input
            id="tienMatDauCa"
            type="number"
            min={0}
            step={1000}
            mono
            value={tienMatDauCa}
            onChange={(e) => setTienMatDauCa(Number(e.target.value))}
            className="mt-1"
          />
        </div>
        <div>
          <FieldLabel htmlFor="ghiChuMoCa" className="sm:text-xs">
            Ghi chú mở ca
          </FieldLabel>
          <Input
            id="ghiChuMoCa"
            type="text"
            value={ghiChuMoCa}
            onChange={(e) => setGhiChuMoCa(e.target.value)}
            placeholder="Ví dụ: Ca sáng"
            className="mt-1"
          />
        </div>
        <div className="flex justify-end sm:col-span-2">
          <button
            type="submit"
            disabled={isPending}
            className={buttonClasses({ variant: "accent", size: "md" })}
          >
            {isPending ? "Đang mở ca…" : "Mở ca làm"}
          </button>
        </div>
      </form>
    </Panel>
  );
}
