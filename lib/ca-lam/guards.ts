import type { VaiTroNhanVien } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function kiemTraCoCaDangMo(vaiTro: VaiTroNhanVien): Promise<boolean> {
  if (vaiTro !== "le_tan") return false;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: nv } = await supabase
    .from("nhan_vien")
    .select("id")
    .eq("user_id", user.id)
    .eq("trang_thai", "hoat_dong")
    .maybeSingle();

  if (!nv) return false;

  const { data: ca } = await supabase
    .from("ca_lam")
    .select("id")
    .eq("nhan_vien_id", nv.id)
    .eq("trang_thai", "dang_mo")
    .limit(1)
    .maybeSingle();

  return Boolean(ca);
}

export async function yeuCauCaDangMoChoLeTan(
  vaiTro: VaiTroNhanVien,
): Promise<{ readonly ok: true } | { readonly ok: false; readonly thongBao: string }> {
  if (vaiTro !== "le_tan") return { ok: true };
  const coCa = await kiemTraCoCaDangMo(vaiTro);
  if (coCa) return { ok: true };
  return {
    ok: false,
    thongBao:
      "Bạn cần mở ca làm trước khi thực hiện thao tác này. Vui lòng mở ca tại mục Ca làm & Chốt ca.",
  };
}
