"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { IconBell } from "@/components/ui/icons";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/client";

interface ThongBaoNoiBoItem {
  readonly id: string;
  readonly loai: string;
  readonly tieu_de: string;
  readonly noi_dung: string;
  readonly su_co_id: string | null;
  readonly san_id: string | null;
  readonly da_doc: boolean;
  readonly created_at: string;
}

function layDuongDanThongBao(tb: ThongBaoNoiBoItem): string | null {
  if (tb.su_co_id || tb.loai.startsWith("su_co")) return "/su-co";
  if (tb.loai.includes("hoan")) return "/quan-ly/hoan-tien";
  if (tb.loai.includes("kho") || tb.loai.includes("vat_tu")) return "/vat-tu";
  if (tb.loai.includes("ve_sinh")) return "/ve-sinh";
  if (tb.loai.includes("dat_san") || tb.loai.includes("luot_dat")) return "/le-tan/hom-nay";
  if (tb.san_id) return "/su-co";
  return null;
}

export function ThongBaoNoiBoBell({ vaiTro }: { readonly vaiTro: VaiTroNhanVien }) {
  const router = useRouter();
  const [moDanhSach, setMoDanhSach] = useState(false);
  const [danhSach, setDanhSach] = useState<ThongBaoNoiBoItem[]>([]);
  const [loiTaiThongBao, setLoiTaiThongBao] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prevOpenRef = useRef(false);

  const coQuyenNhan = vaiTro === "chu_trung_tam" || vaiTro === "le_tan";

  const taiThongBao = useCallback(async () => {
    if (!coQuyenNhan) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from("thong_bao_noi_bo")
      .select("id, loai, tieu_de, noi_dung, su_co_id, san_id, da_doc, created_at")
      .eq("vai_tro_nhan", vaiTro)
      .order("created_at", { ascending: false })
      .limit(15);
    if (error) {
      setLoiTaiThongBao("Không thể tải thông báo nội bộ.");
      return;
    }
    setLoiTaiThongBao(null);
    if (data) {
      setDanhSach(data);
    }
  }, [coQuyenNhan, vaiTro]);

  useEffect(() => {
    if (!coQuyenNhan) return;
    let daHuy = false;
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function khoiTaoThongBao() {
      const { data, error } = await supabase
        .from("thong_bao_noi_bo")
        .select("id, loai, tieu_de, noi_dung, su_co_id, san_id, da_doc, created_at")
        .eq("vai_tro_nhan", vaiTro)
        .order("created_at", { ascending: false })
        .limit(15);
      if (daHuy) return;
      if (error) {
        setLoiTaiThongBao("Không thể tải thông báo nội bộ.");
        return;
      }
      setLoiTaiThongBao(null);
      if (data) {
        setDanhSach(data);
      }
    }

    async function khoiTaoRealtime() {
      await khoiTaoThongBao();
      if (daHuy) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (daHuy) return;

      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token);
      }
      if (daHuy) return;

      channel = supabase
        .channel(`thong-bao-noi-bo-${vaiTro}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "thong_bao_noi_bo",
            filter: `vai_tro_nhan=eq.${vaiTro}`,
          },
          (payload) => {
            const newItem = payload.new as ThongBaoNoiBoItem;
            setDanhSach((prev) => {
              if (prev.some((item) => item.id === newItem.id)) return prev;
              return [newItem, ...prev].slice(0, 15);
            });
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED" && !daHuy) {
            void khoiTaoThongBao();
          }
        });
    }

    void khoiTaoRealtime();

    return () => {
      daHuy = true;
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [coQuyenNhan, vaiTro]);

  useEffect(() => {
    if (!moDanhSach) {
      if (prevOpenRef.current) {
        buttonRef.current?.focus();
      }
      prevOpenRef.current = false;
      return;
    }
    prevOpenRef.current = true;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoDanhSach(false);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMoDanhSach(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [moDanhSach]);

  if (!coQuyenNhan) {
    return null;
  }

  const soChuaDoc = danhSach.filter((item) => !item.da_doc).length;

  function handleDanhDauDaDoc(id: string) {
    const supabase = createClient();
    startTransition(async () => {
      const { error } = await supabase.rpc("danh_dau_da_doc_thong_bao", {
        p_thong_bao_id: id,
      });
      if (error) {
        setLoiTaiThongBao("Không thể đánh dấu đã đọc. Vui lòng thử lại.");
        return;
      }
      setLoiTaiThongBao(null);
      setDanhSach((prev) =>
        prev.map((item) => (item.id === id ? { ...item, da_doc: true } : item)),
      );
    });
  }

  function handleDanhDauTatCaDaDoc() {
    const chuaDoc = danhSach.filter((item) => !item.da_doc);
    if (chuaDoc.length === 0) return;
    const supabase = createClient();
    startTransition(async () => {
      const results = await Promise.all(
        chuaDoc.map((item) =>
          supabase.rpc("danh_dau_da_doc_thong_bao", { p_thong_bao_id: item.id }),
        ),
      );
      if (results.some((r) => r.error)) {
        setLoiTaiThongBao("Một số thông báo chưa thể cập nhật. Vui lòng thử lại.");
        void taiThongBao();
        return;
      }
      setLoiTaiThongBao(null);
      setDanhSach((prev) => prev.map((item) => ({ ...item, da_doc: true })));
    });
  }

  return (
    <div ref={containerRef} className="relative" aria-live="polite">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setMoDanhSach((prev) => !prev)}
        className="relative inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
        aria-label="Thông báo nội bộ"
        aria-expanded={moDanhSach}
      >
        <IconBell size={14} className="text-[var(--forest-primary)]" />
        <span className="hidden sm:inline">Thông báo</span>
        {soChuaDoc > 0 ? (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--status-crimson)] px-1 font-ledger text-xs font-bold text-white">
            {soChuaDoc}
          </span>
        ) : null}
      </button>

      {moDanhSach ? (
        <div
          style={{ boxShadow: "var(--shadow-overlay)" }}
          className="absolute right-0 mt-2 w-80 sm:w-96 rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 z-50"
        >
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Thông báo nội bộ
            </p>
            <div className="flex items-center gap-2.5">
              {soChuaDoc > 0 ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleDanhDauTatCaDaDoc}
                  className="text-xs font-semibold text-[var(--emerald-ink)] hover:underline cursor-pointer disabled:opacity-50"
                >
                  Đọc tất cả
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setMoDanhSach(false)}
                className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
          {loiTaiThongBao ? (
            <div
              role="alert"
              className="mb-2 flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--status-crimson-line)] bg-[var(--status-crimson-tint)] px-2.5 py-2 text-xs text-[var(--status-crimson)]"
            >
              <span>{loiTaiThongBao}</span>
              <button
                type="button"
                onClick={() => {
                  void taiThongBao();
                }}
                className="shrink-0 font-semibold underline cursor-pointer"
              >
                Thử lại
              </button>
            </div>
          ) : null}
          {danhSach.length === 0 ? (
            <p className="py-5 text-center text-xs text-[var(--ink-muted)]">
              Chưa có thông báo mới.
            </p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {danhSach.map((tb) => {
                const href = layDuongDanThongBao(tb);
                return (
                  <li
                    key={tb.id}
                    className={`rounded-[var(--radius-control)] border text-xs transition-colors ${
                      tb.da_doc
                        ? "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]"
                        : "border-[var(--status-amber-line)] bg-[var(--status-amber-tint)] text-[var(--ink-primary)]"
                    } ${href ? "hover:border-[var(--forest-primary)]/40" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2 p-2.5">
                      {href ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!tb.da_doc) {
                              handleDanhDauDaDoc(tb.id);
                            }
                            setMoDanhSach(false);
                            router.push(href);
                          }}
                          className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-2"
                        >
                          <p className="font-semibold hover:text-[var(--forest-primary)] hover:underline">
                            {tb.tieu_de}
                          </p>
                          <p className="mt-1 text-[var(--ink-secondary)]">{tb.noi_dung}</p>
                          <p className="mt-1 flex items-center gap-2 font-ledger text-xs text-[var(--ink-muted)]">
                            <span>{dinhDangNgayGioVN(tb.created_at)}</span>
                            <span className="font-sans font-semibold text-[var(--forest-primary)]">
                              Mở trang →
                            </span>
                          </p>
                        </button>
                      ) : (
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{tb.tieu_de}</p>
                          <p className="mt-1 text-[var(--ink-secondary)]">{tb.noi_dung}</p>
                          <p className="mt-1 font-ledger text-xs text-[var(--ink-muted)]">
                            {dinhDangNgayGioVN(tb.created_at)}
                          </p>
                        </div>
                      )}
                      {!tb.da_doc ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDanhDauDaDoc(tb.id);
                          }}
                          className="shrink-0 text-xs font-semibold text-[var(--emerald-ink)] underline cursor-pointer"
                        >
                          Đã đọc
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
