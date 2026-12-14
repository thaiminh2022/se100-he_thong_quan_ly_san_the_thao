"use client";

import { useState, useTransition } from "react";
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
      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
        <p className="font-semibold text-slate-800">
          Đánh giá của bạn: {"★".repeat(daDanhGia.so_sao)} ({daDanhGia.so_sao}/5) ·{" "}
          <span className="text-emerald-700">
            {daDanhGia.trang_thai === "da_phan_hoi" ? "Đã phản hồi" : "Chờ xử lý"}
          </span>
        </p>
        <p className="text-slate-700">{daDanhGia.noi_dung}</p>
        {daDanhGia.phan_hoi_quan_ly ? (
          <p className="text-emerald-800">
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
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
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
          className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs"
        >
          <div className="flex items-center gap-3">
            <label htmlFor={`sao-${luotDatId}`} className="font-semibold text-slate-700">
              Số sao:
            </label>
            <select
              id={`sao-${luotDatId}`}
              value={soSao}
              onChange={(e) => setSoSao(Number(e.target.value))}
              className="rounded border border-slate-300 bg-white px-2 py-1"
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
            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
          />
          {ketQua ? (
            <p className={ketQua.ok ? "text-emerald-700" : "text-rose-700"}>{ketQua.msg}</p>
          ) : null}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isPending}
              className="rounded bg-emerald-700 px-3 py-1 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
            >
              {isPending ? "Đang gửi..." : "Gửi đánh giá"}
            </button>
            <button
              type="button"
              onClick={() => setMoForm(false)}
              className="rounded border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
