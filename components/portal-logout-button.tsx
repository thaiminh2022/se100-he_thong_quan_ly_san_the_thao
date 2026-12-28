"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function PortalLogoutButton({
  coCaDangMo,
  className = "hidden md:block",
  fullWidth = false,
}: {
  readonly coCaDangMo: boolean;
  readonly className?: string;
  readonly fullWidth?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [moCanhBao, setMoCanhBao] = useState(false);

  return (
    <>
      <form ref={formRef} action="/dang-xuat" method="post" className={className}>
        <button
          type="button"
          onClick={() => setMoCanhBao(true)}
          className={buttonClasses({
            variant: "secondary",
            size: "sm",
            className: fullWidth ? "w-full" : undefined,
          })}
        >
          Đăng xuất
        </button>
      </form>

      {moCanhBao && coCaDangMo ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMoCanhBao(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-shift-title"
            style={{ boxShadow: "var(--shadow-overlay)" }}
            className="w-full max-w-md rounded-[var(--radius-panel)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
          >
            <h2 id="logout-shift-title" className="text-base font-bold text-[var(--ink-primary)]">
              Bạn đang có ca làm chưa chốt
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-secondary)]">
              Nếu đăng xuất ngay bây giờ, ca làm hiện tại vẫn sẽ được giữ mở để bạn đăng nhập lại và
              đối soát chốt ca sau. Bạn có muốn đi tới trang Chốt ca trước không?
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setMoCanhBao(false)}
                className={buttonClasses({ variant: "secondary", size: "md" })}
              >
                Ở lại
              </button>
              <Link
                href="/le-tan/ca-lam"
                onClick={() => setMoCanhBao(false)}
                className={buttonClasses({ variant: "forest", size: "md" })}
              >
                Đi tới Chốt ca
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMoCanhBao(false);
                  formRef.current?.requestSubmit();
                }}
                className={buttonClasses({ variant: "danger", size: "md" })}
              >
                Vẫn đăng xuất
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={moCanhBao && !coCaDangMo}
        title="Xác nhận đăng xuất"
        description="Bạn chắc chắn muốn đăng xuất khỏi tài khoản hiện tại?"
        confirmLabel="Đăng xuất"
        cancelLabel="Hủy"
        tone="danger"
        onConfirm={() => {
          setMoCanhBao(false);
          formRef.current?.requestSubmit();
        }}
        onCancel={() => setMoCanhBao(false)}
      />
    </>
  );
}
