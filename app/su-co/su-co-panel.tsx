"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { dinhDangNgayGioVN, type SanItem } from "@/lib/dat-san/types";
import {
  capNhatTicketSuCoAction,
  taoTicketSuCoAction,
  xuLyLuotBiAnhHuongAction,
} from "@/lib/su-co/actions";

export interface SuCoRow {
  readonly id: string;
  readonly ma_ticket: string;
  readonly san_id: string;
  readonly vi_tri_chi_tiet: string;
  readonly muc_do: "thap" | "trung_binh" | "nghiem_trong";
  readonly chan_dat_san: boolean;
  readonly mo_ta: string;
  readonly trang_thai: "moi" | "dang_xu_ly" | "da_khac_phuc";
  readonly nguoi_bao_ten: string;
  readonly chi_phi: number;
  readonly ket_qua_xu_ly: string | null;
  readonly created_at: string;
  readonly san?: { readonly ma_san: string; readonly ten_san: string } | null;
}

export interface LuotAnhHuongRow {
  readonly id: string;
  readonly ma_dat: string;
  readonly san_id: string;
  readonly bat_dau: string;
  readonly ket_thuc: string;
  readonly trang_thai: string;
  readonly san_ten: string;
  readonly khach_ten: string;
  readonly khach_email: string | null;
}

interface SuCoPanelProps {
  readonly laNhanVien: boolean;
  readonly laQuanLyQuay: boolean;
  readonly danhSachSan: readonly SanItem[];
  readonly danhSachTicket: readonly SuCoRow[];
  readonly luotAnhHuong: readonly LuotAnhHuongRow[];
}

const NHAN_MUC_DO: Record<SuCoRow["muc_do"], string> = {
  thap: "Thấp",
  trung_binh: "Trung bình",
  nghiem_trong: "Nghiêm trọng",
};

const NHAN_TRANG_THAI: Record<SuCoRow["trang_thai"], string> = {
  moi: "Mới báo",
  dang_xu_ly: "Đang xử lý",
  da_khac_phuc: "Đã khắc phục",
};

