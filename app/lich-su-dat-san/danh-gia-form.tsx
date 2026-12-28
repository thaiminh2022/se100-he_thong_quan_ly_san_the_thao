"use client";

import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/field";
import {
  ImageAttachmentGallery,
  ImageAttachmentPicker,
} from "@/components/ui/image-attachment-picker";
import { guiDanhGiaAction } from "@/lib/tai-khoan/actions";

export function DanhGiaForm({
  luotDatId,
  daDanhGia,
}: {
  readonly luotDatId: string;
  readonly daDanhGia: {
    readonly so_sao: number;
    readonly noi_dung: string;
    readonly trang_thai: string;
    readonly phan_hoi_quan_ly: string | null;
    readonly anh_dinh_kem?: readonly string[];
  } | null;
}) {
  const [moForm, setMoForm] = useState(false);
  const [soSao, setSoSao] = useState(5);
  const [noiDung, setNoiDung] = useState("");
  const [anhDinhKem, setAnhDinhKem] = useState<readonly string[]>([]);
  const [ketQua, setKetQua] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  if (daDanhGia) {
    return (
      <div className="mt-3 space-y-1 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs">
        <p className="font-semibold text-[var(--ink-primary)]">
          Đánh giá của bạn: {"★".repeat(daDanhGia.so_sao)} (
          <span className="font-ledger">{daDanhGia.so_sao}/5</span>) ·{" "}
          <span className="text-[var(--emerald-ink)]">
            {daDanhGia.trang_thai === "da_phan_hoi" ? "Đã phản hồi" : "Chờ xử lý"}
          </span>
        </p>
        <p className="text-[var(--ink-secondary)]">{daDanhGia.noi_dung}</p>
        <ImageAttachmentGallery urls={daDanhGia.anh_dinh_kem} />
        {daDanhGia.phan_hoi_quan_ly ? (
          <p className="text-[var(--emerald-ink)]">
            <strong>Quản lý phản hồi:</strong> {daDanhGia.phan_hoi_quan_ly}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-3">
      {!moForm ? (
        <button
          type="button"
          onClick={() => setMoForm(true)}
          className={buttonClasses({
            variant: "secondary",
            size: "sm",
            className:
              "border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] text-[var(--status-amber)] hover:bg-[var(--status-amber-tint)]",
          })}
        >
          Đánh giá
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await guiDanhGiaAction({ luotDatId, soSao, noiDung, anhDinhKem });
              setKetQua({ ok: res.ok, msg: res.thongBao });
              if (res.ok) {
                setAnhDinhKem([]);
                setMoForm(false);
              }
            });
          }}
          className="space-y-2 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs"
        >
          <div className="flex items-center gap-3">
            <label
              htmlFor={`sao-${luotDatId}`}
              className="font-semibold text-[var(--ink-secondary)]"
            >
              Số sao:
            </label>
            <Select
              id={`sao-${luotDatId}`}
              controlSize="sm"
              value={soSao}
              onChange={(e) => setSoSao(Number(e.target.value))}
              className="w-auto"
            >
              {[5, 4, 3, 2, 1].map((s) => (
                <option key={s} value={s}>
                  {s} sao
                </option>
              ))}
            </Select>
          </div>
          <Textarea
            rows={2}
            required
            controlSize="sm"
            aria-label="Nội dung đánh giá"
            value={noiDung}
            onChange={(e) => setNoiDung(e.target.value)}
            placeholder="Nhận xét về mặt sân, đèn, dịch vụ…"
          />
          <ImageAttachmentPicker
            folder="danh-gia"
            value={anhDinhKem}
            onChange={setAnhDinhKem}
            disabled={isPending}
          />
          {ketQua ? (
            <p className={ketQua.ok ? "text-[var(--emerald-ink)]" : "text-[var(--status-crimson)]"}>
              {ketQua.msg}
            </p>
          ) : null}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isPending}
              className={buttonClasses({ variant: "forest", size: "sm" })}
            >
              {isPending ? "Đang gửi…" : "Gửi đánh giá"}
            </button>
            <button
              type="button"
              onClick={() => setMoForm(false)}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Hủy
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
