"use client";

export default function GlobalError({
  error,
  retry,
}: {
  readonly error: unknown;
  readonly retry: () => void;
}) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <html lang="vi">
      <head>
        <title>Sự cố hệ thống | Sân Thể thao SE100</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#f6f4ef",
          color: "#13211b",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "480px",
            border: "1px solid #dcd6ca",
            borderRadius: "6px",
            backgroundColor: "#fffdf9",
            padding: "32px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "12px",
              fontWeight: 600,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              color: "#b91c3c",
            }}
          >
            Sân Thể thao SE100
          </p>
          <h1 style={{ margin: "12px 0 0", fontSize: "22px", fontWeight: 700 }}>
            Hệ thống tạm thời gián đoạn
          </h1>
          <p style={{ margin: "10px 0 0", fontSize: "14px", lineHeight: 1.6, color: "#3d4b44" }}>
            Không thể khởi tạo giao diện lúc này. Vui lòng thử tải lại trang sau ít phút.
          </p>
          {digest ? (
            <p
              style={{
                margin: "12px 0 0",
                fontSize: "12px",
                color: "#5d6b63",
                fontFamily: "ui-monospace, monospace",
              }}
            >
              Mã tra cứu: {digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: "24px",
              padding: "10px 20px",
              minHeight: "44px",
              border: "1px solid #0e3124",
              borderRadius: "4px",
              backgroundColor: "#0e3124",
              color: "#fffdf9",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Thử tải lại
          </button>
        </main>
      </body>
    </html>
  );
}
