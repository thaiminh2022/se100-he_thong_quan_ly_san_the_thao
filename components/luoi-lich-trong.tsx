"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  datNhieuKhungGioOnlineAction,
  datNhieuKhungGioTaiQuayAction,
  datSanKhachVangLaiOnlineAction,
  datSanOnlineAction,
  datSanTaiQuayAction,
} from "@/lib/dat-san/actions";
import { taoDuongDanLichTrong, timNgayMoCuaGanNhat } from "@/lib/dat-san/booking-url";
import {
  type KhoangChonSlot,
  type OChonSlot,
  daoTrangThaiOChon,
  gomOChonThanhCacKhoang,
  khoaOChon,
  tachKhoangThanhCacO,
  xoaKhoangKhoiOChon,
} from "@/lib/dat-san/nhom-khung-gio";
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
  type LoaiNgay,
  NHAN_THU_TRONG_TUAN,
  type SanItem,
  type ThamSoDatSan,
  dinhDangNgayVN,
  dinhDangPhut,
  layThongTinGioVN,
  layThuTrongTuanVN,
  taoMocThoiGianVN,
} from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/client";
import {
  BookingConfirmPanel,
  type KhoangChonHienThi,
  type ThongTinNguoiDungLuoi,
} from "./lich-trong/booking-confirm-panel";
import { CourtAgendaList } from "./lich-trong/court-agenda-list";
import { FilterToolbar } from "./lich-trong/filter-toolbar";
import { MAU_SLOT } from "./lich-trong/helpers";
import { MobileSelectionBar } from "./lich-trong/mobile-selection-bar";
import { QuickPickPanel } from "./lich-trong/quick-pick-panel";
import { type CheDoXemLich, SlotMatrixTable } from "./lich-trong/slot-matrix-table";

export type { ThongTinNguoiDungLuoi };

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

