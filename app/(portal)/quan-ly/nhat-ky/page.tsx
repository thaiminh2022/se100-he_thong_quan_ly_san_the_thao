import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { NHAN_VAI_TRO, laVaiTroNhanVien, yeuCauVaiTro } from "@/lib/auth/session";
import {
  NHAN_BANG_NHAT_KY,
  NHAN_HANH_DONG_NHAT_KY,
  chuyenNgayVNThanhKhoangUtc,
  laUuidHopLe,
  nhanBangNhatKy,
  tinhKhacBietJson,
} from "@/lib/quan-ly/audit-helpers";
import { chuanHoaLoiCSDL } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Nhật ký thao tác | Quản lý Sân Thể thao",
};

const KICH_THUOC_TRANG = 40;

const FORMATTER_VN = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

interface NhatKySearchParams {
  bang?: string;
  hanhDong?: string;
  banGhiId?: string;
  tuNgay?: string;
  denNgay?: string;
  trang?: string;
}

function nhanVaiTroHienThi(vaiTro: string | null): string {
  if (!vaiTro) return "Không xác định";
  if (laVaiTroNhanVien(vaiTro)) return NHAN_VAI_TRO[vaiTro];
  if (vaiTro === "khach_hang") return "Khách hàng";
  if (vaiTro === "system") return "Hệ thống tự động";
  return vaiTro;
}

function taoUrlPhanTrang(params: NhatKySearchParams, trangMoi: number): string {
  const qs = new URLSearchParams();
  if (params.bang) qs.set("bang", params.bang);
  if (params.hanhDong) qs.set("hanhDong", params.hanhDong);
  if (params.banGhiId) qs.set("banGhiId", params.banGhiId);
  if (params.tuNgay) qs.set("tuNgay", params.tuNgay);
  if (params.denNgay) qs.set("denNgay", params.denNgay);
  if (trangMoi > 1) qs.set("trang", String(trangMoi));
  const chuoi = qs.toString();
  return chuoi ? `/quan-ly/nhat-ky?${chuoi}` : "/quan-ly/nhat-ky";
}

