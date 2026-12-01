#!/usr/bin/env node
// Thiết lập GitHub cho dự án: repo, nhãn, milestone, 53 issue, (tuỳ chọn) bảng Projects và bảo vệ nhánh.
// Chạy lại nhiều lần được: thứ gì đã có thì bỏ qua.
//
//   node scripts/github/setup.mjs --create                 # tạo repo private từ thư mục này rồi làm hết
//   node scripts/github/setup.mjs --repo owner/ten-repo    # repo đã có
//   thêm --project để tạo bảng GitHub Projects, --protect để bảo vệ nhánh main, --dry-run để xem trước
//
// Cần: GitHub CLI (`gh`) đã đăng nhập: `gh auth login`. Bảng Projects cần thêm: `gh auth refresh -s project`.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const issues = JSON.parse(readFileSync(join(here, "issues.json"), "utf8"));
const team = JSON.parse(readFileSync(join(here, "team.json"), "utf8"));

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const option = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const dryRun = flag("dry-run");

function gh(args, { input, allowFail = false } = {}) {
  if (dryRun) {
    console.log(
      "  [dry-run] gh " + args.map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(" "),
    );
    return "";
  }
  try {
    return execFileSync("gh", args, {
      cwd: root,
      input,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    }).trim();
  } catch (err) {
    if (allowFail) return null;
    console.error(`\n✗ gh ${args.slice(0, 3).join(" ")} … thất bại:\n${err.stderr || err.message}`);
    process.exit(1);
  }
}

// ---------- 1. Repo ----------
if (!dryRun && gh(["auth", "status"], { allowFail: true }) === null) {
  console.error("✗ Chưa đăng nhập GitHub CLI. Chạy: gh auth login");
  process.exit(1);
}

let repo = option("repo");
if (flag("create")) {
  const name = repo ?? basename(root);
  const visibility = flag("public") ? "--public" : "--private";
  console.log(`→ Tạo repo ${name} (${visibility.slice(2)}) và đẩy code lên`);
  gh(["repo", "create", name, visibility, "--source", ".", "--remote", "origin", "--push"]);
}
if (!repo || !repo.includes("/")) {
  repo = dryRun
    ? (repo ?? "owner/" + basename(root))
    : gh(["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"]);
}
const owner = repo.split("/")[0];
console.log(`Repo: ${repo}`);

// ---------- 2. Nhãn ----------
const labels = [
  ["P0", "b60205", "Bắt buộc – thiếu là dự án chưa xong"],
  ["P1", "d93f0b", "Nên có"],
  ["P2", "fbca04", "Mở rộng"],
  ["mod:A", "1d76db", "Tài khoản và phân quyền"],
  ["mod:B", "1d76db", "Sân, bảng giá, giờ mở cửa"],
  ["mod:C", "1d76db", "Đặt sân và lịch"],
  ["mod:D", "1d76db", "Thanh toán, hóa đơn, hoàn tiền"],
  ["mod:E", "1d76db", "Dịch vụ đi kèm và kho"],
  ["mod:F", "1d76db", "Khách hàng và CRM"],
  ["mod:G", "1d76db", "Vận hành, ca làm, bảo trì"],
  ["mod:H", "1d76db", "Giải đấu"],
  ["mod:I", "1d76db", "Báo cáo"],
  ["mod:W", "1d76db", "Website thật: triển khai, email, bảo mật"],
  ["feature", "a2eeef", "Tính năng"],
  ["bug", "d73a4a", "Lỗi"],
  ["test", "0e8a16", "Kiểm thử"],
  ["docs", "0075ca", "Tài liệu"],
  ["blocked", "000000", "Đang chờ issue khác"],
  ["help-wanted", "008672", "Cần người giúp"],
];
console.log(`→ Nhãn (${labels.length})`);
for (const [name, color, description] of labels) {
  gh([
    "label",
    "create",
    name,
    "-R",
    repo,
    "--color",
    color,
    "--description",
    description,
    "--force",
  ]);
}

// ---------- 3. Milestone ----------
// Hạn tính theo giờ Việt Nam (23:59 UTC+7).
const milestones = [
  ["Tuần 1", "2026-12-07T16:59:59Z", "Nền tảng và lõi – đặt sân + trả cọc chạy trên URL thật"],
  ["Tuần 2", "2026-12-14T16:59:59Z", "Đủ 100% P0"],
  ["Tuần 3", "2026-12-18T16:59:59Z", "P1 và P2 – đóng băng tính năng"],
  ["Bàn giao", "2026-12-21T16:59:59Z", "Kiểm thử, tài liệu, demo"],
];
console.log("→ Milestone (4)");
const existingMilestones = dryRun
  ? []
  : JSON.parse(
      gh(["api", "--paginate", `repos/${repo}/milestones?state=all&per_page=100`]) || "[]",
    ).map((m) => m.title);
for (const [title, due, description] of milestones) {
  if (existingMilestones.includes(title)) continue;
  gh([
    "api",
    `repos/${repo}/milestones`,
    "-f",
    `title=${title}`,
    "-f",
    `due_on=${due}`,
    "-f",
    `description=${description}`,
  ]);
}

// ---------- 3b. Mời thành viên ----------
const logins = Object.values(team)
  .map((p) => p.github)
  .filter(Boolean);
if (logins.length) {
  console.log(`→ Mời ${logins.length} thành viên (quyền push)`);
  for (const login of logins) {
    if (login.toLowerCase() === owner.toLowerCase()) continue;
    gh(["api", "-X", "PUT", `repos/${repo}/collaborators/${login}`, "-f", "permission=push"], {
      allowFail: true,
    });
  }
}

