"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { datSanOnlineAction, datSanTaiQuayAction } from "@/lib/dat-san/actions";
import { taoDuongDanLichTrong, timNgayMoCuaGanNhat } from "@/lib/dat-san/booking-url";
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

export interface LuaChonKhoiPhuc {
  readonly sanId: string;
  readonly tuPhut: number;
  readonly denPhut: number;
}

interface LuoiLichTrongProps {
  readonly cheDo: "online" | "tai_quay";
  readonly initialNgay: string;
  readonly homNay: string;
  readonly ngayToiDa: string;
  readonly initialNowIso: string;
  readonly initialMon?: LoaiMon | "tat_ca";
  readonly initialSelection?: LuaChonKhoiPhuc;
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
    bg: "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)] hover:bg-[var(--emerald-line)]",
    nhan: "Trống",
    ngan: "Trống",
  },
  dang_giu_cho: {
    bg: "border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] text-[var(--status-amber)]",
    nhan: "Đang giữ chỗ",
    ngan: "Giữ chỗ",
  },
  da_dat: {
    bg: "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]",
    nhan: "Đã đặt",
    ngan: "Đã đặt",
  },
  bao_tri: {
    bg: "border-[var(--border-control)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]",
    nhan: "Bảo trì",
    ngan: "Bảo trì",
  },
};

const INPUT_CLASS =
  "mt-1 block min-h-11 sm:min-h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] transition-colors focus:border-[var(--emerald-accent)] focus:outline-none disabled:bg-[var(--bg-subtle)] disabled:text-[var(--ink-muted)]";

function dinhDangThoiLuong(tongPhut: number): string {
  const gio = Math.floor(tongPhut / 60);
  const phut = tongPhut % 60;
  if (gio === 0) return `${phut} phút`;
  if (phut === 0) return `${gio} giờ`;
  return `${gio} giờ ${phut} phút`;
}

function dieuHuongLich(event: React.KeyboardEvent<HTMLTableElement>) {
  const nut = event.target;
  if (!(nut instanceof HTMLButtonElement)) return;
  const o = nut.closest("td");
  const hang = o?.closest("tr");
  if (!o || !hang) return;
  const dx = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  const dy = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
  if (!dx && !dy) return;
  event.preventDefault();
  const rows = event.currentTarget.rows;
  let y = hang.rowIndex + dy;
  let x = o.cellIndex + dx;
  while (rows[y]?.cells[x]) {
    const dich = rows[y].cells[x].querySelector("button");
    if (dich) {
      dich.focus();
      return;
    }
    x += dx;
    y += dy;
  }
}

