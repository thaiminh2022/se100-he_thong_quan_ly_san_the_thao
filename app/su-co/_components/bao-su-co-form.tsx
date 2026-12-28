"use client";

import { useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/field";
import { ImageAttachmentPicker } from "@/components/ui/image-attachment-picker";
import { Panel, PanelHeader } from "@/components/ui/panel";
import type { SanItem } from "@/lib/dat-san/types";
import { NHAN_TRANG_THAI_SAN } from "./types";

interface BaoSuCoFormProps {
  readonly laNhanVien: boolean;
  readonly danhSachSan: readonly SanItem[];
  readonly isPending: boolean;
  readonly onSubmit: (
    payload: {
      readonly sanId: string;
      readonly viTriChiTiet: string;
      readonly mucDo: "thap" | "trung_binh" | "nghiem_trong";
      readonly moTa: string;
      readonly chanDatSan: boolean;
      readonly anhDinhKem: readonly string[];
    },
    onSuccess: () => void,
  ) => void;
}

export function BaoSuCoForm({ laNhanVien, danhSachSan, isPending, onSubmit }: BaoSuCoFormProps) {
  const [sanId, setSanId] = useState(danhSachSan[0]?.id ?? "");
  const [viTriChiTiet, setViTriChiTiet] = useState("");
  const [mucDo, setMucDo] = useState<"thap" | "trung_binh" | "nghiem_trong">("trung_binh");
  const [moTa, setMoTa] = useState("");
  const [chanDatSan, setChanDatSan] = useState(true);
  const [anhDinhKem, setAnhDinhKem] = useState<readonly string[]>([]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(
      {
        sanId,
        viTriChiTiet,
        mucDo: laNhanVien ? mucDo : "trung_binh",
        moTa,
        chanDatSan: laNhanVien ? chanDatSan : false,
        anhDinhKem,
      },
      () => {
        setViTriChiTiet("");
        setMoTa("");
        setAnhDinhKem([]);
      },
    );
  }

  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Báo cáo sự cố sân" />
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="sanSuCo" className="sm:text-xs">
            Sân gặp sự cố
          </FieldLabel>
          <Select
            id="sanSuCo"
            value={sanId}
            onChange={(e) => setSanId(e.target.value)}
            className="mt-1"
          >
            {danhSachSan.map((s) => (
              <option key={s.id} value={s.id}>
                {s.ma_san} – {s.ten_san} ({NHAN_TRANG_THAI_SAN[s.trang_thai] ?? s.trang_thai})
              </option>
            ))}
          </Select>
        </div>

        {laNhanVien ? (
          <div>
            <FieldLabel htmlFor="mucDoSuCo" className="sm:text-xs">
              Mức độ
            </FieldLabel>
            <Select
              id="mucDoSuCo"
              value={mucDo}
              onChange={(e) => setMucDo(e.target.value as "thap" | "trung_binh" | "nghiem_trong")}
              className="mt-1"
            >
              <option value="thap">Thấp</option>
              <option value="trung_binh">Trung bình</option>
              <option value="nghiem_trong">Nghiêm trọng</option>
            </Select>
          </div>
        ) : null}

        <div>
          <FieldLabel htmlFor="viTriSuCo" className="sm:text-xs">
            Vị trí chi tiết
          </FieldLabel>
          <Input
            id="viTriSuCo"
            type="text"
            value={viTriChiTiet}
            onChange={(e) => setViTriChiTiet(e.target.value)}
            required
            placeholder="Ví dụ: Lưới giữa sân / Đèn góc trái"
            className="mt-1"
          />
        </div>

        {laNhanVien ? (
          <div className="flex items-end pb-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={chanDatSan}
                onChange={(e) => setChanDatSan(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-control)] text-[var(--emerald-accent)]"
              />
              Chuyển sân sang Bảo trì &amp; chặn đặt mới
            </label>
          </div>
        ) : null}

        <div className="sm:col-span-2">
          <FieldLabel htmlFor="moTaSuCo" className="sm:text-xs">
            Mô tả chi tiết sự cố
          </FieldLabel>
          <Textarea
            id="moTaSuCo"
            rows={2}
            value={moTa}
            onChange={(e) => setMoTa(e.target.value)}
            required
            placeholder="Mô tả tình trạng hư hỏng…"
            className="mt-1"
          />
        </div>

        <div className="sm:col-span-2">
          <ImageAttachmentPicker
            folder="su-co"
            value={anhDinhKem}
            onChange={setAnhDinhKem}
            disabled={isPending}
            label="Ảnh hiện trường sự cố (tùy chọn)"
          />
        </div>

        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          {!laNhanVien ? (
            <p className="text-xs text-[var(--ink-secondary)]">
              Lễ tân sẽ kiểm tra, đánh giá mức độ sự cố và chuyển xử lý.
            </p>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={isPending}
            className={buttonClasses({ variant: "danger", size: "md" })}
          >
            {isPending ? "Đang gửi…" : "Gửi ticket sự cố"}
          </button>
        </div>
      </form>
    </Panel>
  );
}
