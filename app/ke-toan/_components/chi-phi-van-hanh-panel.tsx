"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/field";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { dinhDangTienVnd } from "@/lib/dat-san/types";
import { nhapChiPhiVanHanhAction } from "@/lib/ke-toan/actions";
import type { BaoCaoNangCaoData } from "./types";

export function ChiPhiVanHanhPanel({
  chiPhi,
  ngayMacDinh,
}: {
  readonly chiPhi: BaoCaoNangCaoData["i6_chi_phi_loi_nhuan"];
  readonly ngayMacDinh: string;
}) {
  const router = useRouter();
  const [ngayChi, setNgayChi] = useState(ngayMacDinh);
  const [loaiChiPhi, setLoaiChiPhi] = useState<"bao_tri" | "dien_nuoc" | "khac">("dien_nuoc");
  const [soTien, setSoTien] = useState(500000);
  const [moTa, setMoTa] = useState("");
  const [thongBao, setThongBao] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Doanh thu vs Chi phí bảo trì, điện nước" />
      <div className="space-y-4 p-5">
        <dl className="divide-y divide-[var(--border-hairline)] text-sm">
          <div className="flex items-center justify-between py-2">
            <dt className="text-[var(--ink-secondary)]">Tổng doanh thu kỳ</dt>
            <dd className="font-ledger font-semibold text-[var(--ink-primary)]">
              {dinhDangTienVnd(chiPhi.tong_doanh_thu)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-[var(--ink-secondary)]">Chi phí bảo trì</dt>
            <dd className="font-ledger text-[var(--ink-secondary)]">
              {dinhDangTienVnd(chiPhi.chi_phi_bao_tri)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-[var(--ink-secondary)]">Chi phí điện nước</dt>
            <dd className="font-ledger text-[var(--ink-secondary)]">
              {dinhDangTienVnd(chiPhi.chi_phi_dien_nuoc)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-[var(--ink-secondary)]">Chi phí khác</dt>
            <dd className="font-ledger text-[var(--ink-secondary)]">
              {dinhDangTienVnd(chiPhi.chi_phi_khac)}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <dt className="font-semibold text-[var(--ink-primary)]">Tổng chi phí</dt>
            <dd className="font-ledger font-bold text-[var(--status-crimson)]">
              {dinhDangTienVnd(chiPhi.tong_chi_phi)}
            </dd>
          </div>
        </dl>

        {thongBao ? (
          <p
            role={thongBao.ok ? "status" : "alert"}
            className={`rounded-[var(--radius-control)] border px-3 py-2 text-xs font-medium ${
              thongBao.ok
                ? "border-[var(--emerald-line)] bg-[var(--emerald-tint)] text-[var(--emerald-ink)]"
                : "border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] text-[var(--status-crimson)]"
            }`}
          >
            {thongBao.msg}
          </p>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await nhapChiPhiVanHanhAction({
                ngayChi,
                loaiChiPhi,
                soTien,
                moTa,
              });
              setThongBao({ ok: res.ok, msg: res.thongBao });
              if (res.ok) {
                setMoTa("");
                router.refresh();
              }
            });
          }}
          className="grid gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2"
        >
          <div>
            <FieldLabel htmlFor="chi-phi-ngay" className="sm:text-xs">
              Ngày chi
            </FieldLabel>
            <Input
              id="chi-phi-ngay"
              type="date"
              controlSize="sm"
              mono
              value={ngayChi}
              onChange={(e) => setNgayChi(e.target.value)}
              required
              className="mt-1"
            />
          </div>
          <div>
            <FieldLabel htmlFor="chi-phi-loai" className="sm:text-xs">
              Nhóm chi phí
            </FieldLabel>
            <Select
              id="chi-phi-loai"
              controlSize="sm"
              value={loaiChiPhi}
              onChange={(e) => setLoaiChiPhi(e.target.value as "bao_tri" | "dien_nuoc" | "khac")}
              className="mt-1"
            >
              <option value="dien_nuoc">Điện nước</option>
              <option value="bao_tri">Bảo trì</option>
              <option value="khac">Chi phí khác</option>
            </Select>
          </div>
          <div>
            <FieldLabel htmlFor="chi-phi-so-tien" className="sm:text-xs">
              Số tiền (VNĐ)
            </FieldLabel>
            <Input
              id="chi-phi-so-tien"
              type="number"
              controlSize="sm"
              mono
              min={1000}
              step={1000}
              value={soTien}
              onChange={(e) => setSoTien(Number(e.target.value))}
              required
              className="mt-1"
            />
            <p className="mt-1 font-ledger text-xs font-semibold text-[var(--emerald-ink)]">
              Hiển thị: {Number.isFinite(soTien) && soTien > 0 ? dinhDangTienVnd(soTien) : "0 đ"}
            </p>
          </div>
          <div>
            <FieldLabel htmlFor="chi-phi-mo-ta" className="sm:text-xs">
              Mô tả chứng từ
            </FieldLabel>
            <Input
              id="chi-phi-mo-ta"
              type="text"
              controlSize="sm"
              value={moTa}
              onChange={(e) => setMoTa(e.target.value)}
              placeholder="Mô tả chi phí…"
              required
              className="mt-1"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className={buttonClasses({
              variant: "forest",
              size: "sm",
              className: "w-full sm:col-span-2",
            })}
          >
            {isPending ? "Đang lưu…" : "Nhập chi phí vận hành"}
          </button>
        </form>
      </div>
    </Panel>
  );
}
