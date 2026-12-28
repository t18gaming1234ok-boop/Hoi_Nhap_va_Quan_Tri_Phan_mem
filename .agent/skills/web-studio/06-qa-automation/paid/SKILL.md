---
id: 06-qa-automation-paid
name: "Full Regression & Release Gate QA (Trả phí)"
department: 06-qa-automation
departmentLabel: "Phòng Web QA & Automation"
roomNode: ws-qa
tier: paid
source: "local:a11y-debugging + local:debug-optimize-lcp + vercel-labs/agent-skills"
requiredTools: ["playwright-web-qa", "responsive-audit", "a11y-lcp-audit", "regression-diff"]
modelHint: "Gemini Helium (Medium) / Claude Opus"
sanitized: true
---

# Full Regression & Release Gate QA (Trả phí)

> **Phòng ban:** Phòng Web QA & Automation (`06-qa-automation`)  
> **Cấp độ:** `PAID`  
> **Model khuyến nghị:** Gemini Helium (Medium) / Claude Opus  
> **Nguồn tham khảo đã kiểm duyệt:** local:a11y-debugging + local:debug-optimize-lcp + vercel-labs/agent-skills

## Mục tiêu
Kiểm thử hồi quy chéo sau Surgical Revision, xác nhận 2-loop Circuit Breaker an toàn và ký biên bản Gate 3.

## Công cụ thực thi bắt buộc
- `playwright-web-qa`
- `responsive-audit`
- `a11y-lcp-audit`
- `regression-diff`

## Nguyên tắc & Tiêu chuẩn kỹ thuật
1. Verify zero regressions between parent version and revised version after every Surgical Revision.
2. Trigger Circuit Breaker BLOCKED_QA strictly after 2 failed QA <-> Engineering loops with complete screenshot evidence.

## Hợp đồng đầu ra (Output Contract)
- Dữ liệu JSON tuân thủ strict Zod schema của backend `server/web-studio`.
- Tài nguyên được lưu tại `workspaces/web-studio/<projectId>/<version>/` và đăng ký trong `asset_manifest.json`.
- Bảo toàn nguyên vẹn file đã duyệt của các phòng ban không liên quan khi chạy **Surgical Revision**.
- Fallback an toàn về chế độ `FREE` khi chưa có API Key hoặc tool ngoài timeout.
