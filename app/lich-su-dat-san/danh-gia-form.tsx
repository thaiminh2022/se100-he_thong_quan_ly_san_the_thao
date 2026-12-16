"use client";

import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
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
  } | null;
}) {
  const [moForm, setMoForm] = useState(false);
  const [soSao, setSoSao] = useState(5);
  const [noiDung, setNoiDung] = useState("");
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
          Đánh giá lượt chơi (1–5 sao)
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await guiDanhGiaAction({ luotDatId, soSao, noiDung });
              setKetQua({ ok: res.ok, msg: res.thongBao });
              if (res.ok) {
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
            <select
              id={`sao-${luotDatId}`}
              value={soSao}
              onChange={(e) => setSoSao(Number(e.target.value))}
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2 py-1 text-[var(--ink-primary)]"
            >
              {[5, 4, 3, 2, 1].map((s) => (
                <option key={s} value={s}>
                  {s} sao
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            required
            value={noiDung}
            onChange={(e) => setNoiDung(e.target.value)}
            placeholder="Nhận xét về mặt sân, đèn, dịch vụ..."
            className="w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[var(--ink-primary)]"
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
              {isPending ? "Đang gửi..." : "Gửi đánh giá"}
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
