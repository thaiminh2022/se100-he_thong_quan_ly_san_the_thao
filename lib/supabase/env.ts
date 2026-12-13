// Biến môi trường công khai của Supabase (an toàn để dùng ở trình duyệt).
// Khóa service role KHÔNG được đặt ở đây (W5): chỉ đọc trong mã chạy ở máy chủ.
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_ANON_KEY. Xem README, mục Supabase.",
    );
  }
  return { url, anonKey };
}
