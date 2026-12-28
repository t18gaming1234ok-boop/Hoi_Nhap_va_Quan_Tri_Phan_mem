---
id: 07-production-growth-free
name: "Orchestrator DAG, SEO & Snapshot (Free)"
department: 07-production-growth
departmentLabel: "Phòng Production, SEO & Growth"
roomNode: ws-seo
tier: free
source: "anthropics/skills + local:web-design-guidelines"
requiredTools: ["dag-orchestrator", "seo-pack-gen", "version-snapshot", "zip-exporter"]
modelHint: "free-local / Gemini Free / Ollama"
sanitized: true
---

# Orchestrator DAG, SEO & Snapshot (Free)

> **Phòng ban:** Phòng Production, SEO & Growth (`07-production-growth`)  
> **Cấp độ:** `FREE`  
> **Model khuyến nghị:** free-local / Gemini Free / Ollama  
> **Nguồn tham khảo đã kiểm duyệt:** anthropics/skills + local:web-design-guidelines

## Mục tiêu
Nhạc trưởng Agent #7 điều phối State Machine, sinh sitemap.xml/robots.txt/seo_meta.json, Version Tree, Soft Delete và xuất ZIP.

## Công cụ thực thi bắt buộc
- `dag-orchestrator`
- `seo-pack-gen`
- `version-snapshot`
- `zip-exporter`

## Nguyên tắc & Tiêu chuẩn kỹ thuật
1. Enforce strict State Machine transitions (INIT -> DISCOVERY -> GATE_1 -> DESIGN_ARCH -> GATE_2 -> FULL_BUILD -> QA_LOOP -> GATE_3 -> RELEASED).
2. Hard-cap QA <-> Engineering self-repair loops at exactly 2 iterations (MAX_QA_LOOPS = 2).
3. Generate valid seo_meta.json, dist/sitemap.xml, and dist/robots.txt for every build.

## Hợp đồng đầu ra (Output Contract)
- Dữ liệu JSON tuân thủ strict Zod schema của backend `server/web-studio`.
- Tài nguyên được lưu tại `workspaces/web-studio/<projectId>/<version>/` và đăng ký trong `asset_manifest.json`.
- Bảo toàn nguyên vẹn file đã duyệt của các phòng ban không liên quan khi chạy **Surgical Revision**.
- Fallback an toàn về chế độ `FREE` khi chưa có API Key hoặc tool ngoài timeout.
