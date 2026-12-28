"use client";

import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ImageAttachmentGallery } from "@/components/ui/image-attachment-picker";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { phanHoiDanhGiaAction, xuLyYeuCauDuLieuAction } from "@/lib/tai-khoan/actions";

const NHAN_TRANG_THAI_YEU_CAU: Record<string, string> = {
  cho_xu_ly: "Chờ xử lý",
  dang_xu_ly: "Đang xử lý",
  da_hoan_thanh: "Đã hoàn thành",
  tu_choi: "Từ chối",
};

export interface DanhGiaQuanLyItem {
  readonly id: string;
  readonly so_sao: number;
  readonly noi_dung: string;
  readonly trang_thai: string;
  readonly phan_hoi_quan_ly: string | null;
  readonly anh_dinh_kem?: readonly string[];
  readonly created_at: string;
  readonly luot_dat_ma: string;
  readonly khach_hang_ten: string;
  readonly san_ten: string;
}

export interface YeuCauDuLieuItem {
  readonly id: string;
  readonly loai_yeu_cau: string;
  readonly ly_do: string | null;
  readonly trang_thai: string;
  readonly ghi_chu_xu_ly: string | null;
  readonly created_at: string;
  readonly khach_hang_ten: string;
  readonly khach_hang_ma: string;
}

export function DanhGiaPanel({
  danhSachDanhGia,
  danhSachYeuCau,
  laChuTrungTam,
}: {
  readonly danhSachDanhGia: readonly DanhGiaQuanLyItem[];
  readonly danhSachYeuCau: readonly YeuCauDuLieuItem[];
  readonly laChuTrungTam: boolean;
}) {
  const [phanHoiMap, setPhanHoiMap] = useState<Record<string, string>>({});
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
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

      <Panel className="overflow-hidden">
        <PanelHeader title={`Phản hồi & Đánh giá từ khách hàng (${danhSachDanhGia.length})`} />
        <div className="p-5">
          {danhSachDanhGia.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">Chưa có đánh giá nào.</p>
          ) : (
            <div className="space-y-3">
              {danhSachDanhGia.map((dg) => (
                <div
                  key={dg.id}
                  className="border-b border-[var(--border-hairline)] py-4 last:border-0 space-y-2 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {dg.khach_hang_ten}
                      </span>{" "}
                      ·{" "}
                      <span className="font-ledger text-xs text-[var(--ink-secondary)]">
                        {dg.luot_dat_ma}
                      </span>{" "}
                      · <span className="text-xs text-[var(--ink-secondary)]">{dg.san_ten}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-ledger font-semibold text-[var(--status-amber)]">
                        {"★".repeat(dg.so_sao)} ({dg.so_sao}/5)
                      </span>
                      <StatusBadge tone={dg.trang_thai === "da_phan_hoi" ? "emerald" : "amber"} dot>
                        {dg.trang_thai === "da_phan_hoi" ? "Đã phản hồi" : "Chờ xử lý"}
                      </StatusBadge>
                    </div>
                  </div>
                  <p className="text-[var(--ink-primary)]">{dg.noi_dung}</p>
                  <ImageAttachmentGallery urls={dg.anh_dinh_kem} size="md" />
                  {dg.phan_hoi_quan_ly ? (
                    <p className="border-l-2 border-[var(--emerald-line)] bg-[var(--emerald-tint)] p-2.5 text-xs text-[var(--emerald-ink)]">
                      <strong>Phản hồi của trung tâm:</strong> {dg.phan_hoi_quan_ly}
                    </p>
                  ) : (
                    <div className="flex gap-2 pt-1">
                      <Input
                        type="text"
                        controlSize="sm"
                        aria-label={`Phản hồi cho đánh giá của ${dg.khach_hang_ten}`}
                        value={phanHoiMap[dg.id] ?? ""}
                        onChange={(e) =>
                          setPhanHoiMap((prev) => ({ ...prev, [dg.id]: e.target.value }))
                        }
                        placeholder="Nhập phản hồi của quản lý…"
                        className="flex-1"
                      />
                      <button
                        type="button"
                        disabled={isPending || !(phanHoiMap[dg.id] ?? "").trim()}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await phanHoiDanhGiaAction({
                              danhGiaId: dg.id,
                              phanHoi: phanHoiMap[dg.id] ?? "",
                            });
                            setThongBao({ ok: res.ok, msg: res.thongBao });
                          });
                        }}
                        className={buttonClasses({ variant: "forest", size: "sm" })}
                      >
                        Gửi phản hồi
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </Panel>

      {laChuTrungTam ? (
        <Panel className="overflow-hidden">
          <PanelHeader title={`Yêu cầu dữ liệu cá nhân / xóa dữ liệu (${danhSachYeuCau.length})`} />
          <div className="p-5">
            {danhSachYeuCau.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">Chưa có yêu cầu nào.</p>
            ) : (
              <div className="space-y-2">
                {danhSachYeuCau.map((yc) => (
                  <div
                    key={yc.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] py-3 last:border-0 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[var(--ink-primary)]">
                        {yc.khach_hang_ten}{" "}
                        <span className="font-ledger">({yc.khach_hang_ma})</span> —{" "}
                        {yc.loai_yeu_cau === "xoa_du_lieu" ? "Xóa dữ liệu" : "Xuất dữ liệu"}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {yc.ly_do || "Không nêu lý do"} ·{" "}
                        <span className="font-ledger">{dinhDangNgayGioVN(yc.created_at)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge tone="neutral" shape="tag">
                        {NHAN_TRANG_THAI_YEU_CAU[yc.trang_thai] ?? yc.trang_thai}
                      </StatusBadge>
                      {yc.trang_thai === "cho_xu_ly" || yc.trang_thai === "dang_xu_ly" ? (
                        <>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              startTransition(async () => {
                                const res = await xuLyYeuCauDuLieuAction({
                                  yeuCauId: yc.id,
                                  trangThai: "da_hoan_thanh",
                                  ghiChu: "Đã ẩn danh dữ liệu định danh theo quy định",
                                });
                                setThongBao({ ok: res.ok, msg: res.thongBao });
                              });
                            }}
                            className={buttonClasses({ variant: "accent", size: "sm" })}
                          >
                            Hoàn tất
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              startTransition(async () => {
                                const res = await xuLyYeuCauDuLieuAction({
                                  yeuCauId: yc.id,
                                  trangThai: "tu_choi",
                                  ghiChu: "Chưa đủ điều kiện xử lý",
                                });
                                setThongBao({ ok: res.ok, msg: res.thongBao });
                              });
                            }}
                            className={buttonClasses({
                              variant: "secondary",
                              size: "sm",
                              className:
                                "border-[var(--status-crimson-line)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]",
                            })}
                          >
                            Từ chối
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
