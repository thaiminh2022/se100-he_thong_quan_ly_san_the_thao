import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface KetQuaGuiEmail {
  readonly ok: boolean;
  readonly daGuiThucTe: boolean;
  readonly trungLap: boolean;
  readonly thongBao: string;
}

export function taoMaChongTrungEmail(loai: string, thamChieuId: string): string {
  return `${loai.trim()}:${thamChieuId.trim()}`;
}

export async function guiEmailCoLog(input: {
  readonly maChongTrung: string;
  readonly loai: string;
  readonly nguoiNhanEmail: string;
  readonly tieuDe: string;
  readonly noiDungHtml: string;
  readonly noiDungTomTat: string;
  readonly luotDatId?: string;
  readonly suCoId?: string;
}): Promise<KetQuaGuiEmail> {
  const email = input.nguoiNhanEmail.trim();
  if (!email) {
    return {
      ok: false,
      daGuiThucTe: false,
      trungLap: false,
      thongBao: "Khách hàng chưa có địa chỉ email.",
    };
  }

  const admin = createAdminClient();

  const { data: daTonTai } = await admin
    .from("nhat_ky_thong_bao")
    .select("id, trang_thai")
    .eq("ma_chong_trung", input.maChongTrung)
    .maybeSingle();

  if (daTonTai) {
    return {
      ok: true,
      daGuiThucTe: daTonTai.trang_thai === "da_gui",
      trungLap: true,
      thongBao: "Email đã được ghi nhận trước đó (chống gửi trùng).",
    };
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const emailFrom = process.env.EMAIL_FROM?.trim() || "San The Thao SE100 <onboarding@resend.dev>";

  let trangThai: "cho_gui" | "da_gui" | "that_bai" = "cho_gui";
  let nhaCungCap: string | null = null;
  let maPhanHoi: string | null = null;
  let loi: string | null = null;
  let thoiDiemGui: string | null = null;

  if (!resendApiKey) {
    loi = "Chưa cấu hình RESEND_API_KEY / SMTP trên môi trường máy chủ.";
  } else {
    nhaCungCap = "resend";
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [email],
          subject: input.tieuDe,
          html: input.noiDungHtml,
        }),
      });

      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (res.ok) {
        trangThai = "da_gui";
        maPhanHoi = body.id ?? null;
        thoiDiemGui = new Date().toISOString();
      } else {
        trangThai = "that_bai";
        loi = body.message ?? `HTTP ${res.status}`;
      }
    } catch (err) {
      trangThai = "that_bai";
      loi = err instanceof Error ? err.message : "Lỗi kết nối dịch vụ email.";
    }
  }

  const { error: insertError } = await admin.from("nhat_ky_thong_bao").insert({
    ma_chong_trung: input.maChongTrung,
    loai: input.loai,
    kenh: "email",
    nguoi_nhan_email: email,
    tieu_de: input.tieuDe,
    noi_dung_tom_tat: input.noiDungTomTat,
    luot_dat_id: input.luotDatId ?? null,
    su_co_id: input.suCoId ?? null,
    trang_thai: trangThai,
    nha_cung_cap: nhaCungCap,
    ma_phan_hoi: maPhanHoi,
    loi,
    thoi_diem_gui: thoiDiemGui,
  });

  if (insertError && /duplicate key|unique/i.test(insertError.message)) {
    return {
      ok: true,
      daGuiThucTe: false,
      trungLap: true,
      thongBao: "Email đã được xử lý đồng thời (chống gửi trùng).",
    };
  }

  return {
    ok: trangThai !== "that_bai",
    daGuiThucTe: trangThai === "da_gui",
    trungLap: false,
    thongBao:
      trangThai === "da_gui"
        ? "Đã gửi email thành công."
        : (loi ?? "Đã ghi nhận thông báo email ở hàng chờ."),
  };
}

export async function guiEmailXacNhanDatSan(maDat: string): Promise<KetQuaGuiEmail> {
  const admin = createAdminClient();
  const { data: ld } = await admin
    .from("luot_dat")
    .select(
      `
      id, ma_dat, bat_dau, ket_thuc, tien_san, tien_coc_yeu_cau,
      san:san_id ( ma_san, ten_san ),
      khach_hang:khach_hang_id ( ho_ten, email )
    `,
    )
    .eq("ma_dat", maDat)
    .maybeSingle();

  if (!ld) {
    return {
      ok: false,
      daGuiThucTe: false,
      trungLap: false,
      thongBao: "Không tìm thấy lượt đặt để gửi email xác nhận.",
    };
  }

  const kh = Array.isArray(ld.khach_hang) ? ld.khach_hang[0] : ld.khach_hang;
  const san = Array.isArray(ld.san) ? ld.san[0] : ld.san;
  const email = (kh as { email?: string | null } | null)?.email ?? "";

  if (!email) {
    return {
      ok: true,
      daGuiThucTe: false,
      trungLap: false,
      thongBao: "Khách hàng không có email (khách vãng lai).",
    };
  }

  const gioVN = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(ld.bat_dau));

  const tenSan = san ? `${san.ma_san} - ${san.ten_san}` : "Sân thể thao";
  return guiEmailCoLog({
    maChongTrung: taoMaChongTrungEmail("xac_nhan_dat_san", ld.id),
    loai: "xac_nhan_dat_san",
    nguoiNhanEmail: email,
    tieuDe: `Xác nhận đặt sân ${ld.ma_dat} (${tenSan})`,
    noiDungTomTat: `Lượt đặt ${ld.ma_dat} tại ${tenSan} lúc ${gioVN} đã được xác nhận.`,
    noiDungHtml: `<p>Xin chào <strong>${kh?.ho_ten ?? "Quý khách"}</strong>,</p>
<p>Lượt đặt sân <strong>${ld.ma_dat}</strong> tại <strong>${tenSan}</strong> vào lúc <strong>${gioVN}</strong> (GMT+7) đã được xác nhận.</p>
<p>Tiền sân: ${ld.tien_san.toLocaleString("vi-VN")} đ · Cọc yêu cầu: ${ld.tien_coc_yeu_cau.toLocaleString("vi-VN")} đ.</p>
<p>Trân trọng,<br/>Trung tâm Thể thao SE100</p>`,
    luotDatId: ld.id,
  });
}

export async function guiEmailThongBaoDongSan(input: {
  readonly luotDatId: string;
  readonly suCoId?: string;
  readonly maDat: string;
  readonly nguoiNhanEmail: string;
  readonly phuongAn: string;
}): Promise<KetQuaGuiEmail> {
  return guiEmailCoLog({
    maChongTrung: taoMaChongTrungEmail(
      "thong_bao_dong_san",
      `${input.luotDatId}:${input.phuongAn}`,
    ),
    loai: "thong_bao_dong_san",
    nguoiNhanEmail: input.nguoiNhanEmail,
    tieuDe: `Thông báo thay đổi lịch sân lượt đặt ${input.maDat}`,
    noiDungTomTat: `Lượt đặt ${input.maDat} đã được xử lý sự cố đóng sân (${input.phuongAn}).`,
    noiDungHtml: `<p>Xin chào Quý khách,</p>
<p>Do sân có sự cố kỹ thuật cần bảo trì, lượt đặt <strong>${input.maDat}</strong> của bạn đã được xử lý theo phương án: <strong>${input.phuongAn}</strong>.</p>
<p>Vui lòng kiểm tra chi tiết trong mục Lịch sử đặt sân hoặc liên hệ quầy lễ tân để được hỗ trợ.</p>`,
    luotDatId: input.luotDatId,
    suCoId: input.suCoId,
  });
}