export function LuoiLichTrong({
  cheDo,
  initialNgay,
  homNay,
  ngayToiDa,
  initialNowIso,
  initialMon = "tat_ca",
  initialSelection,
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
  const [moChonNhanh, setMoChonNhanh] = useState(false);
  const [monLoc, setMonLoc] = useState<LoaiMon | "tat_ca">(initialMon);
  const [lichGiuCho, setLichGiuCho] = useState<readonly LichGiuChoItem[]>(initialLichGiuCho);
  const [nowMs, setNowMs] = useState<number>(() => new Date(initialNowIso).getTime());
  const [dangTaiNgay, setDangTaiNgay] = useState(false);
  const [loiTaiLich, setLoiTaiLich] = useState<string | null>(null);
  const [trangThaiRealtime, setTrangThaiRealtime] = useState<
    "dang_ket_noi" | "da_ket_noi" | "mat_ket_noi"
  >("dang_ket_noi");

  const khoiPhucBanDau = useMemo(() => {
    if (!initialSelection) {
      return { sanId: "", tuPhut: null, denPhut: null, canhBao: null as string | null };
    }
    const san = initialCacSan.find((s) => s.id === initialSelection.sanId);
    const gioNgay = timGioMoCuaTheoNgay(gioMoCua, initialNgay);
    if (!san || (initialMon !== "tat_ca" && initialMon !== san.loai_mon) || !gioNgay?.dang_mo_cua) {
      return {
        sanId: "",
        tuPhut: null,
        denPhut: null,
        canhBao:
          "Khung giờ bạn chọn trước đó hiện không khả dụng. Vui lòng chọn lại trên lưới lịch.",
      };
    }
    const batDauMs = taoMocThoiGianVN(initialNgay, initialSelection.tuPhut).getTime();
    const initNowMs = new Date(initialNowIso).getTime();
    const buoc = thamSo.buocThoiGianPhut;
    const hopLeKhung =
      initialSelection.tuPhut >= gioNgay.gio_mo_phut &&
      initialSelection.denPhut <= gioNgay.gio_dong_phut &&
      (initialSelection.denPhut - initialSelection.tuPhut) % buoc === 0 &&
      batDauMs >= initNowMs - 60_000;
    const lichSan = initialLichGiuCho.filter((l) => l.san_id === san.id);
    const conTrong =
      hopLeKhung &&
      kiemTraKhoangSlotTrong({
        san,
        lichCuaSan: lichSan,
        ngayYYYYMMDD: initialNgay,
        tuPhut: initialSelection.tuPhut,
        denPhut: initialSelection.denPhut,
        buocPhut: buoc,
        nowMs: initNowMs,
      });

    if (!conTrong) {
      return {
        sanId: "",
        tuPhut: null,
        denPhut: null,
        canhBao:
          "Khung giờ bạn chọn trước đó đã có người giữ chỗ hoặc không còn hợp lệ. Vui lòng chọn khung giờ khác.",
      };
    }
    return {
      sanId: san.id,
      tuPhut: initialSelection.tuPhut,
      denPhut: initialSelection.denPhut,
      canhBao: null as string | null,
    };
  }, [
    gioMoCua,
    initialCacSan,
    initialLichGiuCho,
    initialNgay,
    initialMon,
    initialNowIso,
    initialSelection,
    thamSo.buocThoiGianPhut,
  ]);

  // Lựa chọn đặt sân
  const [sanIdChon, setSanIdChon] = useState<string>(khoiPhucBanDau.sanId);
  const [tuPhutChon, setTuPhutChon] = useState<number | null>(khoiPhucBanDau.tuPhut);
  const [denPhutChon, setDenPhutChon] = useState<number | null>(khoiPhucBanDau.denPhut);
  const [thongBaoKhoiPhuc, setThongBaoKhoiPhuc] = useState<string | null>(khoiPhucBanDau.canhBao);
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
  const requestSeqRef = useRef(0);
  const luoiRef = useRef<HTMLDivElement>(null);
  const [dangXemBaoGia, setDangXemBaoGia] = useState(false);
  const bangXacNhanRef = useRef<HTMLElement>(null);
  useEffect(() => {
    ngayRef.current = ngay;
  }, [ngay]);

  // Đồng bộ lựa chọn đặt sân lên URL để reload hoặc quay lại sau đăng nhập không mất trạng thái
  useEffect(() => {
    if (cheDo !== "online" || typeof window === "undefined") return;
    const urlMoi = taoDuongDanLichTrong({
      ngay,
      mon: monLoc,
      sanId: sanIdChon || null,
      tuPhut: tuPhutChon,
      denPhut: denPhutChon,
    });
    const hienTai = `${window.location.pathname}${window.location.search}`;
    if (hienTai !== urlMoi) {
      window.history.replaceState(null, "", urlMoi);
    }
  }, [cheDo, denPhutChon, monLoc, ngay, sanIdChon, tuPhutChon]);

  const taiLichGiuChoTheoNgay = useCallback(async (ngayCanTai: string) => {
    const seq = ++requestSeqRef.current;
    const supabase = createClient();
    const batDauIso = taoMocThoiGianVN(ngayCanTai, 0).toISOString();
    const ketThucIso = taoMocThoiGianVN(ngayCanTai, 24 * 60).toISOString();
    const { data, error } = await supabase
      .from("lich_giu_cho")
      .select(
        "id, san_id, bat_dau, ket_thuc, trang_thai, het_han_giu_cho, loai_nguon, dem_ve_sinh_phut",
      )
      .lt("bat_dau", ketThucIso)
      .gt("ket_thuc", batDauIso)
      .order("bat_dau", { ascending: true });

    if (seq !== requestSeqRef.current || ngayRef.current !== ngayCanTai) return;
    setDangTaiNgay(false);
    if (error || !data) {
      setLoiTaiLich(
        `Không thể tải lịch giữ chỗ ngày ${dinhDangNgayVN(ngayCanTai)}. Vui lòng thử lại.`,
      );
      return;
    }
    setLoiTaiLich(null);
    setLichGiuCho(data as readonly LichGiuChoItem[]);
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
    ngayRef.current = ngayMoi;
    setNgay(ngayMoi);
    setDongYDieuKhoan(false);
    setSanIdChon("");
    setTuPhutChon(null);
    setDenPhutChon(null);
    setLoiDatSan(null);
    setThongBaoKhoiPhuc(null);
    setLoiTaiLich(null);
    setCacGoiY([]);
    setDangTaiNgay(true);
    await taiLichGiuChoTheoNgay(ngayMoi);
  };

  const xoaLuaChon = () => {
    setDongYDieuKhoan(false);
    setSanIdChon("");
    setTuPhutChon(null);
    setDenPhutChon(null);
    setLoiDatSan(null);
    setThongBaoKhoiPhuc(null);
    setCacGoiY([]);
  };

  const sanLoc = useMemo(
    () => (monLoc === "tat_ca" ? cacSan : cacSan.filter((s) => s.loai_mon === monLoc)),
    [cacSan, monLoc],
  );

  const gioMoNgay = useMemo(() => timGioMoCuaTheoNgay(gioMoCua, ngay), [gioMoCua, ngay]);

  const ngayMoCuaGanNhat = useMemo(() => {
    const ketQua = timNgayMoCuaGanNhat({ gioMoCua, ngayBatDau: ngay });
    return ketQua && ketQua <= ngayToiDa ? ketQua : null;
  }, [gioMoCua, ngay, ngayToiDa]);

  const coLichMoCua = Boolean(gioMoNgay && gioMoNgay.dang_mo_cua);
  const trungTamSanSangDat = cacSan.length > 0 && coLichMoCua;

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

  function doiMon(mon: LoaiMon | "tat_ca") {
    if (mon !== "tat_ca" && sanDangChon?.loai_mon !== mon) xoaLuaChon();
    setMonLoc(mon);
  }

  const loaiNgayDangXem = useMemo(() => xacDinhLoaiNgay(ngay, ngayLe), [ngay, ngayLe]);
  const thuDangXem = NHAN_THU_TRONG_TUAN[layThuTrongTuanVN(ngay)] ?? "";

  const duToan = useMemo(() => {
    if (!sanDangChon || tuPhutChon === null || denPhutChon === null || tuPhutChon >= denPhutChon) {
      return null;
    }
    if (dangTaiNgay || loiTaiLich) return null;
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
  }, [
    dangTaiNgay,
    loiTaiLich,
    bangGia,
    denPhutChon,
    ngay,
    ngayLe,
    nowMs,
    sanDangChon,
    thamSo,
    tuPhutChon,
  ]);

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

  const chonSlot = useCallback(
    (san: SanItem, phut: number) => {
      setLoiDatSan(null);
      setCacGoiY([]);
      const buoc = thamSo.buocThoiGianPhut;
      const lichCuaSan = lichTheoSan.get(san.id) ?? [];

      if (
        sanIdChon === san.id &&
        tuPhutChon !== null &&
        denPhutChon !== null &&
        phut > tuPhutChon
      ) {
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
    },
    [
      denPhutChon,
      gioMoNgay,
      lichTheoSan,
      ngay,
      nowMs,
      sanIdChon,
      thamSo.buocThoiGianPhut,
      tuPhutChon,
    ],
  );

  const apDungGoiY = (goiY: GoiYDatSan) => {
    const batDauInfo = layThongTinGioVN(goiY.batDau);
    const ketThucInfo = layThongTinGioVN(goiY.ketThuc);
    const denPhut =
      ketThucInfo.ngay !== batDauInfo.ngay && ketThucInfo.phut === 0 ? 1440 : ketThucInfo.phut;

    if (batDauInfo.ngay !== ngay) {
      void doiNgay(batDauInfo.ngay);
    }
    if (!sanLoc.some((san) => san.id === goiY.sanId)) setMonLoc("tat_ca");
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

    if (!duToan?.ok) return;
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
      void taiLichGiuChoTheoNgay(ngayRef.current);
    });
  };

  const coTheDatOnline = cheDo === "online" && nguoiDung?.loai === "khach_hang";
  const coTheDatTaiQuay =
    cheDo === "tai_quay" &&
    nguoiDung?.loai === "nhan_vien" &&
    (nguoiDung.vaiTro === "le_tan" || nguoiDung.vaiTro === "chu_trung_tam");

  const mocSangDauTien = useMemo(() => cacMocPhut.find((p) => p < 720) ?? null, [cacMocPhut]);
  const mocChieuDauTien = useMemo(
    () => cacMocPhut.find((p) => p >= 720 && p < 1050) ?? null,
    [cacMocPhut],
  );
  const mocToiDauTien = useMemo(() => cacMocPhut.find((p) => p >= 1050) ?? null, [cacMocPhut]);

  const hangLich = useMemo(() => {
    const mocGio = cacMocPhut.map((phut) => ({
      phut,
      slotBatDauMs: taoMocThoiGianVN(ngay, phut).getTime(),
      slotKetThucMs: taoMocThoiGianVN(ngay, phut + thamSo.buocThoiGianPhut).getTime(),
      nhanGio: `${dinhDangPhut(phut)}–${dinhDangPhut(phut + thamSo.buocThoiGianPhut)}`,
    }));
    return (
      <tbody>
        {sanLoc.map((san) => {
          const lichCuaSan = lichTheoSan.get(san.id) ?? [];
          return (
            <tr key={san.id} className="hover:bg-[var(--bg-canvas)]/70">
              <th
                scope="row"
                className="sticky left-0 z-10 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-left align-middle"
              >
                <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center">
                  <span className="font-ledger font-bold text-[var(--ink-primary)]">
                    {san.ma_san}
                  </span>
                  {san.trang_thai === "bao_tri" ? (
                    <span className="rounded-[var(--radius-slot)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs font-semibold text-[var(--ink-muted)]">
                      Bảo trì
                    </span>
                  ) : null}
                </div>
                <p className="sr-only sm:not-sr-only sm:max-w-[132px] sm:truncate text-xs font-normal text-[var(--ink-muted)]">
                  {san.ten_san}
                </p>
              </th>

              {mocGio.map(({ phut, slotBatDauMs, slotKetThucMs, nhanGio }) => {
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
                return (
                  <td
                    key={phut}
                    className="border-r border-[var(--border-hairline)] p-1 text-center align-middle"
                  >
                    {coTheBam ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => chonSlot(san, phut)}
                        data-testid={`slot-${san.ma_san}-${dinhDangPhut(phut)}`}
                        data-trang-thai={trangThai}
                        aria-pressed={dangDuocChon}
                        aria-label={`${san.ma_san} ${nhanGio} ${mau.nhan}`}
                        title={`${san.ma_san} (${nhanGio}): ${mau.nhan}`}
                        className={`min-h-11 sm:min-h-0 scroll-mb-28 xl:scroll-mb-0 w-full rounded-[var(--radius-slot)] border px-1 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          dangDuocChon
                            ? "border-[var(--forest-deep)] bg-[var(--forest-primary)] text-[var(--bg-surface)] ring-2 ring-[var(--emerald-bright)]/60"
                            : mau.bg
                        }`}
                      >
                        {dangDuocChon ? "Chọn" : mau.ngan}
                      </button>
                    ) : (
                      <span
                        data-testid={`slot-${san.ma_san}-${dinhDangPhut(phut)}`}
                        data-trang-thai={daQuaGio && trangThai === "trong" ? "qua_gio" : trangThai}
                        aria-label={`${san.ma_san} ${nhanGio}: ${
                          daQuaGio && trangThai === "trong" ? "Đã qua giờ" : mau.nhan
                        }`}
                        title={`${san.ma_san} (${nhanGio}): ${
                          daQuaGio && trangThai === "trong" ? "Đã qua giờ" : mau.nhan
                        }`}
                        className={`block w-full rounded-[var(--radius-slot)] border px-1 py-2 text-xs font-medium ${
                          daQuaGio && trangThai === "trong"
                            ? "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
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
    );
  }, [
    cacMocPhut,
    chonSlot,
    denPhutChon,
    lichTheoSan,
    ngay,
    nowMs,
    sanIdChon,
    sanLoc,
    thamSo.buocThoiGianPhut,
    tuPhutChon,
  ]);

  useEffect(() => {
    const luoi = luoiRef.current;
    if (!luoi || luoi.querySelector('button[tabindex="0"]')) return;
    const nut =
      luoi.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ??
      luoi.querySelector<HTMLButtonElement>("tbody button");
    if (nut) nut.tabIndex = 0;
  }, [hangLich, loiTaiLich]);

  function cuonToiCot(luoi: HTMLDivElement, cot: number) {
    const hang = luoi.querySelector("tr");
    const dich = hang?.cells[cot];
    const dau = hang?.cells[1];
    if (dich && dau) luoi.scrollLeft = dich.offsetLeft - dau.offsetLeft;
  }

  useEffect(() => {
    const luoi = luoiRef.current;
    if (!luoi || dangTaiNgay) return;
    const chon = luoi.querySelector('button[aria-pressed="true"]')?.closest("td");
    const cot =
      chon?.cellIndex ??
      (ngay === homNay
        ? Math.min(
            ...Array.from(
              luoi.querySelectorAll("tbody tr"),
              (tr) => tr.querySelector("button")?.closest("td")?.cellIndex ?? Infinity,
            ),
          )
        : 1);
    cuonToiCot(luoi, Number.isFinite(cot) ? cot : 1);
  }, [ngay, homNay, monLoc, dangTaiNgay, loiTaiLich]);

  useEffect(() => {
    const bang = bangXacNhanRef.current;
    if (!bang) return;
    const observer = new IntersectionObserver(
      ([entry]) => setDangXemBaoGia(entry.isIntersecting || entry.boundingClientRect.bottom < 0),
      {
        rootMargin: "0px 0px -112px",
      },
    );
    observer.observe(bang);
    return () => observer.disconnect();
  }, []);

  const cuonToiBuoi = (phut: number) => {
    if (luoiRef.current) cuonToiCot(luoiRef.current, cacMocPhut.indexOf(phut) + 1);
  };

  return (
    <div
      className={`space-y-3 sm:space-y-5 ${sanDangChon && tuPhutChon !== null && denPhutChon !== null ? "pb-28 xl:pb-0" : ""}`}
    >
      {/* Unified Filter & Telemetry Toolbar */}
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 sm:px-5 sm:py-4">
          <div className="flex flex-wrap items-center gap-1.5 max-[350px]:gap-1 sm:gap-2.5">
            <label
              htmlFor="chon-ngay-lich"
              className="sr-only sm:not-sr-only sm:text-xs sm:font-semibold"
            >
              Ngày chơi (GMT+7)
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
              className="min-h-11 sm:min-h-8 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-1 sm:px-3 py-1.5 font-ledger text-sm font-medium text-[var(--ink-primary)] focus:border-[var(--emerald-accent)] focus:outline-none"
            />
            <button
              type="button"
              aria-pressed={ngay === homNay}
              onClick={() => {
                void doiNgay(homNay);
              }}
              className={`min-h-11 sm:min-h-8 rounded-[var(--radius-control)] border px-2 max-[350px]:px-1 sm:px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                ngay === homNay
                  ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                  : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              Hôm nay
            </button>
            <button
              type="button"
              aria-pressed={ngay === congNgayYYYYMMDD(homNay, 1)}
              onClick={() => {
                void doiNgay(congNgayYYYYMMDD(homNay, 1));
              }}
              className={`min-h-11 sm:min-h-8 rounded-[var(--radius-control)] border px-2 max-[350px]:px-1 sm:px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                ngay === congNgayYYYYMMDD(homNay, 1)
                  ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                  : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              Ngày mai
            </button>
          </div>
          <div role="status" className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="neutral" shape="tag">
              <span className="max-[390px]:sr-only">{thuDangXem} · </span>
              {NHAN_LOAI_NGAY[loaiNgayDangXem]}
            </StatusBadge>
            <StatusBadge
              tone={
                trangThaiRealtime === "da_ket_noi"
                  ? "emerald"
                  : trangThaiRealtime === "mat_ket_noi"
                    ? "crimson"
                    : "amber"
              }
              dot
            >
              {trangThaiRealtime === "da_ket_noi"
                ? "Cập nhật trực tiếp"
                : trangThaiRealtime === "mat_ket_noi"
                  ? "Mất kết nối"
                  : "Đang kết nối…"}
            </StatusBadge>
            {dangTaiNgay ? (
              <span className="text-xs font-medium text-[var(--ink-muted)]">Đang tải lịch...</span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div
            className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center"
            role="group"
            aria-label="Lọc theo môn"
          >
            <button
              type="button"
              aria-pressed={monLoc === "tat_ca"}
              onClick={() => doiMon("tat_ca")}
              className={`min-h-11 sm:min-h-8 shrink-0 rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                monLoc === "tat_ca"
                  ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                  : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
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
                  aria-pressed={monLoc === mon}
                  onClick={() => doiMon(mon)}
                  className={`min-h-11 sm:min-h-8 shrink-0 rounded-[var(--radius-control)] border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    monLoc === mon
                      ? "border-[var(--forest-primary)] bg-[var(--forest-primary)] text-[var(--bg-surface)]"
                      : "border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  {NHAN_MON[mon]} ({soLuong})
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex flex-wrap items-center gap-3.5 text-xs font-medium text-[var(--ink-secondary)]">
            {(["trong", "dang_giu_cho", "da_dat", "bao_tri"] as const).map((tt) => (
              <span key={tt} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`inline-block h-3.5 w-3.5 rounded-[var(--radius-slot)] border ${MAU_SLOT[tt].bg}`}
                />
                {MAU_SLOT[tt].nhan}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-3.5 rounded-[var(--radius-slot)] border border-[var(--forest-deep)] bg-[var(--forest-primary)]"
              />
              Đang chọn
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-3.5 rounded-[var(--radius-slot)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
              />
              Đã qua giờ
            </span>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12 xl:grid-rows-[auto_1fr] xl:items-start xl:gap-x-6">
        {trungTamSanSangDat && !loiTaiLich && (
          <Panel className="min-w-0 xl:col-start-9 xl:col-span-4">
            <button
              type="button"
              aria-expanded={moChonNhanh}
              aria-controls="chon-nhanh"
              onClick={() => setMoChonNhanh(!moChonNhanh)}
              className="flex min-h-11 w-full items-center justify-between px-4 text-sm font-semibold text-[var(--forest-primary)] xl:hidden"
            >
              Chọn sân và giờ{" "}
              <span aria-hidden="true" className="text-lg">
                {moChonNhanh ? "−" : "+"}
              </span>
            </button>
            <fieldset
              id="chon-nhanh"
              disabled={dangTaiNgay}
              className={`min-w-0 px-4 pb-4 xl:block xl:p-5 ${moChonNhanh ? "block" : "hidden"}`}
            >
              {/* Chọn nhanh sân & giờ (thuận tiện trên di động W6) */}
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="chon-san-nhanh"
                      className="block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Sân
                    </label>
                    {sanIdChon || tuPhutChon !== null ? (
                      <button
                        type="button"
                        onClick={xoaLuaChon}
                        className="min-h-11 text-xs font-semibold text-[var(--status-crimson)] hover:underline cursor-pointer"
                      >
                        Bỏ chọn
                      </button>
                    ) : null}
                  </div>
                  <select
                    id="chon-san-nhanh"
                    value={sanIdChon}
                    onChange={(e) => {
                      const idMoi = e.target.value;
                      setSanIdChon(idMoi);
                      setLoiDatSan(null);
                      setThongBaoKhoiPhuc(null);
                      setCacGoiY([]);
                      if (!idMoi) {
                        setTuPhutChon(null);
                        setDenPhutChon(null);
                      } else {
                        const sanMoi = cacSan.find((s) => s.id === idMoi);
                        const lichSanMoi = lichTheoSan.get(idMoi) ?? [];
                        if (
                          sanMoi &&
                          tuPhutChon !== null &&
                          denPhutChon !== null &&
                          kiemTraKhoangSlotTrong({
                            san: sanMoi,
                            lichCuaSan: lichSanMoi,
                            ngayYYYYMMDD: ngay,
                            tuPhut: tuPhutChon,
                            denPhut: denPhutChon,
                            buocPhut: thamSo.buocThoiGianPhut,
                            nowMs,
                          })
                        )
                          return;
                        const mocHopLe = cacMocPhut.find((m) => {
                          const batDauMs = taoMocThoiGianVN(ngay, m).getTime();
                          if (batDauMs < nowMs - 60_000 || !sanMoi) return false;
                          return kiemTraKhoangSlotTrong({
                            san: sanMoi,
                            lichCuaSan: lichSanMoi,
                            ngayYYYYMMDD: ngay,
                            tuPhut: m,
                            denPhut: m + thamSo.buocThoiGianPhut,
                            buocPhut: thamSo.buocThoiGianPhut,
                            nowMs,
                          });
                        });
                        if (mocHopLe !== undefined) {
                          setTuPhutChon(mocHopLe);
                          setDenPhutChon(mocHopLe + thamSo.buocThoiGianPhut);
                        } else {
                          setTuPhutChon(null);
                          setDenPhutChon(null);
                          setThongBaoKhoiPhuc("Sân này đã hết giờ trống. Vui lòng chọn sân khác.");
                        }
                      }
                    }}
                    className={INPUT_CLASS}
                  >
                    <option value="">Chọn sân</option>
                    {sanLoc
                      .filter((s) => s.trang_thai !== "bao_tri")
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.ma_san} – {s.ten_san}
                        </option>
                      ))}
                  </select>
                </div>

                {gioMoNgay && gioMoNgay.dang_mo_cua && cacMocPhut.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="chon-gio-bat-dau"
                        className="block text-xs font-semibold text-[var(--ink-secondary)]"
                      >
                        Giờ bắt đầu
                      </label>
                      <select
                        id="chon-gio-bat-dau"
                        disabled={!sanDangChon}
                        value={tuPhutChon ?? ""}
                        onChange={(e) => {
                          const val = Number.parseInt(e.target.value, 10);
                          if (!Number.isFinite(val)) return;
                          setTuPhutChon(val);
                          const thoiLuongCu =
                            tuPhutChon !== null && denPhutChon !== null && denPhutChon > tuPhutChon
                              ? denPhutChon - tuPhutChon
                              : thamSo.buocThoiGianPhut;
                          const denToiDa = Math.min(val + thoiLuongCu, gioMoNgay.gio_dong_phut);
                          const denMoi =
                            sanDangChon &&
                            kiemTraKhoangSlotTrong({
                              san: sanDangChon,
                              lichCuaSan: lichTheoSan.get(sanDangChon.id) ?? [],
                              ngayYYYYMMDD: ngay,
                              tuPhut: val,
                              denPhut: denToiDa,
                              buocPhut: thamSo.buocThoiGianPhut,
                              nowMs,
                            })
                              ? denToiDa
                              : val + thamSo.buocThoiGianPhut;
                          setDenPhutChon(denMoi);
                          setLoiDatSan(null);
                          setThongBaoKhoiPhuc(null);
                          setCacGoiY([]);
                        }}
                        className={INPUT_CLASS}
                      >
                        <option value="">-- Chọn giờ --</option>
                        {cacMocPhut.map((phut) => {
                          const batDauMs = taoMocThoiGianVN(ngay, phut).getTime();
                          const daQua = batDauMs < nowMs - 60_000;
                          const ban =
                            sanDangChon !== null &&
                            !kiemTraKhoangSlotTrong({
                              san: sanDangChon,
                              lichCuaSan: lichTheoSan.get(sanDangChon.id) ?? [],
                              ngayYYYYMMDD: ngay,
                              tuPhut: phut,
                              denPhut: phut + thamSo.buocThoiGianPhut,
                              buocPhut: thamSo.buocThoiGianPhut,
                              nowMs,
                            });
                          return (
                            <option key={phut} value={phut} disabled={daQua || ban}>
                              {dinhDangPhut(phut)}
                              {daQua ? " (Đã qua)" : ban ? " (Đã kín)" : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="chon-thoi-luong"
                        className="block text-xs font-semibold text-[var(--ink-secondary)]"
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
                        className={INPUT_CLASS}
                      >
                        {cacThoiLuongHopLe.map((tl) => {
                          const khongTrong =
                            sanDangChon !== null &&
                            tuPhutChon !== null &&
                            !kiemTraKhoangSlotTrong({
                              san: sanDangChon,
                              lichCuaSan: lichTheoSan.get(sanDangChon.id) ?? [],
                              ngayYYYYMMDD: ngay,
                              tuPhut: tuPhutChon,
                              denPhut: tuPhutChon + tl,
                              buocPhut: thamSo.buocThoiGianPhut,
                              nowMs,
                            });
                          return (
                            <option key={tl} value={tl} disabled={khongTrong}>
                              {dinhDangThoiLuong(tl)}
                              {khongTrong ? " (Trùng lịch)" : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                ) : null}
              </div>
            </fieldset>
          </Panel>
        )}
        {/* Lưới lịch trống (sân × khung 30 phút) */}
        <section className="min-w-0 xl:col-span-8 xl:row-start-1 xl:row-span-2">
          <a
            href="#bang-xac-nhan-dat-san"
            className="sr-only focus:not-sr-only focus:block focus:p-3 focus:underline"
          >
            Đến phần báo giá
          </a>
          <Panel className="overflow-hidden max-sm:[&>div:first-child]:p-3 max-sm:[&>div:first-child]:gap-2">
            <PanelHeader
              title={`Lịch sân · ${dinhDangNgayVN(ngay)}`}
              description={
                cacSan.length === 0
                  ? "Chưa có dữ liệu sân khả dụng trong hệ thống"
                  : gioMoNgay && gioMoNgay.dang_mo_cua
                    ? `${dinhDangPhut(gioMoNgay.gio_mo_phut)}–${dinhDangPhut(gioMoNgay.gio_dong_phut)} · Chọn thêm ô để kéo dài.`
                    : "Trung tâm đóng cửa trong ngày này"
              }
              action={
                <div className="flex flex-wrap items-center gap-1.5">
                  {coLichMoCua && cacMocPhut.length > 0 ? (
                    <div
                      role="group"
                      aria-label="Nhảy nhanh tới buổi"
                      className="flex items-center gap-2 max-sm:[&>button]:min-w-16"
                    >
                      {mocSangDauTien !== null ? (
                        <button
                          type="button"
                          onClick={() => cuonToiBuoi(mocSangDauTien)}
                          className="min-h-11 sm:min-h-8 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          Sáng
                        </button>
                      ) : null}
                      {mocChieuDauTien !== null ? (
                        <button
                          type="button"
                          onClick={() => cuonToiBuoi(mocChieuDauTien)}
                          className="min-h-11 sm:min-h-8 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          Chiều
                        </button>
                      ) : null}
                      {mocToiDauTien !== null ? (
                        <button
                          type="button"
                          onClick={() => cuonToiBuoi(mocToiDauTien)}
                          className="min-h-11 sm:min-h-8 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          Tối
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  <span className="hidden sm:inline font-ledger text-xs font-semibold text-[var(--ink-muted)]">
                    Bước {thamSo.buocThoiGianPhut} phút
                  </span>
                </div>
              }
            />

            {loiTaiLich ? (
              <div
                role="alert"
                className="m-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-4 py-3 text-sm text-[var(--status-crimson)]"
              >
                <p className="font-medium">
                  {loiTaiLich}{" "}
                  <a href="tel:02837252002" className="underline">
                    Gọi lễ tân
                  </a>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void doiNgay(ngay);
                  }}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Thử tải lại
                </button>
              </div>
            ) : cacSan.length === 0 ? (
              <div className="px-5 py-8 text-sm text-[var(--ink-secondary)]">
                <p className="font-semibold text-[var(--ink-primary)]">
                  Hiện chưa có sân khả dụng trong hệ thống.
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Dữ liệu danh sách sân chưa được đồng bộ hoặc toàn bộ sân đang tạm ngưng hoạt động.
                  Vui lòng thử tải lại sau hoặc liên hệ quầy lễ tân.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void taiDanhSachSan();
                  }}
                  className={buttonClasses({ variant: "secondary", size: "sm", className: "mt-3" })}
                >
                  Tải lại danh sách sân
                </button>
              </div>
            ) : !gioMoNgay || !gioMoNgay.dang_mo_cua || cacMocPhut.length === 0 ? (
              <div className="px-5 py-8 text-sm text-[var(--ink-secondary)]">
                <p className="font-semibold text-[var(--ink-primary)]">
                  Trung tâm tạm đóng cửa vào ngày {dinhDangNgayVN(ngay)}.
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Vui lòng chọn ngày khác trong phạm vi đặt trước tối đa ({thamSo.datTruocToiDaNgay}{" "}
                  ngày) để xem khung giờ trống.
                </p>
                {ngayMoCuaGanNhat ? (
                  <button
                    type="button"
                    onClick={() => {
                      void doiNgay(ngayMoCuaGanNhat);
                    }}
                    className={buttonClasses({ variant: "forest", size: "sm", className: "mt-3" })}
                  >
                    Chuyển sang ngày mở cửa gần nhất ({dinhDangNgayVN(ngayMoCuaGanNhat)}) →
                  </button>
                ) : null}
              </div>
            ) : sanLoc.length === 0 ? (
              <div className="px-5 py-8 text-sm text-[var(--ink-secondary)]">
                Không có sân nào phù hợp với bộ lọc môn đã chọn.
              </div>
            ) : (
              <div
                ref={luoiRef}
                aria-busy={dangTaiNgay}
                inert={dangTaiNgay}
                className={`[container-type:inline-size] max-h-[58dvh] overflow-auto scroll-pt-10 scroll-pl-[84px] sm:scroll-pl-[144px] transition-opacity ${dangTaiNgay ? "pointer-events-none opacity-50" : ""}`}
              >
                <table
                  aria-describedby="huong-dan-ban-phim"
                  onKeyDown={dieuHuongLich}
                  onFocus={(event) => {
                    const nut = event.target;
                    if (!(nut instanceof HTMLButtonElement) || nut.tabIndex === 0) return;
                    const cu =
                      event.currentTarget.querySelector<HTMLButtonElement>('button[tabindex="0"]');
                    if (cu) cu.tabIndex = -1;
                    nut.tabIndex = 0;
                  }}
                  aria-label={`Lịch sân ${dinhDangNgayVN(ngay)} (giờ Việt Nam)`}
                  className="min-w-full border-separate border-spacing-0 text-xs [&_th]:border-b [&_td]:border-b"
                >
                  <caption id="huong-dan-ban-phim" className="sr-only">
                    Dùng các phím mũi tên để chuyển giữa các ô trống, nhấn Enter để chọn.
                  </caption>
                  <thead className="sticky top-0 z-20">
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                      <th
                        scope="col"
                        className="sticky left-0 z-10 min-w-[84px] sm:min-w-[144px] border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]"
                      >
                        Sân
                      </th>
                      {cacMocPhut.map((phut) => {
                        return (
                          <th
                            key={phut}
                            scope="col"
                            className="min-w-[max(54px,calc((100cqw-84px)/4))] min-[390px]:min-w-[calc((100cqw-84px)/5)] sm:min-w-[54px] border-r border-[var(--border-hairline)] px-1.5 py-2.5 text-center font-ledger text-xs font-semibold text-[var(--ink-secondary)]"
                          >
                            {dinhDangPhut(phut)}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  {hangLich}
                </table>
              </div>
            )}
          </Panel>
        </section>

        {/* Bảng thông tin đặt sân, xem trước giá/cọc/chính sách hủy & xác nhận N9 */}
        <aside
          aria-label="Báo giá và đặt sân"
          id="bang-xac-nhan-dat-san"
          ref={bangXacNhanRef}
          tabIndex={-1}
          className="min-w-0 scroll-mt-20 xl:col-span-4 xl:col-start-9 xl:row-start-2"
        >
          <Panel className="overflow-hidden">
            <PanelHeader
              tone="forest"
              title="Xác nhận khung giờ & báo giá"
              description={
                cheDo === "tai_quay"
                  ? "Đặt hộ tại quầy · Kiểm tra xung đột dùng chung"
                  : `Đặt sân trực tuyến · Giữ chỗ ${thamSo.thoiGianGiuChoPhut} phút`
              }
            />

            <form onSubmit={xuLyDatSan} className="space-y-4 p-5">
              {thongBaoKhoiPhuc ? (
                <div
                  role="status"
                  className="rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] px-3.5 py-2.5 text-xs text-[var(--status-amber)]"
                >
                  {thongBaoKhoiPhuc}
                </div>
              ) : null}

              {!trungTamSanSangDat ? (
                <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-xs leading-5 text-[var(--ink-secondary)]">
                  <p className="font-semibold text-[var(--ink-primary)]">
                    {cacSan.length === 0
                      ? "Chưa thể đặt sân do chưa có danh sách sân."
                      : `Không nhận đặt sân vào ngày ${dinhDangNgayVN(ngay)}.`}
                  </p>
                  <p>
                    {cacSan.length === 0
                      ? "Vui lòng tải lại danh sách sân ở khung bên trái hoặc liên hệ lễ tân để được hỗ trợ."
                      : "Vui lòng chọn ngày mở cửa khác trên thanh ngày để xem khung giờ trống và báo giá."}
                  </p>
                  {ngayMoCuaGanNhat ? (
                    <button
                      type="button"
                      onClick={() => {
                        void doiNgay(ngayMoCuaGanNhat);
                      }}
                      className={buttonClasses({
                        variant: "forest",
                        size: "sm",
                        className: "w-full",
                      })}
                    >
                      Chọn ngày mở cửa gần nhất ({dinhDangNgayVN(ngayMoCuaGanNhat)})
                    </button>
                  ) : null}
                </div>
              ) : (
                <>
                  {/* Thông tin khách hàng khi lễ tân đặt hộ tại quầy */}
                  {cheDo === "tai_quay" && duToan?.ok ? (
                    <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--status-cobalt-line)] bg-[var(--status-cobalt-tint)] p-3.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--status-cobalt)]">
                        Thông tin khách đặt tại quầy
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          aria-pressed={loaiKhach === "vang_lai"}
                          onClick={() => setLoaiKhach("vang_lai")}
                          className={`min-h-11 rounded-[var(--radius-control)] px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            loaiKhach === "vang_lai"
                              ? "bg-[var(--status-cobalt)] text-white"
                              : "border border-[var(--status-cobalt-line)] bg-[var(--bg-surface)] text-[var(--status-cobalt)]"
                          }`}
                        >
                          Khách vãng lai
                        </button>
                        <button
                          type="button"
                          aria-pressed={loaiKhach === "tai_khoan"}
                          onClick={() => setLoaiKhach("tai_khoan")}
                          className={`min-h-11 rounded-[var(--radius-control)] px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            loaiKhach === "tai_khoan"
                              ? "bg-[var(--status-cobalt)] text-white"
                              : "border border-[var(--status-cobalt-line)] bg-[var(--bg-surface)] text-[var(--status-cobalt)]"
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
                              className="block text-xs font-medium text-[var(--ink-secondary)]"
                            >
                              Họ tên khách vãng lai{" "}
                              <span className="text-[var(--status-crimson)]">*</span>
                            </label>
                            <input
                              id="khach-vang-lai-ten"
                              required
                              type="text"
                              value={khachVangLaiHoTen}
                              onChange={(e) => setKhachVangLaiHoTen(e.target.value)}
                              placeholder="Ví dụ: Nguyễn Văn Bình"
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="khach-vang-lai-sdt"
                              className="block text-xs font-medium text-[var(--ink-secondary)]"
                            >
                              Số điện thoại (tùy chọn)
                            </label>
                            <input
                              id="khach-vang-lai-sdt"
                              type="tel"
                              value={khachVangLaiSdt}
                              onChange={(e) => setKhachVangLaiSdt(e.target.value)}
                              placeholder="09xxxxxxxx"
                              className={INPUT_CLASS}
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
                            className={INPUT_CLASS}
                          />
                          <select
                            aria-label="Chọn khách hàng có tài khoản"
                            value={khachHangId}
                            onChange={(e) => setKhachHangId(e.target.value)}
                            className={INPUT_CLASS}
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
                        <div className="space-y-3 border-y border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-3.5 text-sm">
                          <div className="border-b border-[var(--border-hairline)] pb-2.5">
                            <p className="font-semibold text-[var(--ink-primary)]">
                              <span className="font-ledger">{sanDangChon.ma_san}</span> ·{" "}
                              {sanDangChon.ten_san}
                            </p>
                            <p className="mt-0.5 font-ledger text-xs text-[var(--ink-muted)]">
                              {dinhDangNgayVN(ngay)} · {dinhDangPhut(tuPhutChon)} –{" "}
                              {dinhDangPhut(denPhutChon)} ({NHAN_LOAI_NGAY[duToan.loaiNgay]})
                            </p>
                          </div>

                          <dl className="space-y-1.5 text-sm">
                            <div className="flex items-center justify-between">
                              <dt className="text-[var(--ink-secondary)]">Tiền sân dự kiến</dt>
                              <dd className="font-ledger font-bold text-[var(--ink-primary)]">
                                {dinhDangTienVnd(duToan.tienSan)}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between">
                              <dt className="text-[var(--ink-secondary)]">
                                Cọc tối thiểu ({thamSo.tyLeCocToiThieu}%)
                              </dt>
                              <dd className="font-ledger font-bold text-[var(--emerald-ink)]">
                                {dinhDangTienVnd(duToan.tienCocYeuCau)}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                              <dt>Thời gian giữ chỗ chờ cọc</dt>
                              <dd className="font-ledger font-semibold">
                                {thamSo.thoiGianGiuChoPhut} phút
                              </dd>
                            </div>
                          </dl>

                          <div className="border-t border-[var(--border-hairline)] pt-2.5 text-xs leading-5 text-[var(--ink-secondary)]">
                            <p className="font-semibold text-[var(--ink-primary)]">
                              Chính sách hủy &amp; hoàn cọc:
                            </p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4">
                              <li>
                                Hủy trước ≥ {thamSo.gioHuyMienPhi} giờ: hoàn{" "}
                                <strong className="font-ledger">
                                  {dinhDangTienVnd(duToan.huySom.tienHoan)}
                                </strong>{" "}
                                (phí hủy {dinhDangTienVnd(duToan.huySom.phiHuy)}).
                              </li>
                              <li>
                                Hủy muộn (&lt; {thamSo.gioHuyMienPhi} giờ) hoặc vắng mặt: mất cọc{" "}
                                <strong className="font-ledger">
                                  {dinhDangTienVnd(duToan.huyMuon.phiHuy)}
                                </strong>{" "}
                                (hoàn {dinhDangTienVnd(duToan.huyMuon.tienHoan)}).
                              </li>
                            </ul>
                            {duToan.daQuaMocHuyMienPhi ? (
                              <p className="mt-1.5 font-medium text-[var(--status-amber)]">
                                Còn dưới {thamSo.gioHuyMienPhi} giờ đến giờ chơi. Hủy sau khi xác
                                nhận sẽ mất cọc.
                              </p>
                            ) : null}
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-3 text-xs text-[var(--status-amber)]">
                          {duToan.thongBao}
                        </div>
                      )
                    ) : null
                  ) : (
                    <div className="py-2 text-xs leading-5 text-[var(--ink-secondary)]">
                      Chọn một ô <strong>Trống</strong> để xem giá, tiền cọc{" "}
                      {thamSo.tyLeCocToiThieu}% và chính sách hủy.
                    </div>
                  )}

                  {(coTheDatOnline || coTheDatTaiQuay) && duToan?.ok && (
                    <>
                      <div>
                        <label
                          htmlFor="ghi-chu-dat-san"
                          className="block text-xs font-semibold text-[var(--ink-secondary)]"
                        >
                          Ghi chú (tùy chọn)
                        </label>
                        <input
                          id="ghi-chu-dat-san"
                          type="text"
                          value={ghiChu}
                          onChange={(e) => setGhiChu(e.target.value)}
                          placeholder="Ví dụ: Cần mượn thêm lưới / ghi chú khách"
                          className={INPUT_CLASS}
                        />
                      </div>

                      {/* Xác nhận điều khoản N9 */}
                      <label className="flex items-start gap-2.5 border-y border-[var(--border-hairline)] py-3 text-xs leading-5 text-[var(--ink-secondary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dongYDieuKhoan}
                          onChange={(e) => setDongYDieuKhoan(e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded-[2px] border-[var(--border-control)] accent-[var(--forest-primary)]"
                        />
                        <span>
                          {cheDo === "tai_quay"
                            ? `Khách hàng đã được thông báo giá sân, mức cọc ${thamSo.tyLeCocToiThieu}%, chính sách hủy và đồng ý với `
                            : `Tôi xác nhận đã xem giá sân, mức cọc ${thamSo.tyLeCocToiThieu}%, chính sách hủy và đồng ý với `}
                          <Link
                            href="/dieu-khoan"
                            target="_blank"
                            className="font-semibold text-[var(--forest-primary)] underline hover:text-[var(--emerald-accent)]"
                          >
                            Điều khoản sử dụng{" "}
                            <span className="whitespace-nowrap">({thamSo.phienBanDieuKhoan})</span>
                          </Link>
                          .
                        </span>
                      </label>
                    </>
                  )}
                  {/* Thông báo lỗi & gợi ý xung đột XUNG_DOT */}
                  {loiDatSan ? (
                    <div
                      role="alert"
                      className="space-y-2.5 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-3.5 text-xs text-[var(--status-crimson)]"
                    >
                      <p className="font-semibold">{loiDatSan}</p>
                      {cacGoiY.length > 0 ? (
                        <div className="space-y-1.5">
                          <p className="font-semibold">Gợi ý sân hoặc khung giờ trống thay thế:</p>
                          <div className="flex flex-col gap-1.5">
                            {cacGoiY.map((g, idx) => (
                              <button
                                key={`${g.sanId}-${g.batDau}-${idx}`}
                                type="button"
                                onClick={() => apDungGoiY(g)}
                                className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--bg-surface)] px-2.5 py-2 text-left font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--emerald-accent)] hover:bg-[var(--emerald-tint)] cursor-pointer"
                              >
                                <span>
                                  <span className="font-ledger font-bold text-[var(--emerald-ink)]">
                                    {g.maSan}
                                  </span>{" "}
                                  · {dinhDangGioVN(g.batDau)} – {dinhDangGioVN(g.ketThuc)}
                                </span>
                                <span className="shrink-0 rounded-[var(--radius-slot)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs text-[var(--ink-muted)]">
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
                    <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3.5">
                      <p className="text-xs leading-5 text-[var(--ink-secondary)]">
                        Đăng nhập để giữ chỗ. Sân và giờ đã chọn sẽ được giữ nguyên.{" "}
                        <strong>Thanh toán thử nghiệm</strong>.
                      </p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Hoặc đặt sân trực tiếp qua lễ tân:{" "}
                        <a
                          href="tel:02837252002"
                          className="font-ledger font-semibold text-[var(--forest-primary)] hover:underline"
                        >
                          028 3725 2002
                        </a>
                      </p>
                      <div className="flex flex-col gap-2">
                        <Link
                          href={`/dang-nhap?redirectTo=${encodeURIComponent(
                            taoDuongDanLichTrong({
                              ngay,
                              mon: monLoc,
                              sanId: sanIdChon || null,
                              tuPhut: tuPhutChon,
                              denPhut: denPhutChon,
                            }),
                          )}`}
                          className={buttonClasses({
                            variant: "forest",
                            size: "md",
                            className: "w-full",
                          })}
                        >
                          Đăng nhập để đặt sân
                        </Link>
                        <Link
                          href={`/dang-ky?redirectTo=${encodeURIComponent(
                            taoDuongDanLichTrong({
                              ngay,
                              mon: monLoc,
                              sanId: sanIdChon || null,
                              tuPhut: tuPhutChon,
                              denPhut: denPhutChon,
                            }),
                          )}`}
                          className={buttonClasses({
                            variant: "secondary",
                            size: "md",
                            className: "w-full",
                          })}
                        >
                          Đăng ký tài khoản mới
                        </Link>
                      </div>
                    </div>
                  ) : cheDo === "online" && nguoiDung?.loai === "nhan_vien" ? (
                    <div className="space-y-2.5 rounded-[var(--radius-control)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] p-3.5 text-xs text-[var(--status-amber)]">
                      <p>
                        Bạn đang đăng nhập bằng tài khoản nhân viên ({nguoiDung.hoTen}). Để đặt hộ
                        cho khách hàng, vui lòng chuyển sang trang Đặt sân tại quầy.
                      </p>
                      {nguoiDung.vaiTro === "le_tan" || nguoiDung.vaiTro === "chu_trung_tam" ? (
                        <Link
                          href="/le-tan/dat-ho"
                          className="inline-flex items-center rounded-[var(--radius-control)] bg-[var(--status-cobalt)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--forest-primary)]"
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
                        !duToan?.ok ||
                        !sanDangChon ||
                        tuPhutChon === null ||
                        denPhutChon === null
                      }
                      className={buttonClasses({
                        variant: "accent",
                        size: "lg",
                        className: "w-full",
                      })}
                    >
                      {isPending
                        ? "Đang giữ chỗ và kiểm tra xung đột..."
                        : cheDo === "tai_quay"
                          ? "Tạo lượt đặt tại quầy"
                          : `Xác nhận đặt sân (giữ chỗ ${thamSo.thoiGianGiuChoPhut} phút)`}
                    </button>
                  )}
                </>
              )}
            </form>
          </Panel>
        </aside>
      </div>

      {/* Thanh tóm tắt cố định trên di động khi đã chọn sân & khung giờ */}
      {!dangXemBaoGia && duToan && sanDangChon && tuPhutChon !== null && denPhutChon !== null ? (
        <div
          role="status"
          aria-label="Tóm tắt khung giờ đang chọn"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm xl:hidden"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="min-w-0 break-words">
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                <span className="font-ledger text-[var(--forest-primary)]">
                  {sanDangChon.ma_san}
                </span>{" "}
                · {dinhDangPhut(tuPhutChon)}–{dinhDangPhut(denPhutChon)}
              </p>
              <p className="mt-1 font-ledger text-xs text-[var(--ink-secondary)]">
                {duToan?.ok ? (
                  <>
                    <strong className="block text-sm text-[var(--ink-primary)]">
                      {dinhDangTienVnd(duToan.tienSan)}
                    </strong>
                    Cọc {dinhDangTienVnd(duToan.tienCocYeuCau)}
                  </>
                ) : (
                  "Kiểm tra báo giá"
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                bangXacNhanRef.current?.focus({ preventScroll: true });
                bangXacNhanRef.current?.scrollIntoView({
                  behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "instant"
                    : "smooth",
                  block: "start",
                });
              }}
              className={buttonClasses({ variant: "accent", size: "md", className: "shrink-0" })}
            >
              Tiếp tục
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
