import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalShell } from "@/components/portal-shell";
import { CaLam } from "@/domain/ca-lam";
import { Panel } from "@/components/ui/panel";
import { yeuCauVaiTro } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CaLamPanel, type CaLamRow, type NhanVienOption } from "./ca-lam-panel";

export const metadata: Metadata = {
  title: "Ca làm & Đối soát | Quản lý Sân Thể thao",
};

async function CaLamNoiDung() {
  const nguoiDung = await yeuCauVaiTro(["chu_trung_tam", "le_tan", "ke_toan"]);
  const supabase = await createClient();

  const [caMoRes, lichSuRes, nvRes] = await Promise.all([
    supabase
      .from("ca_lam")
      .select(
        "id, ma_ca, nhan_vien_id, thoi_diem_mo, thoi_diem_chot, tien_mat_dau_ca, trang_thai, du_kien_tien_mat, du_kien_pos, du_kien_qr, thuc_te_tien_mat, thuc_te_pos, thuc_te_qr, chenh_lech_tien_mat, chenh_lech_pos, chenh_lech_qr, ly_do_chenh_lech, trang_thai_xu_ly",
      )
      .eq("nhan_vien_id", nguoiDung.nhanVienId)
      .eq("trang_thai", "dang_mo")
      .maybeSingle(),
    supabase
      .from("ca_lam")
      .select(
        `
        id, ma_ca, nhan_vien_id, thoi_diem_mo, thoi_diem_chot, tien_mat_dau_ca, trang_thai,
        du_kien_tien_mat, du_kien_pos, du_kien_qr, thuc_te_tien_mat, thuc_te_pos, thuc_te_qr,
        chenh_lech_tien_mat, chenh_lech_pos, chenh_lech_qr, ly_do_chenh_lech, trang_thai_xu_ly,
        nhan_vien:nhan_vien_id ( ho_ten, ma_nhan_vien ),
        nguoi_phu_trach:nguoi_phu_trach_id ( ho_ten, ma_nhan_vien )
      `,
      )
      .order("thoi_diem_mo", { ascending: false })
      .limit(30),
    supabase
      .from("nhan_vien")
      .select("id, ma_nhan_vien, ho_ten, vai_tro")
      .eq("trang_thai", "hoat_dong")
      .order("ma_nhan_vien", { ascending: true }),
  ]);

  const caDangMo = (caMoRes.data as CaLamRow | null) ?? null;

  // Số dự kiến của ca đang mở do lớp miền CaLam tính (đã trừ tiền hoàn theo kênh, khớp chot_ca_lam).
  const duKienCaMo = { tienMat: 0, pos: 0, qr: 0, hoan: 0 };
  if (caDangMo) {
    const { data: gdCa } = await supabase
      .from("thanh_toan")
      .select("loai, phuong_thuc, so_tien, trang_thai")
      .eq("ca_lam_id", caDangMo.id)
      .eq("trang_thai", "thanh_cong");

    const ca = new CaLam({
      maCa: caDangMo.ma_ca,
      nhanVienId: caDangMo.nhan_vien_id,
      tienMatDauCa: caDangMo.tien_mat_dau_ca,
    });
    for (const gd of gdCa ?? []) {
      if (gd.loai === "thu" || gd.loai === "hoan") {
        ca.ghiNhanGiaoDich({ loai: gd.loai, phuongThuc: gd.phuong_thuc, soTien: gd.so_tien });
      }
    }
    duKienCaMo.tienMat = ca.tongTienMatDuKienTrongKet - caDangMo.tien_mat_dau_ca;
    duKienCaMo.pos = ca.duKienPosSauHoan;
    duKienCaMo.qr = ca.duKienQrSauHoan;
    duKienCaMo.hoan = ca.duKienHoanTien;
  }

  const lichSuCa = ((lichSuRes.data ?? []) as unknown as CaLamRow[]).map((row) => ({
    ...row,
    nhan_vien: Array.isArray(row.nhan_vien) ? (row.nhan_vien[0] ?? null) : row.nhan_vien,
    nguoi_phu_trach: Array.isArray(row.nguoi_phu_trach)
      ? (row.nguoi_phu_trach[0] ?? null)
      : row.nguoi_phu_trach,
  }));

  return (
    <PortalShell
      nguoiDung={{
        hoTen: nguoiDung.hoTen,
        email: nguoiDung.email,
        vaiTro: nguoiDung.vaiTro,
      }}
      tieuDe="Ca làm & Đối soát"
    >
      <div className="space-y-6">
        <Panel className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--status-amber)]">
            Vận hành ca làm &amp; Đối soát · G1, D5
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Mở ca, Chốt ca &amp; Đối soát
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Mọi khoản thu tại quầy đều gắn với ca làm đang mở. Khi chốt ca có chênh lệch, hệ thống
            bắt buộc ghi nhận lý do và người phụ trách.
          </p>
        </Panel>

        <CaLamPanel
          vaiTro={nguoiDung.vaiTro}
          caDangMo={caDangMo}
          duKienCaMo={duKienCaMo}
          lichSuCa={lichSuCa}
          danhSachNhanVien={(nvRes.data ?? []) as readonly NhanVienOption[]}
        />
      </div>
    </PortalShell>
  );
}

export default function CaLamPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-6 text-sm text-[var(--ink-muted)]">
          Đang tải thông tin ca làm...
        </div>
      }
    >
      <CaLamNoiDung />
    </Suspense>
  );
}
