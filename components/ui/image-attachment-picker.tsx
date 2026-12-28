"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  BUCKET_MINH_CHUNG,
  DINH_DANG_ANH_CHO_PHEP,
  KICH_THUOC_ANH_TOI_DA_BYTES,
  SO_ANH_TOI_DA,
} from "@/lib/storage/anh-dinh-kem";
import { createClient } from "@/lib/supabase/client";

async function nenAnhNeuCan(file: File): Promise<{ blob: Blob; ext: string; contentType: string }> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      blob: file,
      ext: file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg",
      contentType: file.type || "image/jpeg",
    };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return { blob: file, ext: "jpg", contentType: file.type || "image/jpeg" };
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82),
    );
    if (webpBlob && webpBlob.size > 0 && webpBlob.size <= KICH_THUOC_ANH_TOI_DA_BYTES) {
      return { blob: webpBlob, ext: "webp", contentType: "image/webp" };
    }

    const jpgBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    if (jpgBlob && jpgBlob.size > 0) {
      return { blob: jpgBlob, ext: "jpg", contentType: "image/jpeg" };
    }
  } catch {
    // Fallback to original file if createImageBitmap/canvas fails
  }

  return {
    blob: file,
    ext: file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg",
    contentType: file.type || "image/jpeg",
  };
}

