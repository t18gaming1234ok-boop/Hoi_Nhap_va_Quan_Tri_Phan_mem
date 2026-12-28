---
id: 03-frontend-web3d-free
name: "Responsive TS + esbuild Frontend (Free)"
department: 03-frontend-web3d
departmentLabel: "Phòng Frontend & Web 3D"
roomNode: ws-fe
tier: free
source: "vercel-labs/agent-skills + local:build-awwwards-quality-sites + local:animation-systems + local:web-design-guidelines"
requiredTools: ["esbuild-bundler", "dom-sandbox"]
modelHint: "free-local / Gemini Free / Ollama"
sanitized: true
---

# Responsive TS + esbuild Frontend (Free)

> **Phòng ban:** Phòng Frontend & Web 3D (`03-frontend-web3d`)  
> **Cấp độ:** `FREE`  
> **Model khuyến nghị:** free-local / Gemini Free / Ollama  
> **Nguồn tham khảo đã kiểm duyệt:** vercel-labs/agent-skills + local:build-awwwards-quality-sites + local:animation-systems + local:web-design-guidelines

## Mục tiêu
Lập trình website HTML5/CSS3/TypeScript strict chạy mượt, tương tác đầy đủ (filter, billing toggle, modal form, canvas hero) và bundle bằng esbuild.

## Công cụ thực thi bắt buộc
- `esbuild-bundler`
- `dom-sandbox`

## Nguyên tắc & Tiêu chuẩn kỹ thuật
1. Build semantic, responsive HTML/CSS/TypeScript consuming prd.json, design_system.json, assets/brand/*, and assets/data/api_data.json.
2. Include real interactive flows: mobile menu, category filter, monthly/yearly pricing toggle, FAQ accordion, and validated contact modal.
3. Expose window.__WEB_QA_HOOK__ for automated Playwright verification (sections, interactive state, zero overflow).

## Hợp đồng đầu ra (Output Contract)
- Dữ liệu JSON tuân thủ strict Zod schema của backend `server/web-studio`.
- Tài nguyên được lưu tại `workspaces/web-studio/<projectId>/<version>/` và đăng ký trong `asset_manifest.json`.
- Bảo toàn nguyên vẹn file đã duyệt của các phòng ban không liên quan khi chạy **Surgical Revision**.
- Fallback an toàn về chế độ `FREE` khi chưa có API Key hoặc tool ngoài timeout.
