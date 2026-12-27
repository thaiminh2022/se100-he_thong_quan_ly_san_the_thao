import { BaoCaoBoLoc } from "./_components/bao-cao-bo-loc";
import { BaoCaoCongNoCaTables } from "./_components/bao-cao-cong-no-ca-tables";
import { BaoCaoDoanhThuTab } from "./_components/bao-cao-doanh-thu-tab";
import type { BaoCaoTab, BaoCaoTongHopData } from "./_components/types";

export type { BaoCaoTongHopData };

export function BaoCaoPanel({
  baoCao,
  tab = "doanh-thu",
}: {
  readonly baoCao: BaoCaoTongHopData;
  readonly tab?: BaoCaoTab;
}) {
  return (
    <div className="space-y-6">
      <BaoCaoBoLoc baoCao={baoCao} tab={tab} />
      {tab === "doanh-thu" ? <BaoCaoDoanhThuTab baoCao={baoCao} /> : null}
      {tab === "cong-no-ca" ? <BaoCaoCongNoCaTables baoCao={baoCao} /> : null}
    </div>
  );
}