async function NhatKyNoiDung({
  searchParamsPromise,
}: {
  readonly searchParamsPromise: Promise<NhatKySearchParams>;
}) {
  await yeuCauVaiTro(["chu_trung_tam", "ke_toan"]);
  const sp = await searchParamsPromise;

  const bang = sp.bang?.trim() ?? "";
  const hanhDong = sp.hanhDong?.trim() ?? "";
  const banGhiId = sp.banGhiId?.trim() ?? "";
  const tuNgay = sp.tuNgay?.trim() ?? "";
  const denNgay = sp.denNgay?.trim() ?? "";
  const trangSo = Number.parseInt(sp.trang ?? "1", 10);
  const trangHienTai = Number.isFinite(trangSo) && trangSo > 0 ? trangSo : 1;

  const loiBanGhiId =
    banGhiId.length > 0 && !laUuidHopLe(banGhiId)
      ? "Mã bản ghi cần đúng định dạng UUID (có thể mở nhanh từ trang chi tiết lượt đặt)."
      : null;

  const { tuIso, denIso } = chuyenNgayVNThanhKhoangUtc(tuNgay, denNgay);
  const tu = (trangHienTai - 1) * KICH_THUOC_TRANG;
  const den = tu + KICH_THUOC_TRANG - 1;

  const supabase = await createClient();
  let query = supabase
    .from("nhat_ky_thao_tac")
    .select(
      "id, bang, ban_ghi_id, hanh_dong, nguoi_thuc_hien_ten, vai_tro, du_lieu_truoc, du_lieu_sau, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false });

  if (bang && bang in NHAN_BANG_NHAT_KY) {
    query = query.eq("bang", bang);
  }
  if (hanhDong === "INSERT" || hanhDong === "UPDATE" || hanhDong === "DELETE") {
    query = query.eq("hanh_dong", hanhDong);
  }
  if (banGhiId && !loiBanGhiId) {
    query = query.eq("ban_ghi_id", banGhiId);
  }
  if (tuIso) {
    query = query.gte("created_at", tuIso);
  }
  if (denIso) {
    query = query.lte("created_at", denIso);
  }

  const { data, error, count } = loiBanGhiId
    ? { data: [], error: null, count: 0 }
    : await query.range(tu, den);

  const tongBanGhi = count ?? 0;
  const tongTrang = Math.max(1, Math.ceil(tongBanGhi / KICH_THUOC_TRANG));

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <PanelHeader
          title="Bộ lọc tra cứu"
          description="Lọc theo phân hệ dữ liệu, loại thao tác, mã bản ghi (UUID) hoặc khoảng ngày giờ Việt Nam."
        />
        <form
          method="get"
          action="/quan-ly/nhat-ky"
          className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-6"
        >
          <div className="space-y-1">
            <FieldLabel htmlFor="nk-bang">Phân hệ / Bảng</FieldLabel>
            <Select id="nk-bang" name="bang" controlSize="sm" defaultValue={bang}>
              <option value="">Tất cả bảng</option>
              {Object.entries(NHAN_BANG_NHAT_KY).map(([khoa, nhan]) => (
                <option key={khoa} value={khoa}>
                  {nhan}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <FieldLabel htmlFor="nk-hanh-dong">Thao tác</FieldLabel>
            <Select id="nk-hanh-dong" name="hanhDong" controlSize="sm" defaultValue={hanhDong}>
              <option value="">Tất cả</option>
              <option value="INSERT">Thêm mới</option>
              <option value="UPDATE">Cập nhật</option>
              <option value="DELETE">Xóa</option>
            </Select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <FieldLabel htmlFor="nk-ban-ghi">Mã bản ghi (UUID)</FieldLabel>
            <Input
              id="nk-ban-ghi"
              name="banGhiId"
              type="text"
              controlSize="sm"
              mono
              invalid={Boolean(loiBanGhiId)}
              placeholder="Ví dụ: 550e8400-e29b-41d4-a716-446655440000"
              defaultValue={banGhiId}
            />
          </div>

          <div className="space-y-1">
            <FieldLabel htmlFor="nk-tu-ngay">Từ ngày</FieldLabel>
            <Input
              id="nk-tu-ngay"
              name="tuNgay"
              type="date"
              controlSize="sm"
              mono
              defaultValue={tuNgay}
            />
          </div>

          <div className="space-y-1">
            <FieldLabel htmlFor="nk-den-ngay">Đến ngày</FieldLabel>
            <Input
              id="nk-den-ngay"
              name="denNgay"
              type="date"
              controlSize="sm"
              mono
              defaultValue={denNgay}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-6">
            <button type="submit" className={buttonClasses({ variant: "forest", size: "sm" })}>
              Áp dụng bộ lọc
            </button>
            <Link
              href="/quan-ly/nhat-ky"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Xóa bộ lọc
            </Link>
            {loiBanGhiId ? (
              <p role="alert" className="text-xs font-medium text-[var(--status-crimson)]">
                {loiBanGhiId}
              </p>
            ) : null}
          </div>
        </form>
      </Panel>

      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] p-6 text-sm text-[var(--status-crimson)]"
        >
          {chuanHoaLoiCSDL(error, "Không thể tải nhật ký thao tác.")}
        </div>
      ) : (
        <Panel className="overflow-hidden">
          <PanelHeader
            title={`Kết quả tra cứu (${tongBanGhi.toLocaleString("vi-VN")} bản ghi)`}
            description={`Trang ${trangHienTai}/${tongTrang} · Hiển thị mới nhất trước (chỉ đọc, không thể sửa/xóa).`}
          />

          {(data ?? []).length === 0 ? (
            <div className="p-6 text-sm text-[var(--ink-muted)]">
              Không có bản ghi nhật ký nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]">
                    <th className="px-4 py-3 font-semibold uppercase tracking-wider">Thời gian</th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-wider">Phân hệ</th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-wider">Thao tác</th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-wider">
                      Người thực hiện
                    </th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-wider">
                      Thay đổi trước / sau
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {(data ?? []).map((row) => {
                    const hd = NHAN_HANH_DONG_NHAT_KY[row.hanh_dong] ?? {
                      label: row.hanh_dong,
                      tone: "amber" as const,
                    };
                    const khacBiet = tinhKhacBietJson(row.du_lieu_truoc, row.du_lieu_sau);
                    return (
                      <tr key={row.id} className="align-top hover:bg-[var(--bg-canvas)]/70">
                        <td className="whitespace-nowrap px-4 py-3 font-ledger text-[var(--ink-secondary)]">
                          {FORMATTER_VN.format(new Date(row.created_at))}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[var(--ink-primary)]">
                            {nhanBangNhatKy(row.bang)}
                          </p>
                          {row.ban_ghi_id ? (
                            <Link
                              href={taoUrlPhanTrang(
                                { bang: row.bang, banGhiId: row.ban_ghi_id },
                                1,
                              )}
                              className="mt-0.5 block font-ledger text-[11px] text-[var(--ink-muted)] hover:text-[var(--emerald-ink)] hover:underline"
                            >
                              {row.ban_ghi_id.slice(0, 8)}…
                            </Link>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge tone={hd.tone}>{hd.label}</StatusBadge>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[var(--ink-primary)]">
                            {row.nguoi_thuc_hien_ten ?? "Hệ thống"}
                          </p>
                          <p className="text-[11px] text-[var(--ink-muted)]">
                            {nhanVaiTroHienThi(row.vai_tro)}
                          </p>
                        </td>
                        <td className="min-w-[260px] px-4 py-3">
                          {khacBiet.length === 0 ? (
                            <span className="text-[var(--ink-muted)]">
                              Không có trường thay đổi đáng chú ý
                            </span>
                          ) : (
                            <details className="group">
                              <summary className="cursor-pointer font-medium text-[var(--emerald-ink)] hover:underline">
                                Xem {khacBiet.length} trường thay đổi
                              </summary>
                              <ul className="mt-2 space-y-1 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 font-ledger text-[11px]">
                                {khacBiet.map((d) => (
                                  <li key={d.truong} className="break-words">
                                    <span className="font-semibold text-[var(--ink-primary)]">
                                      {d.truong}:
                                    </span>{" "}
                                    <span className="text-[var(--status-crimson)]">{d.truoc}</span>{" "}
                                    <span className="text-[var(--ink-muted)]">→</span>{" "}
                                    <span className="text-[var(--emerald-ink)]">{d.sau}</span>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tongTrang > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-5 py-3 text-xs">
              <span className="text-[var(--ink-muted)]">
                Hiển thị {tu + 1}–{Math.min(den + 1, tongBanGhi)} / {tongBanGhi}
              </span>
              <div className="flex items-center gap-2">
                {trangHienTai > 1 ? (
                  <Link
                    href={taoUrlPhanTrang(sp, trangHienTai - 1)}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    ← Trang trước
                  </Link>
                ) : null}
                {trangHienTai < tongTrang ? (
                  <Link
                    href={taoUrlPhanTrang(sp, trangHienTai + 1)}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    Trang sau →
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}
        </Panel>
      )}
    </div>
  );
}

export default function QuanLyNhatKyPage({
  searchParams,
}: {
  readonly searchParams: Promise<NhatKySearchParams>;
}) {
  return (
    <div className="space-y-6">
      <Panel className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--emerald-ink)]">
              Kiểm toán & Bảo mật · Chủ trung tâm & Kế toán
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              Nhật ký thao tác bất biến
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Tra cứu lịch sử thay đổi tiền, lịch đặt, phân quyền và cấu hình (ai, lúc nào, giá trị
              trước/sau). Bản ghi chỉ được ghi thêm tự động từ CSDL, không ai có quyền sửa hay xóa.
            </p>
          </div>
          <StatusBadge tone="emerald">Chỉ đọc · Bất biến</StatusBadge>
        </div>
      </Panel>

      <Suspense
        fallback={
          <Panel className="p-6 text-sm text-[var(--ink-muted)]">Đang tải nhật ký thao tác…</Panel>
        }
      >
        <NhatKyNoiDung searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
