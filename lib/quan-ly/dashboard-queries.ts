import type { VaiTroNhanVien } from "@/lib/auth/session";
import {
  dinhDangGioVN,
  dinhDangTienVnd,
  layNgayHienTaiVN,
  taoMocThoiGianVN,
} from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/server";

export interface DashboardMetric {
  readonly label: string;
  readonly value: string;
  readonly detail?: string;
  readonly accent?: "default" | "emerald" | "cobalt" | "crimson" | "amber";
  readonly href?: string;
}

export interface DashboardActionItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly badge: string;
  readonly tone: "emerald" | "amber" | "crimson" | "cobalt" | "neutral";
  readonly href: string;
}

export interface RoleDashboardData {
  readonly tieuDeChinh: string;
  readonly moTaVaiTro: string;
  readonly metrics: readonly DashboardMetric[];
  readonly nhiemVuUuTien: readonly DashboardActionItem[];
  readonly tieuDeDanhSach: string;
  readonly linkTatCa: string;
  readonly nhanLinkTatCa: string;
  readonly loiTaiDuLieu: string | null;
  readonly coCaDangMo?: boolean;
}

/** Lỗi đầu tiên trong các truy vấn song song — không nuốt lỗi lệch lược đồ. */
function loiDauTien(...ketQua: readonly { error: { message: string } | null }[]): string | null {
  return ketQua.find((kq) => kq.error)?.error?.message ?? null;
}

function demTrangThaiSan(sanRows: readonly { trang_thai: string }[]) {
  const tongSan = sanRows.length;
  const sanTrong = sanRows.filter((s) => s.trang_thai === "trong").length;
  const sanDangDung = sanRows.filter((s) => s.trang_thai === "dang_dung").length;
  const sanBaoTri = sanRows.filter((s) => s.trang_thai === "bao_tri").length;
  return { tongSan, sanTrong, sanDangDung, sanBaoTri };
}

