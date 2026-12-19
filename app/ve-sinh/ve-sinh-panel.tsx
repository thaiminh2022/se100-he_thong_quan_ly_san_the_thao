"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { StatusBadge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { capNhatNhiemVuVeSinhAction, taoNhiemVuVeSinhAction } from "@/lib/ve-sinh/actions";

export interface SanVeSinhOption {
  readonly id: string;
  readonly ma_san: string;
  readonly ten_san: string;
}

export interface NhiemVuVeSinhItem {
  readonly id: string;
  readonly san_id: string;
  readonly khung_gio_du_kien: string;
  readonly chi_thi: string;
  readonly trang_thai: string;
  readonly ghi_chu_hoan_thanh: string | null;
  readonly created_at: string;
}

const NHAN_TRANG_THAI: Record<string, { readonly label: string; readonly tone: BadgeTone }> = {
  moi: { label: "Mới giao", tone: "amber" },
  dang_lam: { label: "Đang thực hiện", tone: "cobalt" },
  hoan_thanh: { label: "Hoàn thành", tone: "emerald" },
};

export function VeSinhPanel({
  cacSan,
  danhSachNhiemVu,
  coQuyenGiaoViec,
}: {
  readonly cacSan: readonly SanVeSinhOption[];
  readonly danhSachNhiemVu: readonly NhiemVuVeSinhItem[];
  readonly coQuyenGiaoViec: boolean;
}) {
  const router = useRouter();
  const [sanId, setSanId] = useState(cacSan[0]?.id ?? "");
  const [khungGio, setKhungGio] = useState("Sau lượt 18:00");
  const [chiThi, setChiThi] = useState("");
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const sanMap = new Map(cacSan.map((s) => [s.id, s]));

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Chỉ thị & Nhiệm vụ vệ sinh sân (G5)"
        action={
          <span className="font-ledger text-xs text-[var(--ink-muted)]">
            {danhSachNhiemVu.length} nhiệm vụ
          </span>
        }
      />
      <div className="space-y-4 p-5">
        {thongBao ? (
          <div
            role={thongBao.ok ? "status" : "alert"}
            className={`rounded-[var(--radius-control)] border px-3.5 py-2.5 text-sm ${
              thongBao.ok
                ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
            }`}
          >
            {thongBao.msg}
          </div>
        ) : null}

        {coQuyenGiaoViec ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const res = await taoNhiemVuVeSinhAction({
                  sanId,
                  khungGioDuKien: khungGio,
                  chiThi,
                });
                setThongBao({ ok: res.ok, msg: res.thongBao });
                if (res.ok) {
                  setChiThi("");
                  router.refresh();
                }
              });
            }}
            className="grid gap-3 rounded-[var(--radius-control)] border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:grid-cols-4"
          >
            <select
              value={sanId}
              onChange={(e) => setSanId(e.target.value)}
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)]"
            >
              {cacSan.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ma_san} - {s.ten_san}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={khungGio}
              onChange={(e) => setKhungGio(e.target.value)}
              placeholder="Khung giờ dự kiến"
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
            <input
              type="text"
              required
              value={chiThi}
              onChange={(e) => setChiThi(e.target.value)}
              placeholder="Nội dung chỉ thị vệ sinh..."
              className="rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
            <button
              type="submit"
              disabled={isPending}
              className={buttonClasses({ variant: "forest", size: "md" })}
            >
              Giao chỉ thị
            </button>
          </form>
        ) : null}

        {danhSachNhiemVu.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">Chưa có nhiệm vụ vệ sinh nào.</p>
        ) : (
          <div className="space-y-2">
            {danhSachNhiemVu.map((nv) => {
              const san = sanMap.get(nv.san_id);
              const tt = NHAN_TRANG_THAI[nv.trang_thai] ?? {
                label: nv.trang_thai,
                tone: "neutral" as BadgeTone,
              };
              return (
                <div
                  key={nv.id}
                  data-testid="nhiem-vu-ve-sinh-item"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border-hairline)] p-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[var(--ink-primary)]">
                      {san ? `${san.ma_san} - ${san.ten_san}` : nv.san_id} ·{" "}
                      <span className="text-[var(--status-teal)]">{nv.khung_gio_du_kien}</span>
                    </p>
                    <p className="mt-0.5 text-[var(--ink-secondary)]">{nv.chi_thi}</p>
                    <p className="mt-0.5 font-ledger text-xs text-[var(--ink-muted)]">
                      Giao lúc: {dinhDangNgayGioVN(nv.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone={tt.tone} dot>
                      {tt.label}
                    </StatusBadge>
                    {nv.trang_thai === "moi" ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await capNhatNhiemVuVeSinhAction({
                              nhiemVuId: nv.id,
                              trangThai: "dang_lam",
                            });
                            setThongBao({ ok: res.ok, msg: res.thongBao });
                            router.refresh();
                          });
                        }}
                        className={buttonClasses({ variant: "secondary", size: "sm" })}
                      >
                        Bắt đầu làm
                      </button>
                    ) : null}
                    {nv.trang_thai !== "hoan_thanh" ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await capNhatNhiemVuVeSinhAction({
                              nhiemVuId: nv.id,
                              trangThai: "hoan_thanh",
                              ghiChu: "Đã vệ sinh sạch sẽ",
                            });
                            setThongBao({ ok: res.ok, msg: res.thongBao });
                            router.refresh();
                          });
                        }}
                        className={buttonClasses({ variant: "accent", size: "sm" })}
                      >
                        Hoàn thành
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Panel>
  );
}