export function SuCoPanel({
  laNhanVien,
  laQuanLyQuay,
  danhSachSan,
  danhSachTicket,
  luotAnhHuong,
}: SuCoPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);
  const [thongBao, setThongBao] = useState<string | null>(null);

  const [sanId, setSanId] = useState(danhSachSan[0]?.id ?? "");
  const [viTriChiTiet, setViTriChiTiet] = useState("");
  const [mucDo, setMucDo] = useState<"thap" | "trung_binh" | "nghiem_trong">("trung_binh");
  const [moTa, setMoTa] = useState("");
  const [chanDatSan, setChanDatSan] = useState(true);

  const sanHoatDong = danhSachSan.filter((s) => s.trang_thai !== "bao_tri");
  const [sanDoiMap, setSanDoiMap] = useState<Record<string, string>>({});

  function handleTaoTicket(e: React.FormEvent) {
    e.preventDefault();
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await taoTicketSuCoAction({
        sanId,
        viTriChiTiet,
        mucDo,
        moTa,
        chanDatSan,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(
        `Đã tạo ticket ${String(kq.duLieu["ma_ticket"] ?? "")}. Số lượt tương lai bị ảnh hưởng: ${String(kq.duLieu["so_luot_anh_huong"] ?? 0)}.`,
      );
      setViTriChiTiet("");
      setMoTa("");
      router.refresh();
    });
  }

  function handleCapNhatTicket(suCoId: string, trangThai: "dang_xu_ly" | "da_khac_phuc") {
    setLoi(null);
    setThongBao(null);
    startTransition(async () => {
      const kq = await capNhatTicketSuCoAction({
        suCoId,
        trangThai,
        ketQuaXuLy: trangThai === "da_khac_phuc" ? "Đã kiểm tra và khắc phục xong" : undefined,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao("Đã cập nhật trạng thái ticket sự cố.");
      router.refresh();
    });
  }

  function handleXuLyAnhHuong(
    item: LuotAnhHuongRow,
    phuongAn: "doi_san_gio" | "huy_hoan_tien" | "cong_vi_diem",
  ) {
    setLoi(null);
    setThongBao(null);
    const sanMoiId = sanDoiMap[item.id] ?? sanHoatDong[0]?.id;

    if (phuongAn === "doi_san_gio" && !sanMoiId) {
      setLoi("Không có sân trống khác khả dụng để đổi.");
      return;
    }

    startTransition(async () => {
      const kq = await xuLyLuotBiAnhHuongAction({
        sanId: item.san_id,
        luotDatId: item.id,
        maDat: item.ma_dat,
        phuongAn,
        sanMoiId: phuongAn === "doi_san_gio" ? sanMoiId : undefined,
        batDauMoiIso: phuongAn === "doi_san_gio" ? item.bat_dau : undefined,
        ketThucMoiIso: phuongAn === "doi_san_gio" ? item.ket_thuc : undefined,
        khachEmail: item.khach_email,
      });
      if (!kq.ok) {
        setLoi(kq.thongBao);
        return;
      }
      setThongBao(`Đã xử lý lượt ${item.ma_dat} (${phuongAn}).`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {loi ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {loi}
        </div>
      ) : null}
      {thongBao ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {thongBao}
        </div>
      ) : null}

      {/* Form báo sự cố (G2) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Báo cáo sự cố sân (G2)</h2>
        <form onSubmit={handleTaoTicket} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sanSuCo" className="block text-xs font-semibold text-slate-700">
              Sân gặp sự cố
            </label>
            <select
              id="sanSuCo"
              value={sanId}
              onChange={(e) => setSanId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {danhSachSan.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ma_san} – {s.ten_san} ({s.trang_thai})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mucDoSuCo" className="block text-xs font-semibold text-slate-700">
              Mức độ
            </label>
            <select
              id="mucDoSuCo"
              value={mucDo}
              onChange={(e) => setMucDo(e.target.value as "thap" | "trung_binh" | "nghiem_trong")}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="thap">Thấp</option>
              <option value="trung_binh">Trung bình</option>
              <option value="nghiem_trong">Nghiêm trọng</option>
            </select>
          </div>

          <div>
            <label htmlFor="viTriSuCo" className="block text-xs font-semibold text-slate-700">
              Vị trí chi tiết
            </label>
            <input
              id="viTriSuCo"
              type="text"
              value={viTriChiTiet}
              onChange={(e) => setViTriChiTiet(e.target.value)}
              required
              placeholder="Ví dụ: Lưới giữa sân / Đèn góc trái"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={chanDatSan}
                onChange={(e) => setChanDatSan(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              Chuyển sân sang Bảo trì &amp; chặn đặt mới
            </label>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="moTaSuCo" className="block text-xs font-semibold text-slate-700">
              Mô tả chi tiết sự cố
            </label>
            <textarea
              id="moTaSuCo"
              rows={2}
              value={moTa}
              onChange={(e) => setMoTa(e.target.value)}
              required
              placeholder="Mô tả tình trạng hư hỏng..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Đang gửi..." : "Gửi ticket sự cố"}
            </button>
          </div>
        </form>
      </section>

      {/* Lượt đặt tương lai bị ảnh hưởng khi sân đang Bảo trì (G3, T10) */}
      {laQuanLyQuay && luotAnhHuong.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-amber-300 bg-white shadow-xs">
          <div className="border-b border-amber-200 bg-amber-50 px-6 py-4">
            <h2 className="text-base font-bold text-amber-950">
              Lượt đặt tương lai trên sân Bảo trì cần xử lý ({luotAnhHuong.length}) · G3, T10
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã đặt &amp; Sân</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">Đổi sang sân</th>
                  <th className="px-4 py-3 text-right">Phương án xử lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {luotAnhHuong.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold text-slate-900">{item.ma_dat}</p>
                      <p className="text-xs text-slate-600">{item.san_ten}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-900">{item.khach_ten}</p>
                      <p className="text-slate-500">{item.khach_email ?? "Không có email"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {dinhDangNgayGioVN(item.bat_dau)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={sanDoiMap[item.id] ?? sanHoatDong[0]?.id ?? ""}
                        onChange={(e) =>
                          setSanDoiMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        {sanHoatDong.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.ma_san}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleXuLyAnhHuong(item, "doi_san_gio")}
                        className="rounded bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Đổi sân
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleXuLyAnhHuong(item, "huy_hoan_tien")}
                        className="rounded bg-rose-600 px-2 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Hủy &amp; Hoàn 100%
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleXuLyAnhHuong(item, "cong_vi_diem")}
                        className="rounded bg-sky-600 px-2 py-1 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                      >
                        Cộng điểm bù
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Danh sách ticket sự cố */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Danh sách ticket sự cố</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã &amp; Sân</th>
                <th className="px-4 py-3">Vị trí &amp; Mô tả</th>
                <th className="px-4 py-3">Mức độ</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Người báo</th>
                {laNhanVien ? <th className="px-4 py-3 text-right">Xử lý</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {danhSachTicket.map((sc) => (
                <tr key={sc.id}>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-semibold text-slate-900">{sc.ma_ticket}</p>
                    <p className="text-xs text-slate-600">
                      {sc.san ? `${sc.san.ma_san} – ${sc.san.ten_san}` : sc.san_id}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-slate-900">{sc.vi_tri_chi_tiet}</p>
                    <p className="text-slate-600">{sc.mo_ta}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">{NHAN_MUC_DO[sc.muc_do]}</td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    {NHAN_TRANG_THAI[sc.trang_thai]}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p>{sc.nguoi_bao_ten}</p>
                    <p>{dinhDangNgayGioVN(sc.created_at)}</p>
                  </td>
                  {laNhanVien ? (
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      {sc.trang_thai === "moi" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleCapNhatTicket(sc.id, "dang_xu_ly")}
                          className="rounded border border-sky-300 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
                        >
                          Tiếp nhận
                        </button>
                      ) : null}
                      {laQuanLyQuay && sc.trang_thai !== "da_khac_phuc" ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleCapNhatTicket(sc.id, "da_khac_phuc")}
                          className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Đã khắc phục
                        </button>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              ))}
              {danhSachTicket.length === 0 ? (
                <tr>
                  <td colSpan={laNhanVien ? 6 : 5} className="px-4 py-8 text-center text-slate-500">
                    Chưa có ticket sự cố nào.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
