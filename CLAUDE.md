# Project guide

Personal blog and utilities site (Vite + React + TypeScript + shadcn/ui + Supabase), built with Lovable and deployed on Vercel. Architecture rules live in `AGENTS.md` — follow them.

## Toolchain

- Node 26, bun (theo Lovable/Vercel). KHÔNG dùng npm install.
- Lockfile duy nhất: bun.lock (Lovable cập nhật). Không tạo lại package-lock.json.
- Install: `bun install --frozen-lockfile` (nếu lỗi thì dừng và báo cáo, không tự cập nhật `bun.lock`).
- Build: `bun run build` · Lint: `bun run lint` · Typecheck: `bunx tsc --noEmit`.

## Deploy

main → Vercel auto-deploy production (Cloudflare đứng trước). Nhánh khác → Vercel Preview.
Không sửa .env, lockfile, package.json engines, vercel.json khi chưa có chỉ thị.

## Quy tắc

- ĐẦU MỖI PHIÊN: đọc git status từ hook SessionStart. Đang ở main, sạch, bị behind → tự git pull --ff-only rồi báo ngắn. Khác đi (nhánh khác, có thay đổi chưa commit, không fast-forward) → không pull, hỏi tôi. Nhánh mới luôn tạo từ main vừa pull.
  Nếu docs/worklog.csv còn ô Commit là '(commit này)', điền mã băm thật từ git log.
- SAU MỖI VIỆC (trước khi báo cáo cuối): thêm dòng vào docs/worklog.csv cho từng commit đã làm, chạy bun scripts/worklog.mjs, commit CSV cùng thay đổi. Báo cáo cuối luôn kèm câu: 'Đã cập nhật nhật ký: docs/worklog.xlsx'.
- Luôn ĐỌC & BÁO CÁO trước khi ghi, chờ duyệt. Mỗi hạng mục 1 commit. Không deploy. Chỉ push nhánh seo/*, feat/*, fix/*, perf/*, chore/* và luôn ghi rõ tên nhánh (git push origin <tên-nhánh>). Không bao giờ push main hoặc force push.
- Sau MỖI lần bun run build: chạy git checkout supabase/functions/mcp/index.ts (plugin Lovable tự sinh lại file này, không commit).
- Muốn thêm dependency phải nêu lý do và chờ duyệt (bun add đang bị chặn).
- Sau mỗi phase: báo cáo bundle trước/sau (raw + gzip) và danh sách file đổi.

## Mục tiêu SEO

Link crawl được (<a href>), H1, meta/OG/canonical theo route, JSON-LD (Person, WebSite, BlogPosting),
sitemap sinh từ Supabase, 404 thật, code-split, lazy-load ảnh.
