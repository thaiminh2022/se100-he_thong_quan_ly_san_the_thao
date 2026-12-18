"use client";

import { useEffect, useState, useTransition } from "react";
import type { VaiTroNhanVien } from "@/lib/auth/session";
import { dinhDangNgayGioVN } from "@/lib/dat-san/types";
import { createClient } from "@/lib/supabase/client";

interface ThongBaoNoiBoItem {
  readonly id: string;
  readonly tieu_de: string;
  readonly noi_dung: string;
  readonly vai_tro_nhan?: string;
  readonly da_doc: boolean;
  readonly created_at: string;
}

export function ThongBaoNoiBoBell({ vaiTro }: { readonly vaiTro: VaiTroNhanVien }) {
  const [moDanhSach, setMoDanhSach] = useState(false);
  const [danhSach, setDanhSach] = useState<ThongBaoNoiBoItem[]>([]);
  const [isPending, startTransition] = useTransition();

  const coQuyenNhan = vaiTro === "chu_trung_tam" || vaiTro === "le_tan";

  useEffect(() => {
    if (!coQuyenNhan) return;
    let daHuy = false;
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function taiThongBao() {
      const { data } = await supabase
        .from("thong_bao_noi_bo")
        .select("id, tieu_de, noi_dung, vai_tro_nhan, da_doc, created_at")
        .eq("vai_tro_nhan", vaiTro)
        .order("created_at", { ascending: false })
        .limit(15);
      if (!daHuy && data) {
        setDanhSach(data);
      }
    }

    async function khoiTaoRealtime() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (daHuy) return;

      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token);
      }
      if (daHuy) return;

      await taiThongBao();
      if (daHuy) return;

      channel = supabase
        .channel(`thong-bao-noi-bo-${vaiTro}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "thong_bao_noi_bo",
          },
          (payload) => {
            const newItem = payload.new as ThongBaoNoiBoItem;
            if (newItem.vai_tro_nhan && newItem.vai_tro_nhan !== vaiTro) return;
            setDanhSach((prev) => {
              if (prev.some((item) => item.id === newItem.id)) return prev;
              return [newItem, ...prev].slice(0, 15);
            });
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED" && !daHuy) {
            void taiThongBao();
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

  if (!coQuyenNhan) {
    return null;
  }

  const soChuaDoc = danhSach.filter((item) => !item.da_doc).length;

  function handleDanhDauDaDoc(id: string) {
    const supabase = createClient();
    startTransition(async () => {
      await supabase.rpc("danh_dau_da_doc_thong_bao", { p_thong_bao_id: id });
      setDanhSach((prev) =>
        prev.map((item) => (item.id === id ? { ...item, da_doc: true } : item)),
      );
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setMoDanhSach((prev) => !prev)}
        className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        aria-label="Thông báo nội bộ"
      >
        <span>Thông báo</span>
        {soChuaDoc > 0 ? (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white">
            {soChuaDoc}
          </span>
        ) : null}
      </button>

      {moDanhSach ? (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-3 shadow-lg z-50">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Thông báo nội bộ (Realtime)
            </p>
            <button
              type="button"
              onClick={() => setMoDanhSach(false)}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Đóng
            </button>
          </div>
          {danhSach.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">Chưa có thông báo mới.</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {danhSach.map((tb) => (
                <li
                  key={tb.id}
                  className={`rounded-lg border p-2.5 text-xs ${
                    tb.da_doc
                      ? "border-slate-100 bg-slate-50 text-slate-600"
                      : "border-amber-200 bg-amber-50 text-slate-900"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{tb.tieu_de}</p>
                    {!tb.da_doc ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDanhDauDaDoc(tb.id)}
                        className="shrink-0 text-[11px] font-semibold text-emerald-700 underline cursor-pointer"
                      >
                        Đã đọc
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-1 text-slate-700">{tb.noi_dung}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {dinhDangNgayGioVN(tb.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
