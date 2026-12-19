import { timingSafeEqual } from "node:crypto";

export function xacThucCronSecret(
  authHeader: string | null,
  cronSecret: string | undefined,
): boolean {
  const secret = cronSecret?.trim();
  if (!secret || !authHeader) {
    return false;
  }

  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    return false;
  }

  return timingSafeEqual(a, b);
}