// ---------- 4. Issue ----------
console.log(`→ Issue (${issues.length})`);
const existing = new Map(); // "1.9" -> số issue
if (!dryRun) {
  const list = JSON.parse(
    gh([
      "issue",
      "list",
      "-R",
      repo,
      "--state",
      "all",
      "--limit",
      "1000",
      "--json",
      "number,title",
    ]),
  );
  for (const { number, title } of list) {
    const m = title.match(/^\[(\d+\.\d+)\]/);
    if (m) existing.set(m[1], number);
  }
}

const moduleLabels = (codes) => [
  ...new Set(
    codes
      .map((c) => c[0])
      .filter((l) => "ABCDEFGHIW".includes(l))
      .map((l) => `mod:${l}`),
  ),
];

const created = [];
let fakeNumber = 1;
for (const it of issues) {
  if (existing.has(it.id)) {
    const login = team[it.owner]?.github;
    if (login)
      gh(["issue", "edit", String(existing.get(it.id)), "-R", repo, "--add-assignee", login], {
        allowFail: true,
      });
    console.log(`  = [${it.id}] đã có (#${existing.get(it.id)})`);
    continue;
  }
  const person = team[it.owner] ?? { name: it.owner, github: "" };
  const deps = it.deps.map((d) => (existing.has(d) ? `#${existing.get(d)} (${d})` : d));
  const body = [
    `**Mã yêu cầu:** ${it.codes.length ? it.codes.join(", ") : "—"} · **Ưu tiên:** ${it.priority} · **Người phụ trách:** ${person.name}${it.note ? ` · ${it.note}` : ""}`,
    "",
    "## Tiêu chí nghiệm thu",
    ...it.acceptance.map((a) => `- [ ] ${a}`),
    "",
    ...(it.tests?.length
      ? ["## Ca kiểm thử", it.tests.join(", ") + " (docs/dac-ta.md mục 10)", ""]
      : []),
    ...(deps.length ? ["## Phụ thuộc", ...deps.map((d) => `Depends on ${d}`), ""] : []),
    "## Tài liệu",
    "- `docs/dac-ta.md` – tìm theo mã yêu cầu",
    "- `docs/ke-hoach.md` – issue " + it.id,
    "- `AGENTS.md` – quy tắc khi dùng AI",
  ].join("\n");

  const labelArgs = [it.priority, it.type, ...moduleLabels(it.codes)].flatMap((l) => [
    "--label",
    l,
  ]);
  const base = [
    "issue",
    "create",
    "-R",
    repo,
    "--title",
    `[${it.id}] ${it.title}`,
    "--body",
    body,
    "--milestone",
    it.milestone,
    ...labelArgs,
  ];

  let url = person.github ? gh([...base, "--assignee", person.github], { allowFail: true }) : null;
  if (url === null) {
    if (person.github)
      console.warn(
        `  ! Chưa gán được ${person.github} cho [${it.id}] (chưa nhận lời mời?) – chạy lại script sau khi họ nhận`,
      );
    url = gh(base);
  }
  const number = dryRun ? fakeNumber++ : Number(url.split("/").pop());
  existing.set(it.id, number);
  created.push(url);
  console.log(`  + [${it.id}] #${number}`);
}

// ---------- 5. Bảng Projects (tuỳ chọn) ----------
if (flag("project")) {
  console.log("→ Bảng GitHub Projects");
  const out = gh(
    [
      "project",
      "create",
      "--owner",
      owner,
      "--title",
      "SE100 – Quản lý Sân Thể thao",
      "--format",
      "json",
    ],
    { allowFail: true },
  );
  if (out === null) {
    console.warn(
      "  ! Không tạo được bảng. Chạy `gh auth refresh -s project` rồi thử lại với --project.",
    );
  } else if (!dryRun) {
    const number = JSON.parse(out).number;
    const all = JSON.parse(
      gh(["issue", "list", "-R", repo, "--state", "open", "--limit", "1000", "--json", "url"]),
    );
    for (const { url } of all)
      gh(["project", "item-add", String(number), "--owner", owner, "--url", url], {
        allowFail: true,
      });
    gh(["project", "link", String(number), "--owner", owner, "--repo", repo], { allowFail: true });
    console.log(
      `  Bảng #${number}: thêm cột "Review" giữa In Progress và Done trong phần cài đặt trường Status.`,
    );
  }
}

// ---------- 6. Bảo vệ nhánh main (tuỳ chọn) ----------
if (flag("protect")) {
  console.log("→ Bảo vệ nhánh main");
  const rule = {
    required_status_checks: { strict: true, contexts: ["check"] },
    enforce_admins: false,
    required_pull_request_reviews: { required_approving_review_count: 1 },
    restrictions: null,
  };
  const res = gh(["api", "-X", "PUT", `repos/${repo}/branches/main/protection`, "--input", "-"], {
    input: JSON.stringify(rule),
    allowFail: true,
  });
  if (res === null) {
    console.warn(
      "  ! Không bật được. Repo private trên gói GitHub Free không hỗ trợ bảo vệ nhánh: để repo public, dùng GitHub Education (Pro miễn phí cho sinh viên), hoặc giữ quy ước bằng tay.",
    );
  }
}

console.log(`\n✓ Xong. ${created.length} issue mới. https://github.com/${repo}/issues`);
