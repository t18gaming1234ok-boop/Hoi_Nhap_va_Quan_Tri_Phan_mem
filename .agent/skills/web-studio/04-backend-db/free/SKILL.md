---
id: 04-backend-db-free
name: "REST Spec, SQL Schema & Mock Data (Free)"
department: 04-backend-db
departmentLabel: "Phòng Backend & Database"
roomNode: ws-be
tier: free
source: "anthropics/skills + local:web-design-guidelines"
requiredTools: ["sql-schema-gen", "api-spec-gen"]
modelHint: "free-local / Gemini Free / Ollama"
sanitized: true
---

# REST Spec, SQL Schema & Mock Data (Free)

> **Phòng ban:** Phòng Backend & Database (`04-backend-db`)  
> **Cấp độ:** `FREE`  
> **Model khuyến nghị:** free-local / Gemini Free / Ollama  
> **Nguồn tham khảo đã kiểm duyệt:** anthropics/skills + local:web-design-guidelines

## Mục tiêu
Sinh tài liệu API REST (`api_spec.json`), schema SQL chuẩn hóa (`schema.sql`) và dữ liệu JSON động (`api_data.json`).

## Công cụ thực thi bắt buộc
- `sql-schema-gen`
- `api-spec-gen`

## Nguyên tắc & Tiêu chuẩn kỹ thuật
1. Design normalized relational tables (users, leads, services, testimonials, newsletter_subscribers) with timestamps and indexes.
2. Emit OpenAPI-style endpoint specs (method, path, requestSchema, responseSchema, auth) in api_spec.json.
3. Export consistent seed data in assets/data/api_data.json so Frontend renders live content without 404s.

## Hợp đồng đầu ra (Output Contract)
- Dữ liệu JSON tuân thủ strict Zod schema của backend `server/web-studio`.
- Tài nguyên được lưu tại `workspaces/web-studio/<projectId>/<version>/` và đăng ký trong `asset_manifest.json`.
- Bảo toàn nguyên vẹn file đã duyệt của các phòng ban không liên quan khi chạy **Surgical Revision**.
- Fallback an toàn về chế độ `FREE` khi chưa có API Key hoặc tool ngoài timeout.
