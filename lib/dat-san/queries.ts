import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import {
  type BangGiaItem,
  type ChiTietLuotDat,
  type DoanGiaChup,
  type GioMoCuaItem,
  type KenhDat,
  type KhachHangOption,
  type LichGiuChoItem,
  type LoaiMon,
  type SanItem,
  type ThamSoDatSan,
  type TrangThaiLuotDat,
  type TrangThaiThanhToan,
  congNgayYYYYMMDD,
  laNgayHopLeYYYYMMDD,
  layNgayHienTaiVN,
  taoMocThoiGianVN,
} from "./types";

export interface DuLieuLichTrong {
  readonly ngay: string;
  readonly homNay: string;
  readonly ngayToiDa: string;
  readonly cacSan: readonly SanItem[];
  readonly bangGia: readonly BangGiaItem[];
  readonly gioMoCua: readonly GioMoCuaItem[];
  readonly ngayLe: readonly string[];
  readonly thamSo: ThamSoDatSan;
  readonly lichGiuCho: readonly LichGiuChoItem[];
  readonly errorMessage: string | null;
}

const THAM_SO_MAC_DINH: ThamSoDatSan = {
  buocThoiGianPhut: 30,
  thoiGianGiuChoPhut: 10,
  tyLeCocToiThieu: 30,
  datTruocToiDaNgay: 30,
  gioHuyMienPhi: 24,
  phienBanDieuKhoan: "v1.0-2026-12-01",
};

function docSoNguyenDuong(map: Map<string, string>, khoa: string, macDinh: number): number {
  const raw = map.get(khoa);
  if (!raw) return macDinh;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : macDinh;
}

export async function layDuLieuLichTrong(ngayParam?: string): Promise<DuLieuLichTrong> {
  try {
    const supabase = createPublicClient();

    const [sanRes, bgRes, gmcRes, nlRes, tsRes] = await Promise.all([
      supabase
        .from("san")
        .select(
          "id, ma_san, ten_san, loai_mon, suc_chua, vi_tri, trang_thai, dem_ve_sinh_phut, ghi_chu",
        )
        .order("ma_san", { ascending: true }),
      supabase
        .from("bang_gia")
        .select(
          "id, ma_bang_gia, loai_mon, loai_ngay, tu_phut, den_phut, don_gia_gio, hieu_luc_tu, het_han_tu",
        )
        .order("tu_phut", { ascending: true }),
      supabase
        .from("gio_mo_cua")
        .select(
          "id, thu_trong_tuan, mua, hieu_luc_tu, het_han_tu, gio_mo_phut, gio_dong_phut, dang_mo_cua",
        )
        .order("thu_trong_tuan", { ascending: true }),
      supabase.from("ngay_le").select("ngay").order("ngay", { ascending: true }),
      supabase.from("tham_so_he_thong").select("khoa, gia_tri"),
    ]);

    if (sanRes.error || bgRes.error || gmcRes.error || nlRes.error || tsRes.error) {
      const homNay = layNgayHienTaiVN();
      return {
        ngay: homNay,
        homNay,
        ngayToiDa: congNgayYYYYMMDD(homNay, THAM_SO_MAC_DINH.datTruocToiDaNgay),
        cacSan: [],
        bangGia: [],
        gioMoCua: [],
        ngayLe: [],
        thamSo: THAM_SO_MAC_DINH,
        lichGiuCho: [],
        errorMessage: "Không thể tải dữ liệu lịch trống từ cơ sở dữ liệu lúc này.",
      };
    }

    const tsMap = new Map<string, string>(
      ((tsRes.data ?? []) as { khoa: string; gia_tri: string }[]).map((r) => [r.khoa, r.gia_tri]),
    );

    const thamSo: ThamSoDatSan = {
      buocThoiGianPhut: docSoNguyenDuong(
        tsMap,
        "buoc_thoi_gian_phut",
        THAM_SO_MAC_DINH.buocThoiGianPhut,
      ),
      thoiGianGiuChoPhut: docSoNguyenDuong(
        tsMap,
        "thoi_gian_giu_cho_phut",
        THAM_SO_MAC_DINH.thoiGianGiuChoPhut,
      ),
      tyLeCocToiThieu: docSoNguyenDuong(
        tsMap,
        "ty_le_coc_toi_thieu",
        THAM_SO_MAC_DINH.tyLeCocToiThieu,
      ),
      datTruocToiDaNgay: docSoNguyenDuong(
        tsMap,
        "dat_truoc_toi_da_ngay",
        THAM_SO_MAC_DINH.datTruocToiDaNgay,
      ),
      gioHuyMienPhi: docSoNguyenDuong(tsMap, "gio_huy_mien_phi", THAM_SO_MAC_DINH.gioHuyMienPhi),
      phienBanDieuKhoan:
        tsMap.get("phien_ban_dieu_khoan")?.trim() || THAM_SO_MAC_DINH.phienBanDieuKhoan,
    };

    const homNay = layNgayHienTaiVN();
    const ngayToiDa = congNgayYYYYMMDD(homNay, thamSo.datTruocToiDaNgay);
    let ngay = homNay;
    if (laNgayHopLeYYYYMMDD(ngayParam) && ngayParam >= homNay && ngayParam <= ngayToiDa) {
      ngay = ngayParam;
    }

    const batDauNgayIso = taoMocThoiGianVN(ngay, 0).toISOString();
    const ketThucNgayIso = taoMocThoiGianVN(ngay, 24 * 60).toISOString();

    const lichRes = await supabase
      .from("lich_giu_cho")
      .select(
        "id, san_id, bat_dau, ket_thuc, trang_thai, het_han_giu_cho, loai_nguon, dem_ve_sinh_phut",
      )
      .lt("bat_dau", ketThucNgayIso)
      .gt("ket_thuc", batDauNgayIso)
      .order("bat_dau", { ascending: true });

    return {
      ngay,
      homNay,
      ngayToiDa,
      cacSan: (sanRes.data ?? []) as readonly SanItem[],
      bangGia: (bgRes.data ?? []) as readonly BangGiaItem[],
      gioMoCua: (gmcRes.data ?? []) as readonly GioMoCuaItem[],
      ngayLe: ((nlRes.data ?? []) as { ngay: string }[]).map((r) => r.ngay),
      thamSo,
      lichGiuCho: lichRes.error ? [] : ((lichRes.data ?? []) as readonly LichGiuChoItem[]),
      errorMessage: lichRes.error ? "Không thể tải danh sách khung giờ đang giữ chỗ." : null,
    };
  } catch {
    const homNay = layNgayHienTaiVN();
    return {
      ngay: homNay,
      homNay,
      ngayToiDa: congNgayYYYYMMDD(homNay, THAM_SO_MAC_DINH.datTruocToiDaNgay),
      cacSan: [],
      bangGia: [],
      gioMoCua: [],
      ngayLe: [],
      thamSo: THAM_SO_MAC_DINH,
      lichGiuCho: [],
      errorMessage: "Hệ thống chưa kết nối được cơ sở dữ liệu để hiển thị lịch trống.",
    };
  }
}

function laObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function docBanChupBangGia(raw: unknown): ChiTietLuotDat["ban_chup_bang_gia"] {
  if (!laObject(raw)) return {};
  const cacDoanRaw = Array.isArray(raw["cac_doan"]) ? raw["cac_doan"] : [];
  const cacDoan: DoanGiaChup[] = cacDoanRaw.filter(laObject).map((item) => ({
    tu_phut: typeof item["tu_phut"] === "number" ? item["tu_phut"] : 0,
    den_phut: typeof item["den_phut"] === "number" ? item["den_phut"] : 0,
    ma_bang_gia: typeof item["ma_bang_gia"] === "string" ? item["ma_bang_gia"] : "",
    don_gia_gio: typeof item["don_gia_gio"] === "number" ? item["don_gia_gio"] : 0,
  }));

  return {
    loai_mon: typeof raw["loai_mon"] === "string" ? raw["loai_mon"] : undefined,
    loai_ngay: typeof raw["loai_ngay"] === "string" ? raw["loai_ngay"] : undefined,
    ngay_choi: typeof raw["ngay_choi"] === "string" ? raw["ngay_choi"] : undefined,
    cac_doan: cacDoan,
  };
}

function docBanChupChinhSach(raw: unknown): ChiTietLuotDat["ban_chup_chinh_sach"] {
  if (!laObject(raw)) return {};
  return {
    ty_le_coc_toi_thieu:
      typeof raw["ty_le_coc_toi_thieu"] === "number" ? raw["ty_le_coc_toi_thieu"] : undefined,
    thoi_gian_giu_cho_phut:
      typeof raw["thoi_gian_giu_cho_phut"] === "number" ? raw["thoi_gian_giu_cho_phut"] : undefined,
    gio_huy_mien_phi:
      typeof raw["gio_huy_mien_phi"] === "number" ? raw["gio_huy_mien_phi"] : undefined,
    phien_ban_dieu_khoan:
      typeof raw["phien_ban_dieu_khoan"] === "string" ? raw["phien_ban_dieu_khoan"] : undefined,
  };
}

