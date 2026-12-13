"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { datSanOnlineAction, datSanTaiQuayAction } from "@/lib/dat-san/actions";
import {
  kiemTraKhoangSlotTrong,
  taoDanhSachMocPhut,
  timGioMoCuaTheoNgay,
  tinhDuToanDatSan,
  tinhTrangThaiSlot,
  xacDinhLoaiNgay,
} from "@/lib/dat-san/tinh-toan-lich";
import {
  type BangGiaItem,
  type GioMoCuaItem,
  type GoiYDatSan,
  type KhachHangOption,
  type LichGiuChoItem,
  type LoaiMon,
  NHAN_LOAI_NGAY,
  NHAN_MON,
  NHAN_THU_TRONG_TUAN,
  type SanItem,
  THU_TU_MON,
  type ThamSoDatSan,
  type TrangThaiSlot,
  congNgayYYYYMMDD,
  dinhDangGioVN,
  dinhDangNgayVN,
  dinhDangPhut,
  dinhDangTienVnd,
  layThongTinGioVN,
  layThuTrongTuanVN,
  taoMocThoiGianVN,
} from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/client";

export interface ThongTinNguoiDungLuoi {
  readonly loai: "khach_hang" | "nhan_vien";
  readonly hoTen: string;
  readonly vaiTro?: string;
}

interface LuoiLichTrongProps {
  readonly cheDo: "online" | "tai_quay";
  readonly initialNgay: string;
  readonly homNay: string;
  readonly ngayToiDa: string;
  readonly initialNowIso: string;
  readonly initialMon?: LoaiMon | "tat_ca";
  readonly cacSan: readonly SanItem[];
  readonly bangGia: readonly BangGiaItem[];
  readonly gioMoCua: readonly GioMoCuaItem[];
  readonly ngayLe: readonly string[];
  readonly thamSo: ThamSoDatSan;
  readonly initialLichGiuCho: readonly LichGiuChoItem[];
  readonly nguoiDung: ThongTinNguoiDungLuoi | null;
  readonly danhSachKhachHang?: readonly KhachHangOption[];
}

const MAU_SLOT: Record<
  TrangThaiSlot,
  { readonly bg: string; readonly nhan: string; readonly ngan: string }
> = {
  trong: {
    bg: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
    nhan: "Trống",
    ngan: "Trống",
  },
  dang_giu_cho: {
    bg: "border-amber-200 bg-amber-100/90 text-amber-900",
    nhan: "Đang giữ chỗ",
    ngan: "Giữ chỗ",
  },
  da_dat: {
    bg: "border-rose-200 bg-rose-100 text-rose-900",
    nhan: "Đã đặt",
    ngan: "Đã đặt",
  },
  bao_tri: {
    bg: "border-slate-300 bg-slate-200 text-slate-600",
    nhan: "Bảo trì",
    ngan: "Bảo trì",
  },
};