export function ImageAttachmentPicker({
  folder,
  value,
  onChange,
  maxFiles = SO_ANH_TOI_DA,
  disabled = false,
  label = "Ảnh đính kèm (tùy chọn)",
}: {
  readonly folder: "danh-gia" | "su-co" | "bao-hong";
  readonly value: readonly string[];
  readonly onChange: (urls: readonly string[]) => void;
  readonly maxFiles?: number;
  readonly disabled?: boolean;
  readonly label?: string;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dangTai, setDangTai] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  const conLai = Math.max(0, maxFiles - value.length);

  async function handleChonFile(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (inputRef.current) inputRef.current.value = "";
    if (files.length === 0) return;

    setLoi(null);
    if (files.length > conLai) {
      setLoi(`Chỉ được đính kèm tối đa ${maxFiles} ảnh (còn lại ${conLai} slot).`);
    }

    const filesCanTai = files.slice(0, conLai);
    if (filesCanTai.length === 0) return;

    setDangTai(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoi("Vui lòng đăng nhập lại trước khi tải ảnh lên.");
        return;
      }

      const urlsMoi: string[] = [];
      for (const file of filesCanTai) {
        if (
          !DINH_DANG_ANH_CHO_PHEP.includes(file.type as (typeof DINH_DANG_ANH_CHO_PHEP)[number])
        ) {
          setLoi("Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.");
          continue;
        }
        if (file.size > KICH_THUOC_ANH_TOI_DA_BYTES * 2) {
          setLoi(`Ảnh "${file.name}" quá lớn (vui lòng chọn ảnh dưới 10 MB).`);
          continue;
        }

        const { blob, ext, contentType } = await nenAnhNeuCan(file);
        if (blob.size > KICH_THUOC_ANH_TOI_DA_BYTES) {
          setLoi(`Ảnh "${file.name}" sau khi nén vẫn vượt quá 5 MB.`);
          continue;
        }

        const randomId =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        const path = `${user.id}/${folder}/${randomId}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET_MINH_CHUNG)
          .upload(path, blob, {
            contentType,
            upsert: false,
          });

        if (uploadError) {
          setLoi(`Không thể tải ảnh "${file.name}": ${uploadError.message}`);
          continue;
        }

        const { data: pub } = supabase.storage.from(BUCKET_MINH_CHUNG).getPublicUrl(path);
        if (pub?.publicUrl) {
          urlsMoi.push(pub.publicUrl);
        }
      }

      if (urlsMoi.length > 0) {
        onChange([...value, ...urlsMoi].slice(0, maxFiles));
      }
    } finally {
      setDangTai(false);
    }
  }

  function xoaAnh(urlCanXoa: string) {
    onChange(value.filter((u) => u !== urlCanXoa));
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-[var(--ink-secondary)]"
        >
          {label}
        </label>
        <span className="font-ledger text-xs text-[var(--ink-muted)]">
          {value.length}/{maxFiles} ảnh
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {value.map((url, idx) => (
          <div
            key={url}
            className="group relative h-16 w-16 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Ảnh đính kèm ${idx + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              disabled={disabled || dangTai}
              onClick={() => xoaAnh(url)}
              aria-label={`Xóa ảnh ${idx + 1}`}
              className="absolute top-0.5 right-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/70 text-[11px] font-bold text-white transition-colors hover:bg-[var(--status-crimson)]"
            >
              ×
            </button>
          </div>
        ))}

        {conLai > 0 ? (
          <label
            htmlFor={inputId}
            className={`inline-flex h-16 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-control)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--forest-primary)] hover:text-[var(--forest-primary)] ${
              disabled || dangTai ? "pointer-events-none opacity-60" : ""
            }`}
          >
            <span>{dangTai ? "Đang tải…" : "+ Thêm ảnh"}</span>
            <span className="text-[10px] text-[var(--ink-muted)]">JPG, PNG, WebP</span>
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={disabled || dangTai}
              onChange={(e) => {
                void handleChonFile(e);
              }}
              className="sr-only"
            />
          </label>
        ) : null}
      </div>

      {loi ? (
        <p role="alert" className="text-xs text-[var(--status-crimson)]">
          {loi}
        </p>
      ) : null}
    </div>
  );
}

export function ImageAttachmentGallery({
  urls,
  size = "sm",
}: {
  readonly urls: readonly string[] | null | undefined;
  readonly size?: "sm" | "md";
}) {
  const [chiSoMo, setChiSoMo] = useState<number | null>(null);
  const danhSach = urls ?? [];

  useEffect(() => {
    if (chiSoMo === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setChiSoMo(null);
      } else if (e.key === "ArrowLeft") {
        setChiSoMo((prev) =>
          prev === null ? null : (prev - 1 + danhSach.length) % danhSach.length,
        );
      } else if (e.key === "ArrowRight") {
        setChiSoMo((prev) => (prev === null ? null : (prev + 1) % danhSach.length));
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [chiSoMo, danhSach.length]);

  if (danhSach.length === 0) return null;

  const boxClass = size === "md" ? "h-16 w-16" : "h-12 w-12";

  return (
    <>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {danhSach.map((url, idx) => (
          <button
            key={url}
            type="button"
            onClick={() => setChiSoMo(idx)}
            aria-label={`Xem ảnh đính kèm ${idx + 1}/${danhSach.length}`}
            className={`relative ${boxClass} cursor-pointer overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] transition-transform hover:scale-105`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`Ảnh đính kèm ${idx + 1}`}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>

      {chiSoMo !== null && danhSach[chiSoMo] ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh đính kèm"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setChiSoMo(null);
          }}
        >
          <div className="relative flex max-h-[90vh] max-w-4xl flex-col items-center">
            <button
              type="button"
              onClick={() => setChiSoMo(null)}
              aria-label="Đóng ảnh"
              className="absolute -top-3 -right-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-base font-bold text-black shadow-lg hover:bg-neutral-200"
            >
              ×
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={danhSach[chiSoMo]}
              alt={`Ảnh đính kèm ${chiSoMo + 1}`}
              className="max-h-[82vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
            {danhSach.length > 1 ? (
              <div className="mt-3 flex items-center gap-3 text-xs text-white">
                <button
                  type="button"
                  onClick={() => setChiSoMo((chiSoMo - 1 + danhSach.length) % danhSach.length)}
                  className="cursor-pointer rounded-full bg-white/15 px-3 py-1 hover:bg-white/30"
                >
                  ← Ảnh trước
                </button>
                <span className="font-ledger">
                  {chiSoMo + 1} / {danhSach.length}
                </span>
                <button
                  type="button"
                  onClick={() => setChiSoMo((chiSoMo + 1) % danhSach.length)}
                  className="cursor-pointer rounded-full bg-white/15 px-3 py-1 hover:bg-white/30"
                >
                  Ảnh tiếp →
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
