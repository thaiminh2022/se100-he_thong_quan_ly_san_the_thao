-- Nền tảng cho các migration sau (issue 1.2).
-- btree_gist: exclusion constraint chống trùng lịch đặt sân (N4, issue 1.3).
-- pg_cron: hết hạn giữ chỗ, tự chuyển vắng mặt, nhắc lịch (C5, C6, C8, issue 2.2).
create extension if not exists btree_gist with schema extensions;
create extension if not exists pg_cron;

-- Mặc định hiển thị theo giờ Việt Nam; dữ liệu thời gian vẫn lưu timestamptz (N6).
alter database postgres set timezone to 'Asia/Ho_Chi_Minh';
