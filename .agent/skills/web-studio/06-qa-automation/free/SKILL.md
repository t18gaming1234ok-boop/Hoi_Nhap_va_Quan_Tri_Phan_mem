---
id: 06-qa-automation-free
name: "Playwright Desktop & Mobile QA (Free)"
department: 06-qa-automation
departmentLabel: "Phòng Web QA & Automation"
roomNode: ws-qa
tier: free
source: "local:a11y-debugging + local:debug-optimize-lcp + vercel-labs/agent-skills"
requiredTools: ["playwright-web-qa"]
modelHint: "free-local / Gemini Free / Ollama"
sanitized: true
---

# Playwright Desktop & Mobile QA (Free)

> **Phòng ban:** Phòng Web QA & Automation (`06-qa-automation`)  
> **Cấp độ:** `FREE`  
> **Model khuyến nghị:** free-local / Gemini Free / Ollama  
> **Nguồn tham khảo đã kiểm duyệt:** local:a11y-debugging + local:debug-optimize-lcp + vercel-labs/agent-skills

## Mục tiêu
Mở website thật trong Chrome headless ở 1280×800 & 390×844, bắt 100% lỗi console/pageerror/404, kiểm tra overflow và chụp ảnh.

## Công cụ thực thi bắt buộc
- `playwright-web-qa`

## Nguyên tắc & Tiêu chuẩn kỹ thuật
1. Open real built dist/index.html over local HTTP in headless Chromium via playwright-core.
2. Fail immediately on any console.error, pageerror, HTTP >= 400 asset failure, or horizontal scroll overflow.
3. Test real interactive clicks (pricing toggle, category filter, contact modal open/submit) and save qa_desktop.png & qa_mobile.png.

## Hợp đồng đầu ra (Output Contract)
- Dữ liệu JSON tuân thủ strict Zod schema của backend `server/web-studio`.
- Tài nguyên được lưu tại `workspaces/web-studio/<projectId>/<version>/` và đăng ký trong `asset_manifest.json`.
- Bảo toàn nguyên vẹn file đã duyệt của các phòng ban không liên quan khi chạy **Surgical Revision**.
- Fallback an toàn về chế độ `FREE` khi chưa có API Key hoặc tool ngoài timeout.
