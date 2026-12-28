import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface KetQuaGuiEmail {
  readonly ok: boolean;
  readonly daGuiThucTe: boolean;
  readonly trungLap: boolean;
  readonly thongBao: string;
}

export interface KetQuaXuLyHangDoiNhacLich {
  readonly ok: boolean;
  readonly soHangDoiMoi: number;
  readonly soDaHuyCu: number;
  readonly soDaGui: number;
  readonly soThatBai: number;
  readonly soChoCauHinh: number;
}

export function taoMaChongTrungEmail(loai: string, thamChieuId: string): string {
  return `${loai.trim()}:${thamChieuId.trim()}`;
}

async function goiResendApi(input: {
  readonly maChongTrung: string;
  readonly email: string;
  readonly tieuDe: string;
  readonly noiDungHtml: string;
}): Promise<{
  readonly trangThai: "cho_gui" | "da_gui" | "that_bai";
  readonly nhaCungCap: string | null;
  readonly maPhanHoi: string | null;
  readonly loi: string | null;
  readonly thoiDiemGui: string | null;
}> {
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const emailFrom = process.env.EMAIL_FROM?.trim() || "Fastfield <onboarding@resend.dev>";

  if (!resendApiKey) {
    return {
      trangThai: "cho_gui",
      nhaCungCap: null,
      maPhanHoi: null,
      loi: "Chưa cấu hình RESEND_API_KEY / SMTP trên môi trường máy chủ.",
      thoiDiemGui: null,
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": input.maChongTrung,
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [input.email],
        subject: input.tieuDe,
        html: input.noiDungHtml,
      }),
    });

    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (res.ok) {
      return {
        trangThai: "da_gui",
        nhaCungCap: "resend",
        maPhanHoi: body.id ?? null,
        loi: null,
        thoiDiemGui: new Date().toISOString(),
      };
    }

    return {
      trangThai: "that_bai",
      nhaCungCap: "resend",
      maPhanHoi: null,
      loi: body.message ?? `HTTP ${res.status}`,
      thoiDiemGui: null,
    };
  } catch (err) {
    return {
      trangThai: "that_bai",
      nhaCungCap: "resend",
      maPhanHoi: null,
      loi: err instanceof Error ? err.message : "Lỗi kết nối dịch vụ email.",
      thoiDiemGui: null,
    };
  }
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
  const nowIso = new Date().toISOString();

  // 1. Atomic outbox claim: chèn bản ghi 'cho_gui' trước khi gọi nhà cung cấp email
  const { data: insertedRows, error: insertError } = await admin
    .from("nhat_ky_thong_bao")
    .upsert(
      {
        ma_chong_trung: input.maChongTrung,
        loai: input.loai,
        kenh: "email",
        nguoi_nhan_email: email,
        tieu_de: input.tieuDe,
        noi_dung_tom_tat: input.noiDungTomTat,
        noi_dung_html: input.noiDungHtml,
        luot_dat_id: input.luotDatId ?? null,
        su_co_id: input.suCoId ?? null,
        trang_thai: "cho_gui",
        so_lan_thu: 1,
        lan_thu_cuoi: nowIso,
      },
      { onConflict: "ma_chong_trung", ignoreDuplicates: true },
    )
    .select("id");

  if (insertError) {
    return {
      ok: false,
      daGuiThucTe: false,
      trungLap: false,
      thongBao: `Không thể ghi nhận hàng chờ email: ${insertError.message}`,
    };
  }

  let logId = insertedRows?.[0]?.id ?? null;

  if (!logId) {
    const { data: existing } = await admin
      .from("nhat_ky_thong_bao")
      .select("id, trang_thai, so_lan_thu")
      .eq("ma_chong_trung", input.maChongTrung)
      .maybeSingle();

    if (!existing) {
      return {
        ok: true,
        daGuiThucTe: false,
        trungLap: true,
        thongBao: "Email đã được xử lý đồng thời (chống gửi trùng).",
      };
    }

    if (existing.trang_thai === "da_gui") {
      return {
        ok: true,
        daGuiThucTe: false,
        trungLap: true,
        thongBao: "Email đã được gửi thành công trước đó (chống gửi trùng).",
      };
    }

    if (existing.trang_thai === "cho_gui") {
      return {
        ok: true,
        daGuiThucTe: false,
        trungLap: true,
        thongBao: "Email đã nằm trong hàng chờ hoặc đang được gửi.",
      };
    }

    // Cho phép thử lại một cách nguyên vẹn nếu lần trước thất bại
    const { data: retried } = await admin
      .from("nhat_ky_thong_bao")
      .update({
        trang_thai: "cho_gui",
        so_lan_thu: (existing.so_lan_thu ?? 0) + 1,
        lan_thu_cuoi: nowIso,
        loi: null,
      })
      .eq("id", existing.id)
      .eq("trang_thai", "that_bai")
      .select("id")
      .maybeSingle();

    if (!retried) {
      return {
        ok: true,
        daGuiThucTe: false,
        trungLap: true,
        thongBao: "Email đang được tiến trình khác thử gửi lại.",
      };
    }

    logId = retried.id;
  }

  // 2. Gọi Resend (với Idempotency-Key) và cập nhật trạng thái trung thực
  const ketQuaGui = await goiResendApi({
    maChongTrung: input.maChongTrung,
    email,
    tieuDe: input.tieuDe,
    noiDungHtml: input.noiDungHtml,
  });

  await admin
    .from("nhat_ky_thong_bao")
    .update({
      trang_thai: ketQuaGui.trangThai,
      nha_cung_cap: ketQuaGui.nhaCungCap,
      ma_phan_hoi: ketQuaGui.maPhanHoi,
      loi: ketQuaGui.loi,
      thoi_diem_gui: ketQuaGui.thoiDiemGui,
    })
    .eq("id", logId);

  return {
    ok: ketQuaGui.trangThai !== "that_bai",
    daGuiThucTe: ketQuaGui.trangThai === "da_gui",
    trungLap: false,
    thongBao:
      ketQuaGui.trangThai === "da_gui"
        ? "Đã gửi email thành công."
        : (ketQuaGui.loi ?? "Đã ghi nhận thông báo email ở hàng chờ."),
  };
}