function tinhDuToanNhieuKhoang(params: {
  readonly cacKhoangChon: readonly KhoangChonSlot[];
  readonly cacSan: readonly SanItem[];
  readonly bangGia: readonly BangGiaItem[];
  readonly ngayLe: readonly string[];
  readonly thamSo: ThamSoDatSan;
  readonly ngay: string;
  readonly nowMs: number;
  readonly loaiNgayMacDinh: LoaiNgay;
  readonly tamNgung: boolean;
}) {
  if (params.cacKhoangChon.length === 0 || params.tamNgung) {
    return { duToan: null, cacKhoangHienThi: [] as KhoangChonHienThi[] };
  }
  const sanMap = new Map(params.cacSan.map((s) => [s.id, s]));
  const danhSach: KhoangChonHienThi[] = [];
  let tongTienSan = 0;
  let tongTienCoc = 0;
  let tongHuySomPhi = 0;
  let tongHuySomHoan = 0;
  let tongHuyMuonPhi = 0;
  let tongHuyMuonHoan = 0;
  let daQuaMocHuyMienPhi = false;
  let loaiNgayChung = params.loaiNgayMacDinh;

  for (const khoang of params.cacKhoangChon) {
    const san = sanMap.get(khoang.sanId);
    if (!san) continue;
    const kq = tinhDuToanDatSan({
      loaiMon: san.loai_mon,
      bangGia: params.bangGia,
      ngayLe: params.ngayLe,
      thamSo: params.thamSo,
      ngayYYYYMMDD: params.ngay,
      tuPhut: khoang.tuPhut,
      denPhut: khoang.denPhut,
      nowMs: params.nowMs,
    });
    if (!kq.ok) {
      return { duToan: kq, cacKhoangHienThi: [] as KhoangChonHienThi[] };
    }
    loaiNgayChung = kq.loaiNgay;
    tongTienSan += kq.tienSan;
    tongTienCoc += kq.tienCocYeuCau;
    tongHuySomPhi += kq.huySom.phiHuy;
    tongHuySomHoan += kq.huySom.tienHoan;
    tongHuyMuonPhi += kq.huyMuon.phiHuy;
    tongHuyMuonHoan += kq.huyMuon.tienHoan;
    if (kq.daQuaMocHuyMienPhi) daQuaMocHuyMienPhi = true;
    danhSach.push({ khoang, san, tienSan: kq.tienSan });
  }

  if (danhSach.length === 0) {
    return { duToan: null, cacKhoangHienThi: [] as KhoangChonHienThi[] };
  }

  return {
    cacKhoangHienThi: danhSach,
    duToan: {
      ok: true as const,
      loaiNgay: loaiNgayChung,
      tienSan: tongTienSan,
      tienCocYeuCau: tongTienCoc,
      huySom: { phiHuy: tongHuySomPhi, tienHoan: tongHuySomHoan },
      huyMuon: { phiHuy: tongHuyMuonPhi, tienHoan: tongHuyMuonHoan },
      daQuaMocHuyMienPhi,
    },
  };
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
  const [cheDoXem, setCheDoXem] = useState<CheDoXemLich>("luoi");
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

  const [cacOChon, setCacOChon] = useState<readonly OChonSlot[]>(() =>
    khoiPhucBanDau.sanId && khoiPhucBanDau.tuPhut !== null && khoiPhucBanDau.denPhut !== null
      ? tachKhoangThanhCacO(
          khoiPhucBanDau.sanId,
          khoiPhucBanDau.tuPhut,
          khoiPhucBanDau.denPhut,
          thamSo.buocThoiGianPhut,
        )
      : [],
  );
  const cacOChonSet = useMemo(
    () => new Set(cacOChon.map((o) => khoaOChon(o.sanId, o.phut))),
    [cacOChon],
  );
  const cacKhoangChon = useMemo(
    () => gomOChonThanhCacKhoang(cacOChon, thamSo.buocThoiGianPhut),
    [cacOChon, thamSo.buocThoiGianPhut],
  );
  const khoangDau = cacKhoangChon[0] ?? null;
  const sanIdChon = khoangDau?.sanId ?? "";
  const tuPhutChon = khoangDau?.tuPhut ?? null;
  const denPhutChon = khoangDau?.denPhut ?? null;

  const datMotKhoang = useCallback(
    (sanId: string, tuPhut: number | null, denPhut: number | null) => {
      if (!sanId || tuPhut === null || denPhut === null || tuPhut >= denPhut) {
        setCacOChon([]);
        return;
      }
      setCacOChon(tachKhoangThanhCacO(sanId, tuPhut, denPhut, thamSo.buocThoiGianPhut));
    },
    [thamSo.buocThoiGianPhut],
  );

  const [thongBaoKhoiPhuc, setThongBaoKhoiPhuc] = useState<string | null>(khoiPhucBanDau.canhBao);
  const [dongYDieuKhoan, setDongYDieuKhoan] = useState(false);
  const [ghiChu, setGhiChu] = useState("");

  const [loaiKhach, setLoaiKhach] = useState<"tai_khoan" | "vang_lai">("vang_lai");
  const [timKhach, setTimKhach] = useState("");
  const [khachHangId, setKhachHangId] = useState<string>(danhSachKhachHang[0]?.id ?? "");
  const [khachVangLaiHoTen, setKhachVangLaiHoTen] = useState("");
  const [khachVangLaiSdt, setKhachVangLaiSdt] = useState("");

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

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => clearInterval(timer);
  }, []);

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
    setCacOChon([]);
    setLoiDatSan(null);
    setThongBaoKhoiPhuc(null);
    setLoiTaiLich(null);
    setCacGoiY([]);
    setDangTaiNgay(true);
    await taiLichGiuChoTheoNgay(ngayMoi);
  };

  const xoaLuaChon = () => {
    setDongYDieuKhoan(false);
    setCacOChon([]);
    setLoiDatSan(null);
    setThongBaoKhoiPhuc(null);
    setCacGoiY([]);
  };

  const xoaMotKhoang = (khoang: KhoangChonSlot) => {
    setCacOChon((prev) => xoaKhoangKhoiOChon(prev, khoang));
    setLoiDatSan(null);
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

  const ketQuaDuToan = useMemo(
    () =>
      tinhDuToanNhieuKhoang({
        cacKhoangChon,
        cacSan,
        bangGia,
        ngayLe,
        thamSo,
        ngay,
        nowMs,
        loaiNgayMacDinh: loaiNgayDangXem,
        tamNgung: dangTaiNgay || Boolean(loiTaiLich),
      }),
    [
      bangGia,
      cacKhoangChon,
      cacSan,
      dangTaiNgay,
      loaiNgayDangXem,
      loiTaiLich,
      ngay,
      ngayLe,
      nowMs,
      thamSo,
    ],
  );
  const duToan = ketQuaDuToan.duToan;
  const cacKhoangHienThi = ketQuaDuToan.cacKhoangHienThi;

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
      setCacOChon((prev) => {
        const next = daoTrangThaiOChon(prev, san.id, phut);
        if (gomOChonThanhCacKhoang(next, buoc).length > 10) {
          setLoiDatSan("Mỗi lần đặt chỉ hỗ trợ tối đa 10 khung giờ riêng biệt.");
          return prev;
        }
        return next;
      });
    },
    [thamSo.buocThoiGianPhut],
  );

  const onChangeSanNhanh = (idMoi: string) => {
    setLoiDatSan(null);
    setThongBaoKhoiPhuc(null);
    setCacGoiY([]);
    if (!idMoi) {
      setCacOChon([]);
      return;
    }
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
    ) {
      datMotKhoang(idMoi, tuPhutChon, denPhutChon);
      return;
    }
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
      datMotKhoang(idMoi, mocHopLe, mocHopLe + thamSo.buocThoiGianPhut);
    } else {
      setCacOChon([]);
      setThongBaoKhoiPhuc("Sân này đã hết giờ trống. Vui lòng chọn sân khác.");
    }
  };

  const onChangeGioBatDau = (val: number) => {
    if (!gioMoNgay || !sanIdChon) return;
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
    datMotKhoang(sanIdChon, val, denMoi);
    setLoiDatSan(null);
    setThongBaoKhoiPhuc(null);
    setCacGoiY([]);
  };

  const onChangeThoiLuong = (tl: number) => {
    if (tuPhutChon === null || !sanIdChon) return;
    datMotKhoang(sanIdChon, tuPhutChon, tuPhutChon + tl);
    setLoiDatSan(null);
    setCacGoiY([]);
  };

  const apDungGoiY = (goiY: GoiYDatSan) => {
    const batDauInfo = layThongTinGioVN(goiY.batDau);
    const ketThucInfo = layThongTinGioVN(goiY.ketThuc);
    const denPhut =
      ketThucInfo.ngay !== batDauInfo.ngay && ketThucInfo.phut === 0 ? 1440 : ketThucInfo.phut;

    if (batDauInfo.ngay !== ngay) {
      void doiNgay(batDauInfo.ngay);
    }
    if (!sanLoc.some((san) => san.id === goiY.sanId)) setMonLoc("tat_ca");
    datMotKhoang(goiY.sanId, batDauInfo.phut, denPhut);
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

  const xuLyDatSan = (e: FormEvent) => {
    e.preventDefault();
    setLoiDatSan(null);
    setCacGoiY([]);

    if (cacKhoangChon.length === 0) {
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

    startTransition(async () => {
      if (cheDo === "online" && !nguoiDung) {
        const cacKhungGio = cacKhoangChon.map((k) => ({
          sanId: k.sanId,
          batDauIso: taoMocThoiGianVN(ngay, k.tuPhut).toISOString(),
          ketThucIso: taoMocThoiGianVN(ngay, k.denPhut).toISOString(),
        }));
        const ketQua = await datSanKhachVangLaiOnlineAction({
          cacKhungGio,
          hoTen: khachVangLaiHoTen,
          soDienThoai: khachVangLaiSdt,
          xacNhanDieuKhoan: dongYDieuKhoan,
          ghiChu,
        });
        if (ketQua.ok) {
          const nhomParam = ketQua.maNhomDat ? "&nhom=1" : "";
          router.push(
            `/thanh-toan/gia-lap?maDat=${encodeURIComponent(ketQua.maDat)}&token=${encodeURIComponent(ketQua.accessToken)}${nhomParam}`,
          );
          return;
        }
        setLoiDatSan(ketQua.thongBao);
        void taiLichGiuChoTheoNgay(ngayRef.current);
        return;
      }

      if (cacKhoangChon.length === 1) {
        const khoang = cacKhoangChon[0]!;
        const batDauIso = taoMocThoiGianVN(ngay, khoang.tuPhut).toISOString();
        const ketThucIso = taoMocThoiGianVN(ngay, khoang.denPhut).toISOString();
        const ketQua =
          cheDo === "online"
            ? await datSanOnlineAction({
                sanId: khoang.sanId,
                batDauIso,
                ketThucIso,
                xacNhanDieuKhoan: dongYDieuKhoan,
                ghiChu,
              })
            : await datSanTaiQuayAction({
                sanId: khoang.sanId,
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
        return;
      }

      const cacKhungGio = cacKhoangChon.map((k) => ({
        sanId: k.sanId,
        batDauIso: taoMocThoiGianVN(ngay, k.tuPhut).toISOString(),
        ketThucIso: taoMocThoiGianVN(ngay, k.denPhut).toISOString(),
      }));

      const ketQua =
        cheDo === "online"
          ? await datNhieuKhungGioOnlineAction({
              cacKhungGio,
              xacNhanDieuKhoan: dongYDieuKhoan,
              ghiChu,
            })
          : await datNhieuKhungGioTaiQuayAction({
              cacKhungGio,
              xacNhanDieuKhoan: dongYDieuKhoan,
              loaiKhach,
              khachHangId: loaiKhach === "tai_khoan" ? khachHangId : undefined,
              khachVangLaiHoTen: loaiKhach === "vang_lai" ? khachVangLaiHoTen : undefined,
              khachVangLaiSoDienThoai: loaiKhach === "vang_lai" ? khachVangLaiSdt : undefined,
              ghiChu,
            });

      if (ketQua.ok) {
        router.push(`/dat-san/${encodeURIComponent(ketQua.maDatDauTien)}`);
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
                <p className="sr-only text-xs font-normal text-[var(--ink-muted)] sm:not-sr-only sm:max-w-[132px] sm:truncate">
                  {san.ten_san}
                </p>
              </th>

              {mocGio.map(({ phut, slotBatDauMs, slotKetThucMs, nhanGio }, idx) => {
                const trangThai = tinhTrangThaiSlot({
                  san,
                  lichCuaSan,
                  slotBatDauMs,
                  slotKetThucMs,
                  nowMs,
                });
                const daQuaGio = slotBatDauMs < nowMs - 60_000;
                const dangDuocChon = cacOChonSet.has(khoaOChon(san.id, phut));
                const laDauChon =
                  dangDuocChon &&
                  !cacOChonSet.has(khoaOChon(san.id, phut - thamSo.buocThoiGianPhut));
                const laCuoiChon =
                  dangDuocChon &&
                  !cacOChonSet.has(khoaOChon(san.id, phut + thamSo.buocThoiGianPhut));
                const coTheBam = trangThai === "trong" && !daQuaGio;
                const mau = MAU_SLOT[trangThai];

                // Kiểm tra ô kế tiếp có cùng trạng thái khối đặc để nối liền mạch kiểu Alobo
                const oKe = mocGio[idx + 1];
                let noiLienPhai = false;
                if (oKe) {
                  if (dangDuocChon) {
                    noiLienPhai = !laCuoiChon;
                  } else if (trangThai !== "trong") {
                    const ttKe = tinhTrangThaiSlot({
                      san,
                      lichCuaSan,
                      slotBatDauMs: oKe.slotBatDauMs,
                      slotKetThucMs: oKe.slotKetThucMs,
                      nowMs,
                    });
                    noiLienPhai = ttKe === trangThai;
                  }
                }

                return (
                  <td
                    key={phut}
                    className={`p-0 text-center align-middle border-b border-[var(--border-hairline)] ${
                      noiLienPhai ? "border-r-0" : "border-r border-[var(--border-hairline)]"
                    }`}
                  >
                    {coTheBam ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => chonSlot(san, phut)}
                        data-testid={`slot-${san.ma_san}-${dinhDangPhut(phut)}`}
                        data-trang-thai={trangThai}
                        aria-pressed={dangDuocChon}
                        aria-label={`${san.ma_san} ${nhanGio} ${dangDuocChon ? "Đang chọn" : mau.nhan}`}
                        title={`${san.ma_san} (${nhanGio}): ${dangDuocChon ? "Đang chọn – nhấn để bỏ chọn" : mau.nhan}`}
                        className={`flex h-11 sm:h-10 scroll-mb-28 xl:scroll-mb-0 w-full cursor-pointer items-center justify-center transition-colors ${
                          dangDuocChon
                            ? `bg-[var(--emerald-accent)] text-white border-y-2 border-[var(--forest-deep)] ${
                                laDauChon ? "border-l-2" : ""
                              } ${laCuoiChon ? "border-r-2" : ""}`
                            : mau.bg
                        }`}
                      >
                        {laDauChon ? (
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M3.5 8.5 6.5 11.5 12.5 4.5"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : null}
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
                        className={`block h-11 sm:h-10 w-full ${
                          daQuaGio && trangThai === "trong" ? "bg-[#e5e7eb]" : mau.bg
                        }`}
                      />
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
    cacOChonSet,
    chonSlot,
    lichTheoSan,
    ngay,
    nowMs,
    sanLoc,
    thamSo.buocThoiGianPhut,
  ]);

  useEffect(() => {
    if (cheDoXem !== "luoi") return;
    const luoi = luoiRef.current;
    if (!luoi || luoi.querySelector('button[tabindex="0"]')) return;
    const nut =
      luoi.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ??
      luoi.querySelector<HTMLButtonElement>("tbody button");
    if (nut) nut.tabIndex = 0;
  }, [hangLich, loiTaiLich, cheDoXem]);

  function cuonToiCot(luoi: HTMLDivElement, cot: number) {
    const hang = luoi.querySelector("tr");
    const dich = hang?.cells[cot];
    const dau = hang?.cells[1];
    if (dich && dau) luoi.scrollLeft = dich.offsetLeft - dau.offsetLeft;
  }

  useEffect(() => {
    if (cheDoXem !== "luoi") return;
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
  }, [ngay, homNay, monLoc, dangTaiNgay, loiTaiLich, cheDoXem]);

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
      <FilterToolbar
        ngay={ngay}
        homNay={homNay}
        ngayToiDa={ngayToiDa}
        thuDangXem={thuDangXem}
        loaiNgayDangXem={loaiNgayDangXem}
        trangThaiRealtime={trangThaiRealtime}
        dangTaiNgay={dangTaiNgay}
        monLoc={monLoc}
        cacSan={cacSan}
        onDoiNgay={(ngayMoi) => {
          void doiNgay(ngayMoi);
        }}
        onDoiMon={doiMon}
      />

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12 xl:grid-rows-[auto_1fr] xl:items-start xl:gap-x-6">
        {trungTamSanSangDat && !loiTaiLich ? (
          <QuickPickPanel
            moChonNhanh={moChonNhanh}
            onToggleMo={() => setMoChonNhanh(!moChonNhanh)}
            dangTaiNgay={dangTaiNgay}
            ngay={ngay}
            nowMs={nowMs}
            buocPhut={thamSo.buocThoiGianPhut}
            gioMoNgay={gioMoNgay}
            cacMocPhut={cacMocPhut}
            cacThoiLuongHopLe={cacThoiLuongHopLe}
            sanLoc={sanLoc}
            sanDangChon={sanDangChon}
            sanIdChon={sanIdChon}
            tuPhutChon={tuPhutChon}
            denPhutChon={denPhutChon}
            lichTheoSan={lichTheoSan}
            onChangeSan={onChangeSanNhanh}
            onChangeGioBatDau={onChangeGioBatDau}
            onChangeThoiLuong={onChangeThoiLuong}
            onXoaLuaChon={xoaLuaChon}
          />
        ) : null}

        <SlotMatrixTable
          ngay={ngay}
          cacSan={cacSan}
          sanLoc={sanLoc}
          gioMoNgay={gioMoNgay}
          coLichMoCua={coLichMoCua}
          cacMocPhut={cacMocPhut}
          datTruocToiDaNgay={thamSo.datTruocToiDaNgay}
          mocSangDauTien={mocSangDauTien}
          mocChieuDauTien={mocChieuDauTien}
          mocToiDauTien={mocToiDauTien}
          loiTaiLich={loiTaiLich}
          dangTaiNgay={dangTaiNgay}
          ngayMoCuaGanNhat={ngayMoCuaGanNhat}
          luoiRef={luoiRef}
          hangLich={hangLich}
          cheDoXem={cheDoXem}
          onChangeCheDoXem={setCheDoXem}
          agendaContent={
            <CourtAgendaList
              ngay={ngay}
              sanLoc={sanLoc}
              cacMocPhut={cacMocPhut}
              buocPhut={thamSo.buocThoiGianPhut}
              lichTheoSan={lichTheoSan}
              nowMs={nowMs}
              sanIdChon={sanIdChon}
              tuPhutChon={tuPhutChon}
              denPhutChon={denPhutChon}
              onChonSlot={chonSlot}
            />
          }
          onDoiNgay={(ngayMoi) => {
            void doiNgay(ngayMoi);
          }}
          onTaiDanhSachSan={() => {
            void taiDanhSachSan();
          }}
          onCuonToiBuoi={cuonToiBuoi}
        />

        <BookingConfirmPanel
          cheDo={cheDo}
          thamSo={thamSo}
          ngay={ngay}
          monLoc={monLoc}
          cacSanCount={cacSan.length}
          trungTamSanSangDat={trungTamSanSangDat}
          ngayMoCuaGanNhat={ngayMoCuaGanNhat}
          nguoiDung={nguoiDung}
          coTheDatOnline={coTheDatOnline}
          coTheDatTaiQuay={coTheDatTaiQuay}
          sanDangChon={sanDangChon}
          sanIdChon={sanIdChon}
          tuPhutChon={tuPhutChon}
          denPhutChon={denPhutChon}
          cacKhoangHienThi={cacKhoangHienThi}
          onXoaKhoang={xoaMotKhoang}
          onXoaTatCa={xoaLuaChon}
          duToan={duToan}
          thongBaoKhoiPhuc={thongBaoKhoiPhuc}
          loaiKhach={loaiKhach}
          onChangeLoaiKhach={setLoaiKhach}
          timKhach={timKhach}
          onChangeTimKhach={setTimKhach}
          khachHangId={khachHangId}
          onChangeKhachHangId={setKhachHangId}
          danhSachKhachLoc={danhSachKhachLoc}
          khachVangLaiHoTen={khachVangLaiHoTen}
          onChangeKhachVangLaiHoTen={setKhachVangLaiHoTen}
          khachVangLaiSdt={khachVangLaiSdt}
          onChangeKhachVangLaiSdt={setKhachVangLaiSdt}
          ghiChu={ghiChu}
          onChangeGhiChu={setGhiChu}
          dongYDieuKhoan={dongYDieuKhoan}
          onChangeDongYDieuKhoan={setDongYDieuKhoan}
          loiDatSan={loiDatSan}
          cacGoiY={cacGoiY}
          isPending={isPending}
          bangXacNhanRef={bangXacNhanRef}
          onDoiNgay={(ngayMoi) => {
            void doiNgay(ngayMoi);
          }}
          onApDungGoiY={apDungGoiY}
          onSubmit={xuLyDatSan}
        />
      </div>

      {!dangXemBaoGia && duToan && sanDangChon && tuPhutChon !== null && denPhutChon !== null ? (
        <MobileSelectionBar
          sanDangChon={sanDangChon}
          tuPhutChon={tuPhutChon}
          denPhutChon={denPhutChon}
          duToan={duToan}
          bangXacNhanRef={bangXacNhanRef}
        />
      ) : null}
    </div>
  );
}
