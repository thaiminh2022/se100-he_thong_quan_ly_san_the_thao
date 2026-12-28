"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { NHAN_MON, dinhDangNgayVN, dinhDangTienVnd, type LoaiMon } from "@/lib/dat-san/types";
import { dangKyGiaiDauAction, thuLePhiGiaiDauGiaLapAction } from "@/lib/giai-dau/actions";

export interface GiaiDauPublicItem {
  readonly id: string;
  readonly ma_giai: string;
  readonly ten_giai: string;
  readonly loai_mon: LoaiMon;
  readonly ngay_bat_dau: string;
  readonly ngay_ket_thuc: string;
  readonly le_phi: number;
  readonly so_luong_toi_da: number;
  readonly trang_thai: string;
  readonly mo_ta: string | null;
}

export interface DangKyCuaToiItem {
  readonly id: string;
  readonly giai_dau_id: string;
  readonly ten_doi_hoac_vdv: string;
  readonly trang_thai_thanh_toan: string;
  readonly so_tien_da_thu: number;
}

function lamSachMoTaGiai(moTa: string | null): string {
  if (!moTa) return "";
  return moTa
    .replace(/,?\s*dữ liệu mẫu\.?/gi, "")
    .trim()
    .replace(/,\s*$/, "");
}

export function GiaiDauPublicPanel({
  danhSachGiai,
  dangKyCuaToi,
  laKhachHang,
  daDangNhap,
  hoTenMacDinh,
  soDienThoaiMacDinh,
}: {
  readonly danhSachGiai: readonly GiaiDauPublicItem[];
  readonly dangKyCuaToi: readonly DangKyCuaToiItem[];
  readonly laKhachHang: boolean;
  readonly daDangNhap: boolean;
  readonly hoTenMacDinh: string;
  readonly soDienThoaiMacDinh: string;
}) {
  const router = useRouter();
  const [loaiDangKyMap, setLoaiDangKyMap] = useState<Record<string, "ca_nhan" | "doi">>({});
  const [tenDoiMap, setTenDoiMap] = useState<Record<string, string>>({});
  const [sdtMap, setSdtMap] = useState<Record<string, string>>({});
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const dkTheoGiai = new Map(dangKyCuaToi.map((d) => [d.giai_dau_id, d]));

  return (
    <div className="space-y-6">
      {!daDangNhap ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-panel)] border border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] px-4 py-3 text-sm text-[var(--status-amber)]">
          <p>
            Cần đăng nhập tài khoản khách hàng để đăng ký tham gia giải đấu và theo dõi trạng thái
            lệ phí.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/dang-nhap?redirectTo=%2Fgiai-dau"
              className={buttonClasses({ variant: "forest", size: "sm" })}
            >
              Đăng nhập
            </Link>
            <Link
              href="/dang-ky?redirectTo=%2Fgiai-dau"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Đăng ký
            </Link>
          </div>
        </div>
      ) : null}

      {thongBao ? (
        <div
          role={thongBao.ok ? "status" : "alert"}
          className={`rounded-[var(--radius-panel)] border px-4 py-3 text-sm ${
            thongBao.ok
              ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
              : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
          }`}
        >
          {thongBao.msg}
        </div>
      ) : null}

      {danhSachGiai.length === 0 ? (
        <div className="rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
          Hiện chưa có giải đấu nào đang mở.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {danhSachGiai.map((g) => {
            const dk = dkTheoGiai.get(g.id);
            const moTaSach = lamSachMoTaGiai(g.mo_ta);
            const loaiDangKy = loaiDangKyMap[g.id] ?? "ca_nhan";
            const tenDangKy =
              loaiDangKy === "ca_nhan" ? hoTenMacDinh : (tenDoiMap[g.id] ?? "").trim();
            const sdtHienTai = sdtMap[g.id] ?? soDienThoaiMacDinh;

            return (
              <article
                key={g.id}
                className="space-y-4 rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-lg font-bold text-[var(--ink-primary)]">{g.ten_giai}</h2>
                  <StatusBadge tone="emerald">{NHAN_MON[g.loai_mon] ?? g.loai_mon}</StatusBadge>
                </div>
                <div className="space-y-1 text-xs text-[var(--ink-secondary)]">
                  <p>
                    Thời gian:{" "}
                    <span className="font-ledger">
                      {dinhDangNgayVN(g.ngay_bat_dau)} – {dinhDangNgayVN(g.ngay_ket_thuc)}
                    </span>
                  </p>
                  <p>
                    Lệ phí: <strong className="font-ledger">{dinhDangTienVnd(g.le_phi)}</strong> ·
                    Giới hạn: <strong className="font-ledger">{g.so_luong_toi_da}</strong> suất đăng
                    ký
                  </p>
                  {moTaSach ? <p className="text-[var(--ink-muted)]">{moTaSach}</p> : null}
                </div>

                {dk ? (
                  <div className="space-y-2 rounded-[var(--radius-control)] border border-[var(--emerald-line)] bg-[var(--emerald-tint)] p-3 text-xs">
                    <p className="font-semibold text-[var(--emerald-ink)]">
                      Đã đăng ký: {dk.ten_doi_hoac_vdv} · Thanh toán:{" "}
                      {dk.trang_thai_thanh_toan === "da_thu_du" ? "Đã thu đủ" : "Chưa thu"}
                    </p>
                    {dk.trang_thai_thanh_toan !== "da_thu_du" ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await thuLePhiGiaiDauGiaLapAction({ dangKyId: dk.id });
                            setThongBao({ ok: res.ok, msg: res.thongBao });
                            router.refresh();
                          });
                        }}
                        className={buttonClasses({ variant: "accent" })}
                      >
                        Thanh toán lệ phí (Thanh toán thử nghiệm)
                      </button>
                    ) : null}
                  </div>
                ) : laKhachHang && g.trang_thai === "mo_dang_ky" ? (
                  <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-3">
                    <Select
                      aria-label="Hình thức đăng ký giải đấu"
                      value={loaiDangKy}
                      onChange={(e) =>
                        setLoaiDangKyMap((prev) => ({
                          ...prev,
                          [g.id]: e.target.value as "ca_nhan" | "doi",
                        }))
                      }
                      className="text-xs"
                    >
                      <option value="ca_nhan">
                        Đăng ký cá nhân ({hoTenMacDinh || "Tên tài khoản"})
                      </option>
                      <option value="doi">Đăng ký theo đội (nhập tên đội)</option>
                    </Select>

                    {loaiDangKy === "doi" ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={tenDoiMap[g.id] ?? ""}
                          onChange={(e) =>
                            setTenDoiMap((prev) => ({ ...prev, [g.id]: e.target.value }))
                          }
                          placeholder="Nhập tên đội"
                          className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)]"
                        />
                        <input
                          type="text"
                          value={sdtHienTai}
                          onChange={(e) =>
                            setSdtMap((prev) => ({ ...prev, [g.id]: e.target.value }))
                          }
                          placeholder="Số điện thoại liên hệ"
                          className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)]"
                        />
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--ink-muted)]">
                        Vận động viên:{" "}
                        <strong className="text-[var(--ink-primary)]">{hoTenMacDinh}</strong>
                        {sdtHienTai ? (
                          <>
                            {" "}
                            · SĐT: <span className="font-ledger">{sdtHienTai}</span>
                          </>
                        ) : null}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={isPending || !tenDangKy}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await dangKyGiaiDauAction({
                            giaiDauId: g.id,
                            tenDoiHoacVdv: tenDangKy,
                            soDienThoai: sdtHienTai || undefined,
                          });
                          setThongBao({ ok: res.ok, msg: res.thongBao });
                          router.refresh();
                        });
                      }}
                      className={buttonClasses({ variant: "forest" })}
                    >
                      Đăng ký tham gia
                    </button>
                  </div>
                ) : !daDangNhap && g.trang_thai === "mo_dang_ky" ? (
                  <div className="border-t border-[var(--border-hairline)] pt-3">
                    <Link
                      href="/dang-nhap?redirectTo=%2Fgiai-dau"
                      className={buttonClasses({ variant: "secondary", size: "sm" })}
                    >
                      Đăng nhập để đăng ký tham gia →
                    </Link>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