export async function xuLyHangDoiNhacLich(gioiHan = 50): Promise<KetQuaXuLyHangDoiNhacLich> {
  const admin = createAdminClient();
  const { data: queueData } = await admin.rpc("tao_hang_doi_nhac_lich_60_phut");
  const soHangDoiMoi =
    typeof queueData === "object" &&
    queueData !== null &&
    "so_hang_doi_moi" in queueData &&
    typeof queueData.so_hang_doi_moi === "number"
      ? queueData.so_hang_doi_moi
      : 0;
  const soDaHuyCu =
    typeof queueData === "object" &&
    queueData !== null &&
    "so_da_huy_cu" in queueData &&
    typeof queueData.so_da_huy_cu === "number"
      ? queueData.so_da_huy_cu
      : 0;

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey) {
    const { count } = await admin
      .from("nhat_ky_thong_bao")
      .select("id", { count: "exact", head: true })
      .eq("loai", "nhac_lich_60_phut")
      .in("trang_thai", ["cho_gui", "that_bai"])
      .lt("so_lan_thu", 3);

    return {
      ok: true,
      soHangDoiMoi,
      soDaHuyCu,
      soDaGui: 0,
      soThatBai: 0,
      soChoCauHinh: count ?? 0,
    };
  }

  const { data: claimedRows, error: claimError } = await admin.rpc("nhan_hang_doi_nhac_lich", {
    p_gioi_han: gioiHan,
    p_thoi_gian_khoa_giay: 300,
  });

  if (claimError) {
    return {
      ok: false,
      soHangDoiMoi,
      soDaHuyCu,
      soDaGui: 0,
      soThatBai: 0,
      soChoCauHinh: 0,
    };
  }

  let soDaGui = 0;
  let soThatBai = 0;
  let soChoCauHinh = 0;

  for (const row of claimedRows ?? []) {
    const res = await goiResendApi({
      maChongTrung: row.ma_chong_trung ?? `nhac_lich:${row.id}`,
      email: row.nguoi_nhan_email,
      tieuDe: row.tieu_de,
      noiDungHtml: row.noi_dung_html ?? `<p>${row.noi_dung_tom_tat ?? row.tieu_de}</p>`,
    });

    await admin
      .from("nhat_ky_thong_bao")
      .update({
        trang_thai: res.trangThai,
        nha_cung_cap: res.nhaCungCap,
        ma_phan_hoi: res.maPhanHoi,
        loi: res.loi,
        thoi_diem_gui: res.thoiDiemGui,
        dang_xu_ly_den: null,
      })
      .eq("id", row.id);

    if (res.trangThai === "da_gui") {
      soDaGui += 1;
    } else if (res.trangThai === "that_bai") {
      soThatBai += 1;
    } else {
      soChoCauHinh += 1;
    }
  }

  return {
    ok: true,
    soHangDoiMoi,
    soDaHuyCu,
    soDaGui,
    soThatBai,
    soChoCauHinh,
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
<p>Trân trọng,<br/>Fastfield</p>`,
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
<p>Vui lòng kiểm tra chi tiết trong mục Lịch sử đặt sân hoặc liên hệ quầy lễ tân để được hỗ trợ.</p>
<p>Trân trọng,<br/>Fastfield</p>`,
    luotDatId: input.luotDatId,
    suCoId: input.suCoId,
  });
}