export async function layDuLieuDashboardTheoVaiTro(
  vaiTro: VaiTroNhanVien,
): Promise<RoleDashboardData> {
  const supabase = await createClient();
  const homNay = layNgayHienTaiVN();
  const batDauNgayIso = taoMocThoiGianVN(homNay, 0).toISOString();
  const ketThucNgayIso = taoMocThoiGianVN(homNay, 24 * 60).toISOString();

  if (vaiTro === "chu_trung_tam") {
    const [sanRes, luotRes, choHoanRes, suCoRes, suCoCountRes, gdRes] = await Promise.all([
      supabase.from("san").select("id, trang_thai"),
      supabase
        .from("luot_dat")
        .select("id, ma_dat, bat_dau, trang_thai, san:san_id(ma_san)")
        .gte("bat_dau", batDauNgayIso)
        .lt("bat_dau", ketThucNgayIso)
        .in("trang_thai", ["cho_coc", "da_xac_nhan", "dang_su_dung"])
        .order("bat_dau", { ascending: true })
        .limit(6),
      supabase
        .from("luot_dat")
        .select("id", { count: "exact", head: true })
        .eq("trang_thai_thanh_toan", "cho_hoan"),
      supabase
        .from("su_co")
        .select("id, ma_ticket, muc_do, mo_ta, san:san_id(ma_san)")
        .in("trang_thai", ["moi", "dang_xu_ly"])
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("su_co")
        .select("id", { count: "exact", head: true })
        .in("trang_thai", ["moi", "dang_xu_ly"]),
      supabase
        .from("thanh_toan")
        .select("loai, so_tien")
        .eq("trang_thai", "thanh_cong")
        .gte("created_at", batDauNgayIso)
        .lt("created_at", ketThucNgayIso),
    ]);

    const sanStats = demTrangThaiSan((sanRes.data ?? []) as { trang_thai: string }[]);
    const doanhThuHomNay = ((gdRes.data ?? []) as { loai: string; so_tien: number }[]).reduce(
      (tong, gd) => tong + (gd.loai === "hoan" ? -gd.so_tien : gd.so_tien),
      0,
    );
    const suCoDangMo = (suCoRes.data ?? []) as unknown as {
      id: string;
      ma_ticket: string;
      muc_do: string;
      mo_ta: string;
      san: { ma_san: string } | { ma_san: string }[] | null;
    }[];
    const luotSapToi = (luotRes.data ?? []) as unknown as {
      id: string;
      ma_dat: string;
      bat_dau: string;
      trang_thai: string;
      san: { ma_san: string } | { ma_san: string }[] | null;
    }[];

    const nhiemVu: DashboardActionItem[] = [
      ...suCoDangMo.map((sc) => {
        const sanObj = Array.isArray(sc.san) ? sc.san[0] : sc.san;
        return {
          id: `sc-${sc.id}`,
          title: `${sc.ma_ticket}${sanObj ? ` · ${sanObj.ma_san}` : ""}`,
          subtitle: sc.mo_ta,
          badge: sc.muc_do === "nghiem_trong" ? "Nghiêm trọng" : "Đang mở",
          tone: (sc.muc_do === "nghiem_trong" ? "crimson" : "amber") as "crimson" | "amber",
          href: "/su-co",
        };
      }),
      ...luotSapToi.slice(0, 4).map((ld) => {
        const sanObj = Array.isArray(ld.san) ? ld.san[0] : ld.san;
        return {
          id: `ld-${ld.id}`,
          title: `${ld.ma_dat}${sanObj ? ` · ${sanObj.ma_san}` : ""}`,
          subtitle: `Bắt đầu lúc ${dinhDangGioVN(ld.bat_dau)}`,
          badge: ld.trang_thai === "dang_su_dung" ? "Đang chơi" : "Sắp nhận sân",
          tone: (ld.trang_thai === "dang_su_dung" ? "emerald" : "cobalt") as "emerald" | "cobalt",
          href: "/le-tan/hom-nay",
        };
      }),
    ];

    const soSuCoDangMo = suCoCountRes.count ?? suCoDangMo.length;

    return {
      tieuDeChinh: "Tổng quan điều hành trung tâm",
      moTaVaiTro:
        "Theo dõi doanh thu trong ngày, công suất mặt sân, lượt đặt sắp tới, yêu cầu hoàn tiền và sự cố cần xử lý.",
      metrics: [
        {
          label: "Thu ròng hôm nay",
          value: dinhDangTienVnd(doanhThuHomNay),
          detail: "Tổng thu trừ hoàn trong ngày",
          accent: "emerald",
          href: "/ke-toan",
        },
        {
          label: "Tình trạng mặt sân",
          value: sanStats.tongSan > 0 ? `${sanStats.sanTrong}/${sanStats.tongSan} trống` : "—",
          detail: `${sanStats.sanDangDung} đang dùng · ${sanStats.sanBaoTri} bảo trì`,
          accent: "cobalt",
          href: "/quan-ly/san",
        },
        {
          label: "Chờ hoàn tiền",
          value: String(choHoanRes.count ?? 0),
          detail: "Yêu cầu cần duyệt hoàn cọc",
          accent: (choHoanRes.count ?? 0) > 0 ? "amber" : "default",
          href: "/quan-ly/hoan-tien",
        },
        {
          label: "Sự cố đang mở",
          value: String(soSuCoDangMo),
          detail: "Ticket chờ kỹ thuật / đóng sân",
          accent: soSuCoDangMo > 0 ? "crimson" : "default",
          href: "/su-co",
        },
      ],
      nhiemVuUuTien: nhiemVu,
      tieuDeDanhSach: "Sự cố & Lượt đặt nổi bật hôm nay",
      linkTatCa: "/ke-toan",
      nhanLinkTatCa: "Xem báo cáo tài chính →",
      loiTaiDuLieu: loiDauTien(sanRes, luotRes, choHoanRes, suCoRes, suCoCountRes, gdRes),
    };
  }

  if (vaiTro === "le_tan") {
    const [sanRes, caRes, luotRes, luotCountRes, choThuCountRes, tbRes] = await Promise.all([
      supabase.from("san").select("id, trang_thai"),
      supabase
        .from("ca_lam")
        .select("id, ma_ca, thoi_diem_mo")
        .eq("trang_thai", "dang_mo")
        .order("thoi_diem_mo", { ascending: false })
        .limit(1),
      supabase
        .from("luot_dat")
        .select(
          "id, ma_dat, bat_dau, trang_thai, trang_thai_thanh_toan, san:san_id(ma_san), khach_hang:khach_hang_id(ho_ten)",
        )
        .gte("bat_dau", batDauNgayIso)
        .lt("bat_dau", ketThucNgayIso)
        .in("trang_thai", ["cho_coc", "da_xac_nhan", "dang_su_dung"])
        .order("bat_dau", { ascending: true })
        .limit(8),
      supabase
        .from("luot_dat")
        .select("id", { count: "exact", head: true })
        .gte("bat_dau", batDauNgayIso)
        .lt("bat_dau", ketThucNgayIso)
        .in("trang_thai", ["cho_coc", "da_xac_nhan", "dang_su_dung"]),
      supabase
        .from("luot_dat")
        .select("id", { count: "exact", head: true })
        .gte("bat_dau", batDauNgayIso)
        .lt("bat_dau", ketThucNgayIso)
        .in("trang_thai", ["cho_coc", "da_xac_nhan", "dang_su_dung"])
        .in("trang_thai_thanh_toan", ["chua_thu", "thu_mot_phan"]),
      supabase
        .from("thong_bao_noi_bo")
        .select("id", { count: "exact", head: true })
        .eq("vai_tro_nhan", "le_tan")
        .eq("da_doc", false),
    ]);

    const sanStats = demTrangThaiSan((sanRes.data ?? []) as { trang_thai: string }[]);
    const caDangMo = caRes.data?.[0] as { ma_ca: string; thoi_diem_mo: string } | undefined;
    const luotHomNay = (luotRes.data ?? []) as unknown as {
      id: string;
      ma_dat: string;
      bat_dau: string;
      trang_thai: string;
      trang_thai_thanh_toan: string;
      san: { ma_san: string } | { ma_san: string }[] | null;
      khach_hang: { ho_ten: string } | { ho_ten: string }[] | null;
    }[];
    const tongLuotCho = luotCountRes.count ?? luotHomNay.length;
    const choThanhToan =
      choThuCountRes.count ??
      luotHomNay.filter(
        (l) => l.trang_thai_thanh_toan === "chua_thu" || l.trang_thai_thanh_toan === "thu_mot_phan",
      ).length;

    return {
      tieuDeChinh: "Bảng điều phối quầy lễ tân",
      moTaVaiTro:
        "Quản lý ca làm hiện tại, check-in/check-out lượt đặt trong ngày, thu phần còn lại và đặt hộ tại quầy.",
      metrics: [
        {
          label: "Ca làm hiện tại",
          value: caDangMo ? caDangMo.ma_ca : "Chưa mở ca",
          detail: caDangMo
            ? `Mở lúc ${dinhDangGioVN(caDangMo.thoi_diem_mo)}`
            : "Cần mở ca trước khi thu tiền",
          accent: caDangMo ? "emerald" : "amber",
          href: "/le-tan/ca-lam",
        },
        {
          label: "Lượt đặt đang chờ",
          value: String(tongLuotCho),
          detail: `${sanStats.sanTrong}/${sanStats.tongSan} sân đang trống`,
          accent: "cobalt",
          href: "/le-tan/hom-nay",
        },
        {
          label: "Chờ thu tiền / cọc",
          value: String(choThanhToan),
          detail: "Lượt chưa thu đủ hôm nay",
          accent: choThanhToan > 0 ? "amber" : "default",
          href: "/le-tan/hom-nay",
        },
        {
          label: "Thông báo chưa đọc",
          value: String(tbRes.count ?? 0),
          detail: "Cảnh báo đặt mới & sự cố",
          accent: (tbRes.count ?? 0) > 0 ? "crimson" : "default",
          href: "/su-co",
        },
      ],
      nhiemVuUuTien: luotHomNay.slice(0, 6).map((ld) => {
        const sanObj = Array.isArray(ld.san) ? ld.san[0] : ld.san;
        const khObj = Array.isArray(ld.khach_hang) ? ld.khach_hang[0] : ld.khach_hang;
        return {
          id: ld.id,
          title: `${ld.ma_dat}${sanObj ? ` · ${sanObj.ma_san}` : ""}`,
          subtitle: `${khObj?.ho_ten ?? "Khách lẻ"} · ${dinhDangGioVN(ld.bat_dau)}`,
          badge:
            ld.trang_thai === "dang_su_dung"
              ? "Đang chơi"
              : ld.trang_thai === "da_xac_nhan"
                ? "Chờ check-in"
                : "Chờ cọc",
          tone:
            ld.trang_thai === "dang_su_dung"
              ? "emerald"
              : ld.trang_thai === "da_xac_nhan"
                ? "cobalt"
                : "amber",
          href: `/le-tan/hoa-don/${encodeURIComponent(ld.ma_dat)}`,
        };
      }),
      tieuDeDanhSach: "Lượt check-in & thu tiền sắp tới",
      linkTatCa: "/le-tan/hom-nay",
      nhanLinkTatCa: "Mở lịch hôm nay →",
      loiTaiDuLieu: loiDauTien(sanRes, caRes, luotRes, luotCountRes, choThuCountRes, tbRes),
      coCaDangMo: Boolean(caDangMo),
    };
  }

  if (vaiTro === "ke_toan") {
    const [gdRes, gdHomNayRes, congNoRes, choHoanRes, caChoDoiSoatRes] = await Promise.all([
      supabase
        .from("thanh_toan")
        .select("id, ma_giao_dich, loai, so_tien, created_at")
        .eq("trang_thai", "thanh_cong")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("thanh_toan")
        .select("loai, so_tien")
        .eq("trang_thai", "thanh_cong")
        .gte("created_at", batDauNgayIso)
        .lt("created_at", ketThucNgayIso),
      supabase.rpc("bao_cao_cong_no_khach_co_dinh"),
      supabase
        .from("luot_dat")
        .select("id", { count: "exact", head: true })
        .eq("trang_thai_thanh_toan", "cho_hoan"),
      supabase
        .from("ca_lam")
        .select("id", { count: "exact", head: true })
        .eq("trang_thai", "da_chot"),
    ]);

    const gdList = (gdRes.data ?? []) as {
      id: string;
      ma_giao_dich: string;
      loai: string;
      so_tien: number;
      created_at: string;
    }[];
    const thuHomNay = ((gdHomNayRes.data ?? []) as { loai: string; so_tien: number }[]).reduce(
      (t, g) => t + (g.loai === "hoan" ? -g.so_tien : g.so_tien),
      0,
    );

    const congNoObj = (congNoRes.data ?? {}) as {
      tong_con_no?: number;
      danh_sach?: { so_luot_chua_tat_toan?: number }[];
    };
    const tongCongNo = Number(congNoObj.tong_con_no ?? 0);
    const soLuotNo = (congNoObj.danh_sach ?? []).reduce(
      (t, kh) => t + Number(kh.so_luot_chua_tat_toan ?? 0),
      0,
    );

    return {
      tieuDeChinh: "Tổng quan tài chính & đối soát",
      moTaVaiTro:
        "Theo dõi dòng tiền trong ngày, công nợ khách cố định, đối soát ca thu ngân và giao dịch hoàn tiền.",
      metrics: [
        {
          label: "Dòng tiền hôm nay",
          value: dinhDangTienVnd(thuHomNay),
          detail: "Giao dịch thành công trong ngày",
          accent: "emerald",
          href: "/ke-toan?tab=so-cai",
        },
        {
          label: "Công nợ khách cố định",
          value: dinhDangTienVnd(tongCongNo),
          detail: `${soLuotNo} lượt chưa tất toán`,
          accent: tongCongNo > 0 ? "amber" : "default",
          href: "/ke-toan?tab=cong-no-ca",
        },
        {
          label: "Chờ hoàn tiền",
          value: String(choHoanRes.count ?? 0),
          detail: "Yêu cầu chờ giải ngân",
          accent: (choHoanRes.count ?? 0) > 0 ? "crimson" : "default",
          href: "/quan-ly/hoan-tien",
        },
        {
          label: "Ca đã chốt",
          value: String(caChoDoiSoatRes.count ?? 0),
          detail: "Sẵn sàng kiểm tra đối soát",
          accent: "cobalt",
          href: "/ke-toan?tab=cong-no-ca",
        },
      ],
      nhiemVuUuTien: gdList.slice(0, 6).map((g) => ({
        id: g.id,
        title: g.ma_giao_dich,
        subtitle: dinhDangGioVN(g.created_at),
        badge: `${g.loai === "hoan" ? "-" : "+"}${dinhDangTienVnd(g.so_tien)}`,
        tone: g.loai === "hoan" ? "crimson" : "emerald",
        href: "/ke-toan?tab=so-cai",
      })),
      tieuDeDanhSach: "Giao dịch sổ cái gần nhất",
      linkTatCa: "/ke-toan",
      nhanLinkTatCa: "Mở báo cáo kế toán →",
      loiTaiDuLieu: loiDauTien(gdRes, gdHomNayRes, congNoRes, choHoanRes, caChoDoiSoatRes),
    };
  }

  if (vaiTro === "quan_ly_vat_tu") {
    const [hhRes, thueRes, boSungCountRes] = await Promise.all([
      supabase
        .from("hang_hoa_dung_cu")
        .select("id, ma_hang, ten_hang, ton_kho, muc_canh_bao")
        .order("ton_kho", { ascending: true }),
      supabase
        .from("phieu_thue_dung_cu")
        .select("id", { count: "exact", head: true })
        .eq("trang_thai", "dang_thue"),
      supabase
        .from("yeu_cau_bo_sung_kho")
        .select("id", { count: "exact", head: true })
        .eq("trang_thai", "cho_duyet"),
    ]);

    const hangHoa = (hhRes.data ?? []) as {
      id: string;
      ma_hang: string;
      ten_hang: string;
      ton_kho: number;
      muc_canh_bao: number;
    }[];
    const sapHet = hangHoa.filter((h) => h.ton_kho <= h.muc_canh_bao);
    const soYeuCauCho = boSungCountRes.count ?? 0;

    return {
      tieuDeChinh: "Tổng quan kho & dụng cụ thể thao",
      moTaVaiTro:
        "Giám sát mặt hàng dưới định mức cảnh báo, phiếu thuê dụng cụ đang mở và đề xuất nhập bổ sung.",
      metrics: [
        {
          label: "Dưới mức cảnh báo",
          value: String(sapHet.length),
          detail: `Trên tổng ${hangHoa.length} mặt hàng kho`,
          accent: sapHet.length > 0 ? "crimson" : "emerald",
          href: "/vat-tu",
        },
        {
          label: "Đang cho thuê",
          value: String(thueRes.count ?? 0),
          detail: "Phiếu thuê dụng cụ chưa trả",
          accent: "cobalt",
          href: "/vat-tu",
        },
        {
          label: "Đề xuất nhập kho",
          value: String(soYeuCauCho),
          detail: "Phiếu bổ sung đang chờ duyệt",
          accent: soYeuCauCho > 0 ? "amber" : "default",
          href: "/vat-tu",
        },
        {
          label: "Tổng danh mục kho",
          value: String(hangHoa.length),
          detail: "Đồ uống F&B & dụng cụ cho thuê",
          accent: "default",
          href: "/vat-tu",
        },
      ],
      nhiemVuUuTien: sapHet.slice(0, 6).map((h) => ({
        id: h.id,
        title: `${h.ma_hang} · ${h.ten_hang}`,
        subtitle: `Tồn kho: ${h.ton_kho} (ngưỡng cảnh báo ${h.muc_canh_bao})`,
        badge: h.ton_kho === 0 ? "Hết hàng" : "Sắp hết",
        tone: h.ton_kho === 0 ? "crimson" : "amber",
        href: "/vat-tu",
      })),
      tieuDeDanhSach: "Mặt hàng cần ưu tiên bổ sung",
      linkTatCa: "/vat-tu",
      nhanLinkTatCa: "Mở quản lý kho & vật tư →",
      loiTaiDuLieu: loiDauTien(hhRes, thueRes, boSungCountRes),
    };
  }

  // nhan_vien_ve_sinh: chỉ truy vấn san, lich_giu_cho, nhiem_vu_ve_sinh (không có PII/tài chính)
  const [sanRes, nvRes, nvCountRes] = await Promise.all([
    supabase.from("san").select("id, ma_san, ten_san, trang_thai"),
    supabase
      .from("nhiem_vu_ve_sinh")
      .select("id, san_id, khung_gio_du_kien, chi_thi, trang_thai")
      .in("trang_thai", ["moi", "dang_lam"])
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("nhiem_vu_ve_sinh")
      .select("id", { count: "exact", head: true })
      .in("trang_thai", ["moi", "dang_lam"]),
  ]);

  const sanList = (sanRes.data ?? []) as {
    id: string;
    ma_san: string;
    ten_san: string;
    trang_thai: string;
  }[];
  const sanStats = demTrangThaiSan(sanList);
  const sanMap = new Map(sanList.map((s) => [s.id, s]));
  const nhiemVuList = (nvRes.data ?? []) as {
    id: string;
    san_id: string;
    khung_gio_du_kien: string | null;
    chi_thi: string;
    trang_thai: string;
  }[];
  const soNhiemVuCho = nvCountRes.count ?? nhiemVuList.length;

  return {
    tieuDeChinh: "Bảng điều phối vệ sinh & bảo trì",
    moTaVaiTro:
      "Theo dõi tình trạng mặt sân trong ngày và danh sách nhiệm vụ vệ sinh / dọn dẹp được giao.",
    metrics: [
      {
        label: "Nhiệm vụ đang chờ",
        value: String(soNhiemVuCho),
        detail: "Chưa làm hoặc đang thực hiện",
        accent: soNhiemVuCho > 0 ? "amber" : "emerald",
        href: "/ve-sinh",
      },
      {
        label: "Sân sẵn sàng",
        value: sanStats.tongSan > 0 ? `${sanStats.sanTrong}/${sanStats.tongSan}` : "—",
        detail: `${sanStats.sanDangDung} sân đang sử dụng`,
        accent: "emerald",
        href: "/ve-sinh",
      },
      {
        label: "Sân đang bảo trì",
        value: String(sanStats.sanBaoTri),
        accent: sanStats.sanBaoTri > 0 ? "crimson" : "default",
        href: "/ve-sinh",
      },
      {
        label: "Tổng số sân",
        value: String(sanStats.tongSan),
        detail: "Cầu lông · Pickleball · Tennis",
        accent: "default",
        href: "/ve-sinh",
      },
    ],
    nhiemVuUuTien: nhiemVuList.map((nv) => {
      const san = sanMap.get(nv.san_id);
      return {
        id: nv.id,
        title: san ? `${san.ma_san} · ${san.ten_san}` : "Sân chưa xác định",
        subtitle: nv.khung_gio_du_kien ? `${nv.khung_gio_du_kien} · ${nv.chi_thi}` : nv.chi_thi,
        badge: nv.trang_thai === "dang_lam" ? "Đang dọn" : "Chưa làm",
        tone: nv.trang_thai === "dang_lam" ? "cobalt" : "amber",
        href: "/ve-sinh",
      };
    }),
    tieuDeDanhSach: "Nhiệm vụ vệ sinh được giao",
    linkTatCa: "/ve-sinh",
    nhanLinkTatCa: "Mở bảng lịch vệ sinh →",
    loiTaiDuLieu: loiDauTien(sanRes, nvRes, nvCountRes),
  };
}
