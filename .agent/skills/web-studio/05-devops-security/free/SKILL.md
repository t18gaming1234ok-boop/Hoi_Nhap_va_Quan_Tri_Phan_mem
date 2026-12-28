---
id: 05-devops-security-free
name: "Deploy Kit & Static Security Audit (Free)"
department: 05-devops-security
departmentLabel: "Phòng DevOps & Security"
roomNode: ws-ops
tier: free
source: "vercel-labs/agent-skills + anthropics/skills"
requiredTools: ["deploy-config-gen", "security-static-audit"]
modelHint: "free-local / Gemini Free / Ollama"
sanitized: true
---

# Deploy Kit & Static Security Audit (Free)

> **Phòng ban:** Phòng DevOps & Security (`05-devops-security`)  
> **Cấp độ:** `FREE`  
> **Model khuyến nghị:** free-local / Gemini Free / Ollama  
> **Nguồn tham khảo đã kiểm duyệt:** vercel-labs/agent-skills + anthropics/skills

## Mục tiêu
Sinh Dockerfile, nginx.conf, vercel.json và kiểm tra bảo mật tĩnh (CSP, kích thước bundle, không lộ secret).

## Công cụ thực thi bắt buộc
- `deploy-config-gen`
- `security-static-audit`

## Nguyên tắc & Tiêu chuẩn kỹ thuật
1. Generate ready-to-use deploy/Dockerfile, deploy/nginx.conf (gzip + cache headers + SPA fallback), and deploy/vercel.json.
2. Scan generated frontend files to guarantee zero hardcoded API keys or inline dangerous eval patterns.
3. Produce security_audit.json verifying CSP headers, bundle weight, and asset manifest integrity.

## Hợp đồng đầu ra (Output Contract)
- Dữ liệu JSON tuân thủ strict Zod schema của backend `server/web-studio`.
- Tài nguyên được lưu tại `workspaces/web-studio/<projectId>/<version>/` và đăng ký trong `asset_manifest.json`.
- Bảo toàn nguyên vẹn file đã duyệt của các phòng ban không liên quan khi chạy **Surgical Revision**.
- Fallback an toàn về chế độ `FREE` khi chưa có API Key hoặc tool ngoài timeout.
