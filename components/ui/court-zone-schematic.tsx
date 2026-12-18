import Link from "next/link";

export interface CourtSchematicItem {
  readonly ma_san?: string;
  readonly loai_mon: "cau_long" | "pickleball" | "tennis";
  readonly trang_thai: "trong" | "dang_dung" | "bao_tri";
}

function mauOTheoTrangThai(trangThai?: "trong" | "dang_dung" | "bao_tri") {
  if (trangThai === "dang_dung") {
    return {
      fill: "bg-[#5C3D12] border-[#FBBF24]",
      line: "bg-[#FBBF24]",
      nhan: "Đang sử dụng",
    };
  }
  if (trangThai === "bao_tri") {
    return {
      fill: "bg-[#2C3A33] border-[#94A3B8]/60",
      line: "bg-[#94A3B8]",
      nhan: "Bảo trì",
    };
  }
  if (trangThai === "trong") {
    return {
      fill: "bg-[#184C38] border-[#6EE7B7]/80",
      line: "bg-[#10B981]",
      nhan: "Sẵn sàng",
    };
  }
  return {
    fill: "bg-[#153D2D] border-[#6EE7B7]/35",
    line: "bg-[#6EE7B7]/40",
    nhan: "Chưa đồng bộ",
  };
}

export function CourtZoneSchematic({
  sanTrong,
  sanDangDung,
  sanBaoTri,
  sanRows = [],
  tuCoSoDuLieu = false,
}: {
  readonly sanTrong: number;
  readonly sanDangDung: number;
  readonly sanBaoTri: number;
  readonly sanRows?: readonly CourtSchematicItem[];
  readonly tuCoSoDuLieu?: boolean;
}) {
  const sanCauLong = sanRows.filter((s) => s.loai_mon === "cau_long");
  const sanPickleball = sanRows.filter((s) => s.loai_mon === "pickleball");
  const sanTennis = sanRows.filter((s) => s.loai_mon === "tennis");

  const slotsCauLong = Array.from({ length: 10 }, (_, idx) => sanCauLong[idx]);
  const slotsPickleball = Array.from({ length: 6 }, (_, idx) => sanPickleball[idx]);
  const slotsTennis = Array.from({ length: 4 }, (_, idx) => sanTennis[idx]);

  return (
    <div className="rounded-[var(--radius-panel)] border border-white/15 bg-[var(--forest-deep)] p-4 sm:p-5">
      <div className="flex flex-col gap-1 border-b border-white/12 pb-3 text-xs sm:flex-row sm:items-center sm:justify-between">
        <span className="font-semibold text-[var(--bg-surface)]">Sơ đồ 3 phân khu mặt sân</span>
        <span className="font-ledger text-[#86D9B2]">
          {tuCoSoDuLieu
            ? `${sanTrong} sẵn sàng · ${sanDangDung} đang chơi · ${sanBaoTri} bảo trì`
            : "Bấm vào phân khu để xem lịch trống"}
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          {/* Khu A: Cầu lông */}
          <Link
            href="/lich-trong?mon=cau_long"
            aria-label="Xem lịch trống 10 sân Cầu lông tại Nhà A"
            className="group block rounded-[3px] border border-[#2E6B53] bg-[#133B2C] p-3 transition-colors hover:border-[#6EE7B7] focus-visible:outline-2 focus-visible:outline-[#6EE7B7] sm:col-span-7"
          >
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-bold tracking-wide text-[#EBF9F2] group-hover:text-[#6EE7B7]">
                NHÀ A · CẦU LÔNG
              </span>
              <span className="font-ledger font-semibold text-[#6EE7B7]">CL-01 – CL-10</span>
            </div>
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {slotsCauLong.map((san, idx) => {
                const mau = mauOTheoTrangThai(san?.trang_thai);
                return (
                  <div
                    key={san?.ma_san ?? `cl-${idx}`}
                    title={
                      san
                        ? `${san.ma_san ?? `CL-${String(idx + 1).padStart(2, "0")}`}: ${mau.nhan}`
                        : "Chưa đồng bộ"
                    }
                    className={`relative flex h-8 items-center justify-center rounded-[2px] border ${mau.fill}`}
                  >
                    <span className={`h-0.5 w-full ${mau.line}`} />
                    <span className="sr-only">{mau.nhan}</span>
                  </div>
                );
              })}
            </div>
          </Link>

          {/* Khu B: Pickleball */}
          <Link
            href="/lich-trong?mon=pickleball"
            aria-label="Xem lịch trống 6 sân Pickleball tại Khu B"
            className="group block rounded-[3px] border border-[#2E6B53] bg-[#133B2C] p-3 transition-colors hover:border-[#6EE7B7] focus-visible:outline-2 focus-visible:outline-[#6EE7B7] sm:col-span-5"
          >
            <div className="flex items-center justify-between gap-1.5 text-[10px]">
              <span className="font-bold tracking-wide text-[#EBF9F2] group-hover:text-[#6EE7B7] whitespace-nowrap">
                KHU B · PICKLEBALL
              </span>
              <span className="font-ledger font-semibold text-[#6EE7B7] whitespace-nowrap">
                PB-01–06
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {slotsPickleball.map((san, idx) => {
                const mau = mauOTheoTrangThai(san?.trang_thai);
                return (
                  <div
                    key={san?.ma_san ?? `pb-${idx}`}
                    title={
                      san
                        ? `${san.ma_san ?? `PB-${String(idx + 1).padStart(2, "0")}`}: ${mau.nhan}`
                        : "Chưa đồng bộ"
                    }
                    className={`relative flex h-8 items-center justify-center rounded-[2px] border ${mau.fill}`}
                  >
                    <span className={`h-0.5 w-full ${mau.line}`} />
                    <span className="sr-only">{mau.nhan}</span>
                  </div>
                );
              })}
            </div>
          </Link>
        </div>

        {/* Khu C: Tennis */}
        <Link
          href="/lich-trong?mon=tennis"
          aria-label="Xem lịch trống 4 sân Tennis tại Khu C"
          className="group block rounded-[3px] border border-[#2E6B53] bg-[#133B2C] p-3 transition-colors hover:border-[#6EE7B7] focus-visible:outline-2 focus-visible:outline-[#6EE7B7]"
        >
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="font-bold tracking-wide text-[#EBF9F2] group-hover:text-[#6EE7B7]">
              KHU C · TENNIS SÂN CỨNG NGOÀI TRỜI
            </span>
            <span className="font-ledger font-semibold text-[#6EE7B7]">TN-01 – TN-04</span>
          </div>
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {slotsTennis.map((san, idx) => {
              const mau = mauOTheoTrangThai(san?.trang_thai);
              return (
                <div
                  key={san?.ma_san ?? `tn-${idx}`}
                  title={
                    san
                      ? `${san.ma_san ?? `TN-${String(idx + 1).padStart(2, "0")}`}: ${mau.nhan}`
                      : "Chưa đồng bộ"
                  }
                  className={`relative flex h-8 items-center justify-center rounded-[2px] border ${mau.fill}`}
                >
                  <span className={`h-full w-0.5 ${mau.line}`} />
                  <span className="sr-only">{mau.nhan}</span>
                </div>
              );
            })}
          </div>
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3 text-[11px] text-[#A9C4B7]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[2px] border border-[#6EE7B7] bg-[#184C38]"
            />
            Sẵn sàng
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[2px] border border-[#FBBF24] bg-[#5C3D12]"
            />
            Đang chơi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[2px] border border-[#94A3B8] bg-[#2C3A33]"
            />
            Bảo trì
          </span>
        </div>
        <span className="font-ledger text-[#D6F2E4]">Bước đặt 30 phút · Realtime</span>
      </div>
    </div>
  );
}