export function LuoiLichTrong({
  cheDo,
  initialNgay,
  homNay,
  ngayToiDa,
  initialNowIso,
  initialMon = "tat_ca",
  cacSan: initialCacSan,
  bangGia,
  gioMoCua,
  ngayLe,
  thamSo,
  initialLichGiuCho,
  nguoiDung,
  danhSachKhachHang = [],
}: LuoiLichTrongProps) {
  const router = useRouter();
  const [cacSan, setCacSan] = useState<readonly SanItem[]>(initialCacSan);
  const [ngay, setNgay] = useState<string>(initialNgay);
  const [monLoc, setMonLoc] = useState<LoaiMon | "tat_ca">(initialMon);
  const [lichGiuCho, setLichGiuCho] = useState<readonly LichGiuChoItem[]>(initialLichGiuCho);
  const [nowMs, setNowMs] = useState<number>(() => new Date(initialNowIso).getTime());
  const [dangTaiNgay, setDangTaiNgay] = useState(false);
  const [trangThaiRealtime, setTrangThaiRealtime] = useState<
    "dang_ket_noi" | "da_ket_noi" | "mat_ket_noi"
  >("dang_ket_noi");

  // Lựa chọn đặt sân
  const [sanIdChon, setSanIdChon] = useState<string>("");
  const [tuPhutChon, setTuPhutChon] = useState<number | null>(null);
  const [denPhutChon, setDenPhutChon] = useState<number | null>(null);
  const [dongYDieuKhoan, setDongYDieuKhoan] = useState(false);
  const [ghiChu, setGhiChu] = useState("");

  // Thông tin khách khi lễ tân đặt hộ tại quầy
  const [loaiKhach, setLoaiKhach] = useState<"tai_khoan" | "vang_lai">("vang_lai");
  const [timKhach, setTimKhach] = useState("");
  const [khachHangId, setKhachHangId] = useState<string>(danhSachKhachHang[0]?.id ?? "");
  const [khachVangLaiHoTen, setKhachVangLaiHoTen] = useState("");
  const [khachVangLaiSdt, setKhachVangLaiSdt] = useState("");

  // Phản hồi đặt sân & gợi ý xung đột
  const [loiDatSan, setLoiDatSan] = useState<string | null>(null);
  const [cacGoiY, setCacGoiY] = useState<readonly GoiYDatSan[]>([]);
  const [isPending, startTransition] = useTransition();

  const ngayRef = useRef(ngay);
  useEffect(() => {
    ngayRef.current = ngay;
  }, [ngay]);

  const taiLichGiuChoTheoNgay = useCallback(async (ngayCanTai: string) => {
    const supabase = createClient();
    const batDauIso = taoMocThoiGianVN(ngayCanTai, 0).toISOString();
    const ketThucIso = taoMocThoiGianVN(ngayCanTai, 24 * 60).toISOString();
    const { data, error } = await supabase
      .from("lich_giu_cho")
      .select("id, san_id, bat_dau, ket_thuc, trang_thai, het_han_giu_cho")
      .lt("bat_dau", ketThucIso)
      .gt("ket_thuc", batDauIso)
      .order("bat_dau", { ascending: true });

    if (!error && data && ngayRef.current === ngayCanTai) {
      setLichGiuCho(data as readonly LichGiuChoItem[]);
    }
  }, []);

  const taiDanhSachSan = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("san")
      .select(
        "id, ma_san, ten_san, loai_mon, suc_chua, vi_tri, trang_thai, dem_ve_sinh_phut, ghi_chu",
      )
      .order("ma_san", { ascending: true });

    if (!error && data) {
      setCacSan(data as readonly SanItem[]);
    }
  }, []);

  // Cập nhật đồng hồ mỗi 15 giây để giữ chỗ hết hạn tự giải phóng trên giao diện
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => clearInterval(timer);
  }, []);

  // Đăng ký Supabase Realtime cho public.lich_giu_cho và public.san
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`luoi-lich-trong-${cheDo}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "lich_giu_cho" },
        (payload) => {
          if (payload.eventType === "DELETE" && payload.old && typeof payload.old.id === "string") {
            const deletedId = payload.old.id;
            setLichGiuCho((prev) => prev.filter((item) => item.id !== deletedId));
          }
          void taiLichGiuChoTheoNgay(ngayRef.current);
        },
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "san" }, () => {
        void taiDanhSachSan();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setTrangThaiRealtime("da_ket_noi");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setTrangThaiRealtime("mat_ket_noi");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [cheDo, taiDanhSachSan, taiLichGiuChoTheoNgay]);

  const doiNgay = async (ngayMoi: string) => {
    if (!ngayMoi || ngayMoi < homNay || ngayMoi > ngayToiDa) return;
    setNgay(ngayMoi);
    setTuPhutChon(null);
    setDenPhutChon(null);
    setLoiDatSan(null);
    setCacGoiY([]);
    setDangTaiNgay(true);
    try {
      await taiLichGiuChoTheoNgay(ngayMoi);
    } finally {
      setDangTaiNgay(false);
    }
  };

  const sanLoc = useMemo(
    () => (monLoc === "tat_ca" ? cacSan : cacSan.filter((s) => s.loai_mon === monLoc)),
    [cacSan, monLoc],
  );

  const gioMoNgay = useMemo(() => timGioMoCuaTheoNgay(gioMoCua, ngay), [gioMoCua, ngay]);

  const cacMocPhut = useMemo(() => {
    if (!gioMoNgay || !gioMoNgay.dang_mo_cua) return [];
    return taoDanhSachMocPhut(
      gioMoNgay.gio_mo_phut,
      gioMoNgay.gio_dong_phut,
      thamSo.buocThoiGianPhut,
    );
  }, [gioMoNgay, thamSo.buocThoiGianPhut]);

  const lichTheoSan = useMemo(() => {
    const map = new Map<string, LichGiuChoItem[]>();
    for (const item of lichGiuCho) {
      const list = map.get(item.san_id) ?? [];
      list.push(item);
      map.set(item.san_id, list);
    }
    return map;
  }, [lichGiuCho]);

  const sanDangChon = useMemo(
    () => cacSan.find((s) => s.id === sanIdChon) ?? null,
    [cacSan, sanIdChon],
  );

  const loaiNgayDangXem = useMemo(() => xacDinhLoaiNgay(ngay, ngayLe), [ngay, ngayLe]);
  const thuDangXem = NHAN_THU_TRONG_TUAN[layThuTrongTuanVN(ngay)] ?? "";

  const duToan = useMemo(() => {
    if (!sanDangChon || tuPhutChon === null || denPhutChon === null || tuPhutChon >= denPhutChon) {
      return null;
    }
    return tinhDuToanDatSan({
      loaiMon: sanDangChon.loai_mon,
      bangGia,
      ngayLe,
      thamSo,
      ngayYYYYMMDD: ngay,
      tuPhut: tuPhutChon,
      denPhut: denPhutChon,
      nowMs,
    });
  }, [bangGia, denPhutChon, ngay, ngayLe, nowMs, sanDangChon, thamSo, tuPhutChon]);

  const danhSachKhachLoc = useMemo(() => {
    const tuKhoa = timKhach.trim().toLowerCase();
    if (!tuKhoa) return danhSachKhachHang;
    return danhSachKhachHang.filter(
      (kh) =>
        kh.ho_ten.toLowerCase().includes(tuKhoa) ||
        kh.ma_khach.toLowerCase().includes(tuKhoa) ||
        (kh.so_dien_thoai ?? "").includes(tuKhoa) ||
        (kh.email ?? "").toLowerCase().includes(tuKhoa),
    );
  }, [danhSachKhachHang, timKhach]);

  const chonSlot = (san: SanItem, phut: number) => {
    setLoiDatSan(null);
    setCacGoiY([]);
    const buoc = thamSo.buocThoiGianPhut;
    const lichCuaSan = lichTheoSan.get(san.id) ?? [];

    // Nếu bấm lại vào cùng sân đang chọn và bấm một mốc sau mốc bắt đầu -> mở rộng khoảng chọn
    if (sanIdChon === san.id && tuPhutChon !== null && denPhutChon !== null && phut > tuPhutChon) {
      const denMoi = phut + buoc;
      if (
        kiemTraKhoangSlotTrong({
          san,
          lichCuaSan,
          ngayYYYYMMDD: ngay,
          tuPhut: tuPhutChon,
          denPhut: denMoi,
          buocPhut: buoc,
          nowMs,
        })
      ) {
        setDenPhutChon(denMoi);
        return;
      }
    }

    // Mặc định chọn 60 phút (2 slot) nếu slot kế tiếp cũng trống, ngược lại 30 phút (1 slot)
    setSanIdChon(san.id);
    setTuPhutChon(phut);
    const denHaiSlot = phut + buoc * 2;
    const coTheChonHaiSlot =
      gioMoNgay !== null &&
      denHaiSlot <= gioMoNgay.gio_dong_phut &&
      kiemTraKhoangSlotTrong({
        san,
        lichCuaSan,
        ngayYYYYMMDD: ngay,
        tuPhut: phut,
        denPhut: denHaiSlot,
        buocPhut: buoc,
        nowMs,
      });
    setDenPhutChon(coTheChonHaiSlot ? denHaiSlot : phut + buoc);
  };

  const apDungGoiY = (goiY: GoiYDatSan) => {
    const batDauInfo = layThongTinGioVN(goiY.batDau);
    const ketThucInfo = layThongTinGioVN(goiY.ketThuc);
    const denPhut =
      ketThucInfo.ngay !== batDauInfo.ngay && ketThucInfo.phut === 0 ? 1440 : ketThucInfo.phut;

    if (batDauInfo.ngay !== ngay) {
      setNgay(batDauInfo.ngay);
      void taiLichGiuChoTheoNgay(batDauInfo.ngay);
    }
    setSanIdChon(goiY.sanId);
    setTuPhutChon(batDauInfo.phut);
    setDenPhutChon(denPhut);
    setLoiDatSan(null);
    setCacGoiY([]);
  };

  const cacThoiLuongHopLe = useMemo(() => {
    if (!gioMoNgay || tuPhutChon === null) return [thamSo.buocThoiGianPhut];
    const buoc = thamSo.buocThoiGianPhut;
    const toiDa = Math.min(240, gioMoNgay.gio_dong_phut - tuPhutChon);
    const ds: number[] = [];
    for (let tl = buoc; tl <= toiDa; tl += buoc) {
      ds.push(tl);
    }
    return ds.length > 0 ? ds : [buoc];
  }, [gioMoNgay, thamSo.buocThoiGianPhut, tuPhutChon]);

  const xuLyDatSan = (e: React.FormEvent) => {
    e.preventDefault();
    setLoiDatSan(null);
    setCacGoiY([]);

    if (!sanDangChon || tuPhutChon === null || denPhutChon === null || tuPhutChon >= denPhutChon) {
      setLoiDatSan("Vui lòng chọn sân và khung giờ muốn đặt trên lưới lịch.");
      return;
    }

    if (!dongYDieuKhoan) {
      setLoiDatSan(
        "Vui lòng đánh dấu xác nhận điều khoản sử dụng và chính sách hủy trước khi đặt sân.",
      );
      return;
    }

    const batDauIso = taoMocThoiGianVN(ngay, tuPhutChon).toISOString();
    const ketThucIso = taoMocThoiGianVN(ngay, denPhutChon).toISOString();

    startTransition(async () => {
      const ketQua =
        cheDo === "online"
          ? await datSanOnlineAction({
              sanId: sanDangChon.id,
              batDauIso,
              ketThucIso,
              xacNhanDieuKhoan: dongYDieuKhoan,
              ghiChu,
            })
          : await datSanTaiQuayAction({
              sanId: sanDangChon.id,
              batDauIso,
              ketThucIso,
              xacNhanDieuKhoan: dongYDieuKhoan,
              loaiKhach,
              khachHangId: loaiKhach === "tai_khoan" ? khachHangId : undefined,
              khachVangLaiHoTen: loaiKhach === "vang_lai" ? khachVangLaiHoTen : undefined,
              khachVangLaiSoDienThoai: loaiKhach === "vang_lai" ? khachVangLaiSdt : undefined,
              ghiChu,
            });

      if (ketQua.ok) {
        router.push(`/dat-san/${encodeURIComponent(ketQua.maDat)}`);
        return;
      }

      setLoiDatSan(ketQua.thongBao);
      setCacGoiY(ketQua.goiY ?? []);
      void taiLichGiuChoTheoNgay(ngay);
    });
  };

  const coTheDatOnline = cheDo === "online" && nguoiDung?.loai === "khach_hang";
  const coTheDatTaiQuay =
    cheDo === "tai_quay" &&
    nguoiDung?.loai === "nhan_vien" &&
    (nguoiDung.vaiTro === "le_tan" || nguoiDung.vaiTro === "chu_trung_tam");

  return (
    <div className="space-y-6">
      {/* Bộ lọc ngày, môn và chú thích trạng thái */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="chon-ngay-lich" className="text-sm font-semibold text-slate-700">
              Ngày chơi (GMT+7):
            </label>
            <input
              id="chon-ngay-lich"
              type="date"
              min={homNay}
              max={ngayToiDa}
              value={ngay}
              onChange={(e) => {
                void doiNgay(e.target.value);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                void doiNgay(homNay);
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                ngay === homNay
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => {
                void doiNgay(congNgayYYYYMMDD(homNay, 1));
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                ngay === congNgayYYYYMMDD(homNay, 1)
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Ngày mai
            </button>
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
              {thuDangXem} · {dinhDangNgayVN(ngay)} · {NHAN_LOAI_NGAY[loaiNgayDangXem]}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
              <span
                className={`h-2 w-2 rounded-full ${
                  trangThaiRealtime === "da_ket_noi"
                    ? "bg-emerald-500"
                    : trangThaiRealtime === "mat_ket_noi"
                      ? "bg-rose-500"
                      : "bg-amber-400"
                }`}
              />
              {trangThaiRealtime === "da_ket_noi"
                ? "Đồng bộ trực tiếp (Realtime)"
                : trangThaiRealtime === "mat_ket_noi"
                  ? "Mất kết nối Realtime"
                  : "Đang kết nối trực tiếp..."}
            </span>
            {dangTaiNgay ? (
              <span className="text-xs font-medium text-slate-500">Đang tải lịch...</span>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo môn">
            <button
              type="button"
              onClick={() => setMonLoc("tat_ca")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                monLoc === "tat_ca"
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Tất cả ({cacSan.length})
            </button>
            {THU_TU_MON.map((mon) => {
              const soLuong = cacSan.filter((s) => s.loai_mon === mon).length;
              return (
                <button
                  key={mon}
                  type="button"
                  onClick={() => setMonLoc(mon)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    monLoc === mon
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {NHAN_MON[mon]} ({soLuong})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700">
            {(["trong", "dang_giu_cho", "da_dat", "bao_tri"] as const).map((tt) => (
              <span key={tt} className="inline-flex items-center gap-1.5">
                <span className={`inline-block h-3.5 w-3.5 rounded border ${MAU_SLOT[tt].bg}`} />
                {MAU_SLOT[tt].nhan}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Lưới lịch trống (sân × khung 30 phút) */}
        <section className="min-w-0 xl:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Lưới lịch sân ngày {dinhDangNgayVN(ngay)}
                </h2>
                <p className="text-xs text-slate-500">
                  {gioMoNgay && gioMoNgay.dang_mo_cua
                    ? `Giờ mở cửa: ${dinhDangPhut(gioMoNgay.gio_mo_phut)} – ${dinhDangPhut(gioMoNgay.gio_dong_phut)} · Bấm vào ô Trống để chọn khung giờ`
                    : "Trung tâm đóng cửa trong ngày này"}
                </p>
              </div>
              <span className="text-xs text-slate-500">Bước {thamSo.buocThoiGianPhut} phút</span>
            </div>

            {!gioMoNgay || !gioMoNgay.dang_mo_cua || cacMocPhut.length === 0 ? (
              <div className="p-6 text-sm text-slate-600">
                Trung tâm tạm đóng cửa vào ngày {dinhDangNgayVN(ngay)}. Vui lòng chọn ngày khác.
              </div>
            ) : sanLoc.length === 0 ? (
              <div className="p-6 text-sm text-slate-600">
                Không có sân nào phù hợp với bộ lọc môn đã chọn.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th
                        scope="col"
                        className="sticky left-0 z-10 min-w-[140px] border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-left font-semibold text-slate-700"
                      >
                        Sân
                      </th>
                      {cacMocPhut.map((phut) => (
                        <th
                          key={phut}
                          scope="col"
                          className="min-w-[54px] border-r border-slate-200 px-1.5 py-2 text-center font-mono font-semibold text-slate-600"
                        >
                          {dinhDangPhut(phut)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sanLoc.map((san) => {
                      const lichCuaSan = lichTheoSan.get(san.id) ?? [];
                      return (
                        <tr key={san.id} className="hover:bg-slate-50/60">
                          <th
                            scope="row"
                            className="sticky left-0 z-10 border-r border-slate-200 bg-white px-3 py-2 text-left align-middle"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-900">
                                {san.ma_san}
                              </span>
                              {san.trang_thai === "bao_tri" ? (
                                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                  Bảo trì
                                </span>
                              ) : null}
                            </div>
                            <p className="truncate text-[11px] font-normal text-slate-500 max-w-[130px]">
                              {san.ten_san}
                            </p>
                          </th>

                          {cacMocPhut.map((phut) => {
                            const slotBatDauMs = taoMocThoiGianVN(ngay, phut).getTime();
                            const slotKetThucMs = taoMocThoiGianVN(
                              ngay,
                              phut + thamSo.buocThoiGianPhut,
                            ).getTime();
                            const trangThai = tinhTrangThaiSlot({
                              san,
                              lichCuaSan,
                              slotBatDauMs,
                              slotKetThucMs,
                              nowMs,
                            });
                            const daQuaGio = slotBatDauMs < nowMs - 60_000;
                            const dangDuocChon =
                              sanIdChon === san.id &&
                              tuPhutChon !== null &&
                              denPhutChon !== null &&
                              phut >= tuPhutChon &&
                              phut < denPhutChon;
                            const coTheBam = trangThai === "trong" && !daQuaGio;
                            const mau = MAU_SLOT[trangThai];
                            const nhanGio = `${dinhDangPhut(phut)}–${dinhDangPhut(phut + thamSo.buocThoiGianPhut)}`;

                            return (
                              <td
                                key={phut}
                                className="border-r border-slate-200 p-1 text-center align-middle"
                              >
                                {coTheBam ? (
                                  <button
                                    type="button"
                                    onClick={() => chonSlot(san, phut)}
                                    data-testid={`slot-${san.ma_san}-${dinhDangPhut(phut)}`}
                                    data-trang-thai={trangThai}
                                    aria-pressed={dangDuocChon}
                                    aria-label={`${san.ma_san} ${nhanGio} ${mau.nhan}`}
                                    title={`${san.ma_san} (${nhanGio}): ${mau.nhan}`}
                                    className={`w-full rounded border px-1 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
                                      dangDuocChon
                                        ? "border-emerald-700 bg-emerald-600 text-white ring-2 ring-emerald-300"
                                        : mau.bg
                                    }`}
                                  >
                                    {dangDuocChon ? "Chọn" : mau.ngan}
                                  </button>
                                ) : (
                                  <span
                                    data-testid={`slot-${san.ma_san}-${dinhDangPhut(phut)}`}
                                    data-trang-thai={
                                      daQuaGio && trangThai === "trong" ? "qua_gio" : trangThai
                                    }
                                    title={`${san.ma_san} (${nhanGio}): ${
                                      daQuaGio && trangThai === "trong" ? "Đã qua giờ" : mau.nhan
                                    }`}
                                    className={`block w-full rounded border px-1 py-2 text-[11px] font-medium ${
                                      daQuaGio && trangThai === "trong"
                                        ? "border-slate-200 bg-slate-100 text-slate-400"
                                        : mau.bg
                                    }`}
                                  >
                                    {daQuaGio && trangThai === "trong" ? "Qua" : mau.ngan}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Bảng thông tin đặt sân, xem trước giá/cọc/chính sách hủy & xác nhận N9 */}
        <aside className="xl:col-span-4">
          <form
            onSubmit={xuLyDatSan}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
          >
            <div className="border-b border-slate-100 pb-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                {cheDo === "tai_quay" ? "Đặt hộ tại quầy" : "Đặt sân trực tuyến"}
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                Xác nhận khung giờ &amp; báo giá
              </h2>
            </div>

            {/* Chọn nhanh sân & giờ (thuận tiện trên di động W6) */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="chon-san-nhanh"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Sân đã chọn
                </label>
                <select
                  id="chon-san-nhanh"
                  value={sanIdChon}
                  onChange={(e) => {
                    const idMoi = e.target.value;
                    setSanIdChon(idMoi);
                    setLoiDatSan(null);
                    setCacGoiY([]);
                    if (!idMoi) {
                      setTuPhutChon(null);
                      setDenPhutChon(null);
                    } else if (tuPhutChon === null && cacMocPhut.length > 0) {
                      const mocDau = cacMocPhut[0]!;
                      setTuPhutChon(mocDau);
                      setDenPhutChon(mocDau + thamSo.buocThoiGianPhut);
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  <option value="">-- Bấm ô Trống trên lưới hoặc chọn sân --</option>
                  {sanLoc
                    .filter((s) => s.trang_thai !== "bao_tri")
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.ma_san} – {s.ten_san} ({NHAN_MON[s.loai_mon]})
                      </option>
                    ))}
                </select>
              </div>

              {gioMoNgay && gioMoNgay.dang_mo_cua && cacMocPhut.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="chon-gio-bat-dau"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Giờ bắt đầu
                    </label>
                    <select
                      id="chon-gio-bat-dau"
                      value={tuPhutChon ?? ""}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value, 10);
                        if (!Number.isFinite(val)) return;
                        setTuPhutChon(val);
                        const thoiLuongCu =
                          tuPhutChon !== null && denPhutChon !== null && denPhutChon > tuPhutChon
                            ? denPhutChon - tuPhutChon
                            : thamSo.buocThoiGianPhut;
                        const denMoi = Math.min(val + thoiLuongCu, gioMoNgay.gio_dong_phut);
                        setDenPhutChon(denMoi > val ? denMoi : val + thamSo.buocThoiGianPhut);
                        setLoiDatSan(null);
                        setCacGoiY([]);
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      <option value="">-- Chọn giờ --</option>
                      {cacMocPhut.map((phut) => (
                        <option key={phut} value={phut}>
                          {dinhDangPhut(phut)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="chon-thoi-luong"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Thời lượng
                    </label>
                    <select
                      id="chon-thoi-luong"
                      value={
                        tuPhutChon !== null && denPhutChon !== null && denPhutChon > tuPhutChon
                          ? denPhutChon - tuPhutChon
                          : thamSo.buocThoiGianPhut
                      }
                      disabled={tuPhutChon === null}
                      onChange={(e) => {
                        if (tuPhutChon === null) return;
                        const tl = Number.parseInt(e.target.value, 10);
                        if (!Number.isFinite(tl)) return;
                        setDenPhutChon(tuPhutChon + tl);
                        setLoiDatSan(null);
                        setCacGoiY([]);
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 disabled:bg-slate-100 focus:border-emerald-600 focus:outline-none"
                    >
                      {cacThoiLuongHopLe.map((tl) => (
                        <option key={tl} value={tl}>
                          {tl} phút ({tl / 60} giờ)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Thông tin khách hàng khi lễ tân đặt hộ tại quầy */}
            {cheDo === "tai_quay" ? (
              <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5">
                <p className="text-xs font-bold uppercase tracking-wide text-sky-900">
                  Thông tin khách đặt tại quầy
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLoaiKhach("vang_lai")}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      loaiKhach === "vang_lai"
                        ? "bg-sky-700 text-white"
                        : "border border-sky-300 bg-white text-sky-900"
                    }`}
                  >
                    Khách vãng lai
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoaiKhach("tai_khoan")}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      loaiKhach === "tai_khoan"
                        ? "bg-sky-700 text-white"
                        : "border border-sky-300 bg-white text-sky-900"
                    }`}
                  >
                    Khách có tài khoản
                  </button>
                </div>

                {loaiKhach === "vang_lai" ? (
                  <div className="space-y-2.5">
                    <div>
                      <label
                        htmlFor="khach-vang-lai-ten"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Họ tên khách vãng lai <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="khach-vang-lai-ten"
                        type="text"
                        value={khachVangLaiHoTen}
                        onChange={(e) => setKhachVangLaiHoTen(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Văn Bình"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="khach-vang-lai-sdt"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Số điện thoại (tùy chọn)
                      </label>
                      <input
                        id="khach-vang-lai-sdt"
                        type="tel"
                        value={khachVangLaiSdt}
                        onChange={(e) => setKhachVangLaiSdt(e.target.value)}
                        placeholder="09xxxxxxxx"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={timKhach}
                      onChange={(e) => setTimKhach(e.target.value)}
                      placeholder="Tìm theo tên, mã KH, SĐT, email..."
                      aria-label="Tìm khách hàng có tài khoản"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                    <select
                      aria-label="Chọn khách hàng có tài khoản"
                      value={khachHangId}
                      onChange={(e) => setKhachHangId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                    >
                      {danhSachKhachLoc.length === 0 ? (
                        <option value="">Không tìm thấy khách hàng phù hợp</option>
                      ) : (
                        danhSachKhachLoc.map((kh) => (
                          <option key={kh.id} value={kh.id}>
                            {kh.ma_khach} – {kh.ho_ten}
                            {kh.so_dien_thoai ? ` (${kh.so_dien_thoai})` : ""}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                )}
              </div>
            ) : null}

            {/* Xem trước giá sân, tiền cọc 30% và chính sách hủy (từ BangGia & ChinhSachHuy) */}
            {sanDangChon && tuPhutChon !== null && denPhutChon !== null ? (
              duToan ? (
                duToan.ok ? (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                      <div>
                        <p className="font-bold text-slate-900">
                          {sanDangChon.ma_san} · {sanDangChon.ten_san}
                        </p>
                        <p className="text-xs text-slate-600">
                          {dinhDangNgayVN(ngay)} · {dinhDangPhut(tuPhutChon)} –{" "}
                          {dinhDangPhut(denPhutChon)} ({NHAN_LOAI_NGAY[duToan.loaiNgay]})
                        </p>
                      </div>
                    </div>

                    <dl className="space-y-1.5 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-600">Tiền sân dự kiến</dt>
                        <dd className="font-bold text-slate-900">
                          {dinhDangTienVnd(duToan.tienSan)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-600">
                          Cọc tối thiểu ({thamSo.tyLeCocToiThieu}%)
                        </dt>
                        <dd className="font-bold text-emerald-700">
                          {dinhDangTienVnd(duToan.tienCocYeuCau)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <dt>Thời gian giữ chỗ chờ cọc</dt>
                        <dd className="font-medium">{thamSo.thoiGianGiuChoPhut} phút</dd>
                      </div>
                    </dl>

                    <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-5 text-slate-700">
                      <p className="font-semibold text-slate-900">Chính sách hủy &amp; hoàn cọc:</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        <li>
                          Hủy trước ≥ {thamSo.gioHuyMienPhi} giờ: hoàn{" "}
                          <strong>{dinhDangTienVnd(duToan.huySom.tienHoan)}</strong> (phí hủy{" "}
                          {dinhDangTienVnd(duToan.huySom.phiHuy)}).
                        </li>
                        <li>
                          Hủy muộn (&lt; {thamSo.gioHuyMienPhi} giờ) hoặc vắng mặt: mất cọc{" "}
                          <strong>{dinhDangTienVnd(duToan.huyMuon.phiHuy)}</strong> (hoàn{" "}
                          {dinhDangTienVnd(duToan.huyMuon.tienHoan)}).
                        </li>
                      </ul>
                      {duToan.daQuaMocHuyMienPhi ? (
                        <p className="mt-1 font-medium text-amber-700">
                          Lưu ý: Khung giờ này còn dưới {thamSo.gioHuyMienPhi} giờ nên sẽ không được
                          hoàn cọc nếu hủy sau khi xác nhận.
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    {duToan.thongBao}
                  </div>
                )
              ) : null
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs leading-5 text-slate-600">
                Chọn một ô <strong>Trống</strong> trên lưới lịch (hoặc chọn sân và giờ ở trên) để
                xem báo giá tiền sân, mức cọc {thamSo.tyLeCocToiThieu}% và chính sách hủy trước khi
                xác nhận.
              </div>
            )}

            <div>
              <label
                htmlFor="ghi-chu-dat-san"
                className="block text-xs font-semibold text-slate-700"
              >
                Ghi chú (tùy chọn)
              </label>
              <input
                id="ghi-chu-dat-san"
                type="text"
                value={ghiChu}
                onChange={(e) => setGhiChu(e.target.value)}
                placeholder="Ví dụ: Cần mượn thêm lưới / ghi chú khách"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {/* Xác nhận điều khoản N9 */}
            <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={dongYDieuKhoan}
                onChange={(e) => setDongYDieuKhoan(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>
                {cheDo === "tai_quay"
                  ? `Khách hàng đã được thông báo giá sân, mức cọc ${thamSo.tyLeCocToiThieu}%, chính sách hủy và đồng ý với `
                  : `Tôi xác nhận đã xem giá sân, mức cọc ${thamSo.tyLeCocToiThieu}%, chính sách hủy và đồng ý với `}
                <Link
                  href="/dieu-khoan"
                  target="_blank"
                  className="font-semibold text-emerald-700 underline"
                >
                  Điều khoản sử dụng ({thamSo.phienBanDieuKhoan})
                </Link>
                .
              </span>
            </label>

            {/* Thông báo lỗi & gợi ý xung đột XUNG_DOT */}
            {loiDatSan ? (
              <div
                role="alert"
                className="space-y-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900"
              >
                <p className="font-semibold">{loiDatSan}</p>
                {cacGoiY.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="font-semibold text-rose-800">
                      Gợi ý sân hoặc khung giờ trống thay thế:
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {cacGoiY.map((g, idx) => (
                        <button
                          key={`${g.sanId}-${g.batDau}-${idx}`}
                          type="button"
                          onClick={() => apDungGoiY(g)}
                          className="flex items-center justify-between gap-2 rounded-lg border border-rose-300 bg-white px-2.5 py-2 text-left font-medium text-slate-800 transition-colors hover:border-emerald-500 hover:bg-emerald-50 cursor-pointer"
                        >
                          <span>
                            <span className="font-mono font-bold text-emerald-700">{g.maSan}</span>{" "}
                            · {dinhDangGioVN(g.batDau)} – {dinhDangGioVN(g.ketThuc)}
                          </span>
                          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                            {g.loai === "san_khac" ? "Sân khác" : "Giờ khác"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Nút hành động theo vai trò & chế độ */}
            {cheDo === "online" && !nguoiDung ? (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <p className="text-xs text-slate-600">
                  Vui lòng đăng nhập tài khoản khách hàng để giữ chỗ và đặt sân trực tuyến.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link
                    href="/dang-nhap?redirectTo=/lich-trong"
                    className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    Đăng nhập để đặt sân
                  </Link>
                  <Link
                    href="/dang-ky"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Đăng ký
                  </Link>
                </div>
              </div>
            ) : cheDo === "online" && nguoiDung?.loai === "nhan_vien" ? (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p>
                  Bạn đang đăng nhập bằng tài khoản nhân viên ({nguoiDung.hoTen}). Để đặt hộ cho
                  khách hàng, vui lòng chuyển sang trang Đặt sân tại quầy.
                </p>
                {nguoiDung.vaiTro === "le_tan" || nguoiDung.vaiTro === "chu_trung_tam" ? (
                  <Link
                    href="/le-tan/dat-ho"
                    className="inline-block rounded-lg bg-sky-700 px-3 py-1.5 font-semibold text-white hover:bg-sky-800"
                  >
                    Mở trang Đặt sân tại quầy →
                  </Link>
                ) : null}
              </div>
            ) : (
              <button
                type="submit"
                disabled={
                  isPending ||
                  (!coTheDatOnline && !coTheDatTaiQuay) ||
                  !sanDangChon ||
                  tuPhutChon === null ||
                  denPhutChon === null
                }
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
              >
                {isPending
                  ? "Đang giữ chỗ và kiểm tra xung đột..."
                  : cheDo === "tai_quay"
                    ? "Tạo lượt đặt tại quầy"
                    : `Xác nhận đặt sân (giữ chỗ ${thamSo.thoiGianGiuChoPhut} phút)`}
              </button>
            )}
          </form>
        </aside>
      </div>
    </div>
  );
}