export async function layChiTietLuotDat(
  maDat: string,
  guestToken?: string,
): Promise<ChiTietLuotDat | null> {
  const maDatChuan = maDat.trim();
  if (!maDatChuan) return null;

  const tokenHopLe =
    typeof guestToken === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(guestToken.trim())
      ? guestToken.trim()
      : null;

  const supabase = tokenHopLe ? createAdminClient() : await createClient();
  let query = supabase
    .from("luot_dat")
    .select(
      "id, ma_dat, ma_nhom_dat, khach_hang_id, san_id, kenh_dat, bat_dau, ket_thuc, tien_san, tien_coc_yeu_cau, tong_du_kien, het_han_giu_cho, trang_thai, trang_thai_thanh_toan, ban_chup_bang_gia, ban_chup_chinh_sach, phien_ban_dieu_khoan, thoi_diem_xac_nhan_dieu_khoan, ghi_chu, created_at",
    )
    .eq("ma_dat", maDatChuan);

  if (tokenHopLe) {
    query = query.eq("access_token", tokenHopLe);
  }

  const { data: ld, error } = await query.maybeSingle();

  if (error || !ld) {
    return null;
  }

  const maNhomDat = typeof ld.ma_nhom_dat === "string" ? ld.ma_nhom_dat : null;

  const [sanRes, khRes, ttRes, nhomRes] = await Promise.all([
    supabase
      .from("san")
      .select("id, ma_san, ten_san, loai_mon, vi_tri")
      .eq("id", ld.san_id)
      .maybeSingle(),
    supabase
      .from("khach_hang")
      .select("id, ma_khach, ho_ten, so_dien_thoai, email")
      .eq("id", ld.khach_hang_id)
      .maybeSingle(),
    supabase
      .from("thanh_toan")
      .select("id, ma_giao_dich, loai, so_tien, phuong_thuc, trang_thai, created_at")
      .eq("luot_dat_id", ld.id)
      .order("created_at", { ascending: false }),
    maNhomDat
      ? supabase
          .from("luot_dat")
          .select(
            "id, ma_dat, bat_dau, ket_thuc, tien_san, tien_coc_yeu_cau, trang_thai, trang_thai_thanh_toan, san:san_id(ma_san, ten_san)",
          )
          .eq("ma_nhom_dat", maNhomDat)
          .order("bat_dau", { ascending: true })
      : Promise.resolve({ data: null, error: null }),
  ]);

  const luotCungNhom: ChiTietLuotDat["luot_cung_nhom"] = (nhomRes.data ?? []).map((row) => {
    const sanObj = Array.isArray(row.san) ? row.san[0] : row.san;
    return {
      id: String(row.id),
      ma_dat: String(row.ma_dat),
      ma_san: sanObj ? String(sanObj.ma_san) : "",
      ten_san: sanObj ? String(sanObj.ten_san) : "",
      bat_dau: String(row.bat_dau),
      ket_thuc: String(row.ket_thuc),
      tien_san: Number(row.tien_san),
      tien_coc_yeu_cau: Number(row.tien_coc_yeu_cau),
      trang_thai: row.trang_thai as TrangThaiLuotDat,
      trang_thai_thanh_toan: row.trang_thai_thanh_toan as TrangThaiThanhToan,
    };
  });

  return {
    id: String(ld.id),
    ma_dat: String(ld.ma_dat),
    ma_nhom_dat: maNhomDat,
    luot_cung_nhom: luotCungNhom,
    kenh_dat: ld.kenh_dat as KenhDat,
    bat_dau: String(ld.bat_dau),
    ket_thuc: String(ld.ket_thuc),
    tien_san: Number(ld.tien_san),
    tien_coc_yeu_cau: Number(ld.tien_coc_yeu_cau),
    tong_du_kien: Number(ld.tong_du_kien),
    het_han_giu_cho: ld.het_han_giu_cho ? String(ld.het_han_giu_cho) : null,
    trang_thai: ld.trang_thai as TrangThaiLuotDat,
    trang_thai_thanh_toan: ld.trang_thai_thanh_toan as TrangThaiThanhToan,
    phien_ban_dieu_khoan: String(ld.phien_ban_dieu_khoan),
    thoi_diem_xac_nhan_dieu_khoan: String(ld.thoi_diem_xac_nhan_dieu_khoan),
    ghi_chu: typeof ld.ghi_chu === "string" ? ld.ghi_chu : null,
    created_at: String(ld.created_at),
    ban_chup_bang_gia: docBanChupBangGia(ld.ban_chup_bang_gia),
    ban_chup_chinh_sach: docBanChupChinhSach(ld.ban_chup_chinh_sach),
    san: sanRes.data
      ? {
          id: String(sanRes.data.id),
          ma_san: String(sanRes.data.ma_san),
          ten_san: String(sanRes.data.ten_san),
          loai_mon: sanRes.data.loai_mon as LoaiMon,
          vi_tri: String(sanRes.data.vi_tri),
        }
      : null,
    khach_hang: khRes.data
      ? {
          id: String(khRes.data.id),
          ma_khach: String(khRes.data.ma_khach),
          ho_ten: String(khRes.data.ho_ten),
          so_dien_thoai:
            typeof khRes.data.so_dien_thoai === "string" ? khRes.data.so_dien_thoai : null,
          email: typeof khRes.data.email === "string" ? khRes.data.email : null,
        }
      : null,
    giao_dich_thanh_toan: (ttRes.data ?? []) as ChiTietLuotDat["giao_dich_thanh_toan"],
  };
}

export async function layDanhSachKhachHangChoLeTan(): Promise<readonly KhachHangOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("khach_hang")
    .select("id, ma_khach, ho_ten, so_dien_thoai, email, hang_hoi_vien")
    .eq("trang_thai", "hoat_dong")
    .order("ho_ten", { ascending: true })
    .limit(200);

  if (error || !data) {
    return [];
  }

  return data as readonly KhachHangOption[];
}
