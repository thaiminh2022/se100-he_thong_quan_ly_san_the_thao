#!/usr/bin/env node
// Chuyển mẫu PR, mẫu issue và workflow CI từ scripts/github/dot-github/ vào .github/.
// (Các file này được tạo sẵn ở đây vì công cụ tạo repo không ghi trực tiếp được vào .github/.)
//   node scripts/github/install-templates.mjs

import { cpSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "dot-github");
const dest = join(here, "..", "..", ".github");

if (!existsSync(src)) {
  console.log("Không còn gì để chuyển: .github/ đã được cài trước đó.");
  process.exit(0);
}
cpSync(src, dest, { recursive: true, force: false, errorOnExist: false });
rmSync(src, { recursive: true });
console.log(
  "✓ Đã chuyển vào .github/: workflows/ci.yml, pull_request_template.md, ISSUE_TEMPLATE/",
);
