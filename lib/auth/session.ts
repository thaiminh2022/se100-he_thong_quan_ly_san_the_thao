import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const VAI_TRO_NHAN_VIEN = [
  "chu_trung_tam",
  "le_tan",
  "ke_toan",
  "quan_ly_vat_tu",
  "nhan_vien_ve_sinh",
] as const;

export type VaiTroNhanVien = (typeof VAI_TRO_NHAN_VIEN)[number];

export type TrangThaiNhanVien = "hoat_dong" | "nghi_viec" | "thu_hoi";

export interface NguoiDungHienTai {
  id: string;
  email: string;
  loai: "nhan_vien" | "khach_hang";
  vaiTro?: VaiTroNhanVien;
  hoTen: string;
  nhanVienId?: string;
  khachHangId?: string;
  trangThai: string;
}

export interface NhanVienHienTai extends NguoiDungHienTai {
  loai: "nhan_vien";
  vaiTro: VaiTroNhanVien;
  nhanVienId: string;
}

export interface MucMenu {
  href: string;
  nhan: string;
  moTa: string;
}

export const NHAN_VAI_TRO: Record<VaiTroNhanVien, string> = {
  chu_trung_tam: "Chủ trung tâm",
  le_tan: "Lễ tân",
  ke_toan: "Kế toán",
  quan_ly_vat_tu: "Quản lý vật tư",
  nhan_vien_ve_sinh: "Nhân viên vệ sinh",
};

export function laVaiTroNhanVien(value: unknown): value is VaiTroNhanVien {
  return typeof value === "string" && (VAI_TRO_NHAN_VIEN as readonly string[]).includes(value);
}

// Đọc phiên hiện tại bằng supabase.auth.getUser() (không dùng user_metadata để phân quyền,
// không gọi signOut() khi render RSC). Trả về null nếu chưa đăng nhập hoặc tài khoản bị thu hồi/khóa.
export async function layNguoiDungHienTai(): Promise<NguoiDungHienTai | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: nhanVien, error: nvError } = await supabase
    .from("nhan_vien")
    .select("id, ho_ten, vai_tro, trang_thai")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!nvError && nhanVien) {
    if (nhanVien.trang_thai !== "hoat_dong" || !laVaiTroNhanVien(nhanVien.vai_tro)) {
      return null;
    }

    return {
      id: user.id,
      email: user.email ?? "",
      loai: "nhan_vien",
      vaiTro: nhanVien.vai_tro,
      hoTen: nhanVien.ho_ten,
      nhanVienId: nhanVien.id,
      trangThai: nhanVien.trang_thai,
    };
  }

  // Tài khoản được đánh dấu nhân viên ở app_metadata nhưng không có hồ sơ hoạt động -> từ chối.
  if (user.app_metadata?.is_staff === true) {
    return null;
  }

  const { data: khachHang, error: khError } = await supabase
    .from("khach_hang")
    .select("id, ho_ten, trang_thai")
    .eq("user_id", user.id)
    .maybeSingle();

  if (khError || !khachHang || khachHang.trang_thai !== "hoat_dong") {
    return null;
  }

  return {
    id: user.id,
    email: user.email ?? "",
    loai: "khach_hang",
    hoTen: khachHang.ho_ten,
    khachHangId: khachHang.id,
    trangThai: khachHang.trang_thai,
  };
}

export async function yeuCauDangNhap(): Promise<NguoiDungHienTai> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    redirect("/dang-nhap");
  }
  return nguoiDung;
}

export async function yeuCauVaiTro(roles: readonly VaiTroNhanVien[]): Promise<NhanVienHienTai> {
  const nguoiDung = await yeuCauDangNhap();
  if (
    nguoiDung.loai !== "nhan_vien" ||
    !nguoiDung.vaiTro ||
    !nguoiDung.nhanVienId ||
    !roles.includes(nguoiDung.vaiTro)
  ) {
    redirect("/khong-co-quyen");
  }

  return {
    ...nguoiDung,
    loai: "nhan_vien",
    vaiTro: nguoiDung.vaiTro,
    nhanVienId: nguoiDung.nhanVienId,
  };
}

export async function kiemTraVaiTroAction(
  roles: readonly VaiTroNhanVien[],
): Promise<
  { ok: true; nguoiDung: NhanVienHienTai } | { ok: false; status: 401 | 403; thongBao: string }
> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) {
    return {
      ok: false,
      status: 401,
      thongBao: "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.",
    };
  }

  if (
    nguoiDung.loai !== "nhan_vien" ||
    !nguoiDung.vaiTro ||
    !nguoiDung.nhanVienId ||
    !roles.includes(nguoiDung.vaiTro)
  ) {
    return {
      ok: false,
      status: 403,
      thongBao: "Bạn không có quyền thực hiện thao tác này.",
    };
  }

  return {
    ok: true,
    nguoiDung: {
      ...nguoiDung,
      loai: "nhan_vien",
      vaiTro: nguoiDung.vaiTro,
      nhanVienId: nguoiDung.nhanVienId,
    },
  };
}

const MENU_THEO_VAI_TRO: Record<VaiTroNhanVien, readonly MucMenu[]> = {
  chu_trung_tam: [
    {
      href: "/quan-ly",
      nhan: "Tổng quan quản lý",
      moTa: "Điều hướng các phân hệ trung tâm",
    },
    {
      href: "/quan-ly/san",
      nhan: "Quản lý sân",
      moTa: "Thêm, sửa, cập nhật trạng thái sân",
    },
    {
      href: "/quan-ly/bang-gia",
      nhan: "Bảng giá",
      moTa: "Cấu hình đơn giá theo khung giờ và ngày",
    },
    {
      href: "/quan-ly/gio-mo-cua",
      nhan: "Giờ mở cửa",
      moTa: "Thiết lập khung giờ hoạt động theo thứ",
    },
    {
      href: "/quan-ly/cau-hinh",
      nhan: "Cấu hình tham số",
      moTa: "Điều chỉnh quy tắc đặt sân, hủy cọc, hội viên và khấu hao",
    },
    {
      href: "/quan-ly/nhan-vien",
      nhan: "Nhân viên & phân quyền",
      moTa: "Tạo tài khoản, đổi vai trò, thu hồi quyền",
    },
    {
      href: "/le-tan/dat-ho",
      nhan: "Đặt sân tại quầy",
      moTa: "Đặt hộ khách trực tiếp và khách vãng lai",
    },
    {
      href: "/le-tan/lich-lap-lai",
      nhan: "Lịch lặp lại",
      moTa: "Tạo chuỗi đặt sân hằng tuần cho khách cố định",
    },
    {
      href: "/quan-ly/bao-tri",
      nhan: "Lịch bảo trì",
      moTa: "Lên lịch bảo trì định kỳ và chặn đặt sân",
    },
    {
      href: "/le-tan/hom-nay",
      nhan: "Lịch hôm nay & Check-in",
      moTa: "Danh sách lượt đặt trong ngày, check-in và check-out",
    },
    {
      href: "/le-tan/ca-lam",
      nhan: "Ca làm & Chốt ca",
      moTa: "Mở ca, chốt ca và đối soát chênh lệch thu chi",
    },
    {
      href: "/quan-ly/hoan-tien",
      nhan: "Duyệt hoàn tiền",
      moTa: "Phê duyệt và xác nhận chứng từ hoàn tiền",
    },
    {
      href: "/quan-ly/khuyen-mai",
      nhan: "Hội viên & Voucher",
      moTa: "Tạo và phê duyệt voucher khuyến mãi",
    },
    {
      href: "/quan-ly/giai-dau",
      nhan: "Giải đấu",
      moTa: "Tổ chức giải đấu và gán lịch chiếm sân",
    },
    {
      href: "/quan-ly/danh-gia",
      nhan: "Đánh giá & Riêng tư",
      moTa: "Phản hồi đánh giá 1-5 sao và xử lý yêu cầu dữ liệu",
    },
    {
      href: "/su-co",
      nhan: "Sự cố & Đóng sân",
      moTa: "Quản lý ticket sự cố và xử lý lượt bị ảnh hưởng",
    },
    {
      href: "/ke-toan",
      nhan: "Kế toán & doanh thu",
      moTa: "Theo dõi giao dịch thu và báo cáo tài chính",
    },
    {
      href: "/quan-ly/nhat-ky",
      nhan: "Nhật ký thao tác",
      moTa: "Tra cứu lịch sử sửa đổi tiền, lịch và quyền (bất biến)",
    },
    {
      href: "/vat-tu",
      nhan: "Kho & vật tư",
      moTa: "Danh mục hàng hóa, dụng cụ và tồn khả dụng",
    },
    {
      href: "/ve-sinh",
      nhan: "Lịch vệ sinh sân",
      moTa: "Theo dõi khung giờ sân trống và đệm vệ sinh",
    },
  ],
  le_tan: [
    {
      href: "/quan-ly",
      nhan: "Tổng quan quầy lễ tân",
      moTa: "Các tác vụ tiếp nhận và đặt sân tại quầy",
    },
    {
      href: "/le-tan/dat-ho",
      nhan: "Đặt sân tại quầy",
      moTa: "Đặt hộ khách có tài khoản hoặc khách vãng lai",
    },
    {
      href: "/le-tan/lich-lap-lai",
      nhan: "Lịch lặp lại",
      moTa: "Tạo chuỗi đặt sân hằng tuần cho khách cố định",
    },
    {
      href: "/quan-ly/bao-tri",
      nhan: "Lịch bảo trì",
      moTa: "Lên lịch bảo trì định kỳ và chặn đặt sân",
    },
    {
      href: "/le-tan/hom-nay",
      nhan: "Lịch hôm nay & Check-in",
      moTa: "Danh sách lượt đặt trong ngày, check-in và check-out",
    },
    {
      href: "/le-tan/ca-lam",
      nhan: "Ca làm & Chốt ca",
      moTa: "Mở ca trước khi thu tiền và chốt ca cuối ngày",
    },
    {
      href: "/quan-ly/hoan-tien",
      nhan: "Yêu cầu hoàn tiền",
      moTa: "Tạo và theo dõi yêu cầu hoàn tiền cho khách",
    },
    {
      href: "/quan-ly/khuyen-mai",
      nhan: "Voucher & Khuyến mãi",
      moTa: "Xem và đề xuất voucher khuyến mãi",
    },
    {
      href: "/quan-ly/danh-gia",
      nhan: "Đánh giá khách hàng",
      moTa: "Theo dõi và phản hồi đánh giá từ khách",
    },
    {
      href: "/su-co",
      nhan: "Sự cố & Đóng sân",
      moTa: "Báo cáo sự cố và xử lý lượt đặt bị ảnh hưởng",
    },
    {
      href: "/lich-trong",
      nhan: "Lịch trống trực quan",
      moTa: "Xem trạng thái các sân theo ngày và khung giờ",
    },
  ],
  ke_toan: [
    {
      href: "/quan-ly",
      nhan: "Tổng quan kế toán",
      moTa: "Điều hướng khu vực tài chính và kiểm toán",
    },
    {
      href: "/ke-toan",
      nhan: "Kế toán & doanh thu",
      moTa: "Báo cáo giao dịch thanh toán và doanh thu",
    },
    {
      href: "/quan-ly/nhat-ky",
      nhan: "Nhật ký thao tác",
      moTa: "Tra cứu lịch sử sửa đổi tiền, lịch và quyền (bất biến)",
    },
    {
      href: "/le-tan/ca-lam",
      nhan: "Đối soát ca làm",
      moTa: "Kiểm tra chốt ca và xử lý chênh lệch thu chi",
    },
    {
      href: "/quan-ly/hoan-tien",
      nhan: "Theo dõi hoàn tiền",
      moTa: "Kiểm tra các yêu cầu hoàn tiền và chứng từ",
    },
  ],
  quan_ly_vat_tu: [
    {
      href: "/quan-ly",
      nhan: "Tổng quan kho",
      moTa: "Điều hướng quản lý vật tư và dụng cụ",
    },
    {
      href: "/vat-tu",
      nhan: "Kho & vật tư",
      moTa: "Danh mục hàng hóa, dụng cụ và cảnh báo tồn tối thiểu",
    },
    {
      href: "/vat-tu/quay",
      nhan: "Quầy F&B & thuê dụng cụ",
      moTa: "Bán nước, đồ ăn và cho thuê dụng cụ gắn vào lượt đặt hôm nay",
    },
    {
      href: "/su-co",
      nhan: "Báo sự cố sân",
      moTa: "Ghi nhận và theo dõi ticket sự cố cơ sở vật chất",
    },
  ],
  nhan_vien_ve_sinh: [
    {
      href: "/quan-ly",
      nhan: "Tổng quan vệ sinh",
      moTa: "Điều hướng lịch vệ sinh và kiểm tra sân",
    },
    {
      href: "/ve-sinh",
      nhan: "Lịch vệ sinh sân",
      moTa: "Xem lịch giữ chỗ không chứa thông tin khách hàng",
    },
    {
      href: "/su-co",
      nhan: "Báo sự cố sân",
      moTa: "Báo cáo hư hỏng mặt sân, lưới, đèn cần khắc phục",
    },
  ],
};

export function layMenuTheoVaiTro(vaiTro: VaiTroNhanVien): readonly MucMenu[] {
  return MENU_THEO_VAI_TRO[vaiTro];
}
