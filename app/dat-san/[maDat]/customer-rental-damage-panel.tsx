"use client";

import { useState, useTransition } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Textarea } from "@/components/ui/field";
import { ImageAttachmentPicker } from "@/components/ui/image-attachment-picker";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhanTrangThaiPhieuThue } from "@/lib/ui/status-labels";
import { khachBaoHuHongDungCuAction } from "@/lib/vat-tu/actions";

export interface PhieuThueKhachItem {
  readonly id: string;
  readonly ma_phieu_thue: string;
  readonly ten_hang: string;
  readonly so_luong: number;
  readonly tien_coc_dung_cu: number;
  readonly trang_thai: "dang_thue" | "da_tra" | "hu_hong" | "mat";
}

export function CustomerRentalDamagePanel({
  maDat,
  phieuThue,
}: {
  readonly maDat: string;
  readonly phieuThue: readonly PhieuThueKhachItem[];
}) {
  const [phieuDangBao, setPhieuDangBao] = useState<string | null>(null);
  const [moTa, setMoTa] = useState("");
  const [anhDinhKem, setAnhDinhKem] = useState<readonly string[]>([]);
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  if (phieuThue.length === 0) return null;

  function handleGuiBaoHong(phieuThueId: string) {
    setThongBao(null);
    startTransition(async () => {
      const res = await khachBaoHuHongDungCuAction({
        phieuThueId,
        maDat,
        moTa,
        anhDinhKem,
      });
      setThongBao({ ok: res.ok, msg: res.thongBao });
      if (res.ok) {
        setPhieuDangBao(null);
        setMoTa("");
        setAnhDinhKem([]);
      }
    });
  }

  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title={`Dụng cụ thuê kèm lượt đặt (${phieuThue.length})`}
        description="Nếu dụng cụ gặp hư hỏng hoặc thất lạc trong lúc chơi, bạn có thể báo trực tiếp tại đây hoặc báo lễ tân tại quầy."
      />
      <div className="space-y-4 p-5">
        {thongBao ? (
          <div
            role={thongBao.ok ? "status" : "alert"}
            className={`rounded-[var(--radius-control)] border px-4 py-3 text-sm ${
              thongBao.ok
                ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
            }`}
          >
            {thongBao.msg}
          </div>
        ) : null}

        <ul className="divide-y divide-[var(--border-hairline)]">
          {phieuThue.map((pt) => {
            const tt = nhanTrangThaiPhieuThue(pt.trang_thai);
            const dangMo = phieuDangBao === pt.id;
            return (
              <li key={pt.id} className="space-y-3 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold text-[var(--ink-primary)]">
                      {pt.ten_hang} × <span className="font-ledger">{pt.so_luong}</span>
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Mã phiếu: <span className="font-ledger">{pt.ma_phieu_thue}</span> · Cọc dụng
                      cụ:{" "}
                      <span className="font-ledger font-medium">
                        {dinhDangTienVnd(pt.tien_coc_dung_cu)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={tt.tone} dot>
                      {tt.label}
                    </StatusBadge>
                    {pt.trang_thai === "dang_thue" && !dangMo ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPhieuDangBao(pt.id);
                          setMoTa("");
                          setAnhDinhKem([]);
                          setThongBao(null);
                        }}
                        className={buttonClasses({
                          variant: "secondary",
                          size: "sm",
                          className:
                            "border-[var(--status-crimson-line)] text-[var(--status-crimson)] hover:bg-[var(--status-crimson-tint)]",
                        })}
                      >
                        Báo hư hỏng / mất
                      </button>
                    ) : null}
                  </div>
                </div>

                {dangMo ? (
                  <div className="space-y-3 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)]/40 p-4">
                    <div>
                      <FieldLabel htmlFor={`mo-ta-hong-${pt.id}`} className="sm:text-xs">
                        Mô tả tình trạng hư hỏng / mất
                      </FieldLabel>
                      <Textarea
                        id={`mo-ta-hong-${pt.id}`}
                        rows={2}
                        required
                        value={moTa}
                        onChange={(e) => setMoTa(e.target.value)}
                        placeholder="Ví dụ: Đứt dây cước / nứt khung vợt trong lúc đánh…"
                        className="mt-1 bg-[var(--bg-surface)]"
                      />
                    </div>

                    <ImageAttachmentPicker
                      folder="bao-hong"
                      value={anhDinhKem}
                      onChange={setAnhDinhKem}
                      disabled={isPending}
                      label="Ảnh hiện trạng dụng cụ (tùy chọn)"
                    />

                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setPhieuDangBao(null)}
                        className={buttonClasses({ variant: "secondary", size: "sm" })}
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        disabled={isPending || !moTa.trim()}
                        onClick={() => handleGuiBaoHong(pt.id)}
                        className={buttonClasses({ variant: "danger", size: "sm" })}
                      >
                        {isPending ? "Đang gửi…" : "Gửi báo cáo cho quầy"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </Panel>
  );
}
