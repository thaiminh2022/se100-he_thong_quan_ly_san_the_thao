import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit test cho lớp miền (domain/) và các hàm thuần trong lib/.
// Test giao diện end-to-end nằm ở e2e/ và chạy bằng Playwright, không phải Vitest.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: [
      "domain/**/*.test.ts",
      "lib/**/*.test.ts",
      "app/**/*.test.ts",
      "components/**/*.test.ts",
    ],
  },
});
