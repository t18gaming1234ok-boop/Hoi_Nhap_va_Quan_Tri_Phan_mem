---
id: 02-uiux-brand-free
name: "Design Tokens & SVG Brand Kit (Free)"
department: 02-uiux-brand
departmentLabel: "Phòng UI/UX & Brand"
roomNode: ws-ux
tier: free
source: "local:frontend-design + local:ui-ux-pro-max + local:no-ai-design-slop + local:refract-liquid-glass"
requiredTools: ["design-tokens-gen", "svg-brand-kit"]
modelHint: "free-local / Gemini Free / Ollama"
sanitized: true
---

# Design Tokens & SVG Brand Kit (Free)

> **Phòng ban:** Phòng UI/UX & Brand (`02-uiux-brand`)  
> **Cấp độ:** `FREE`  
> **Model khuyến nghị:** free-local / Gemini Free / Ollama  
> **Nguồn tham khảo đã kiểm duyệt:** local:frontend-design + local:ui-ux-pro-max + local:no-ai-design-slop + local:refract-liquid-glass

## Mục tiêu
Tạo hệ màu Quiet Luxury / theo mood, typography pairing, logo SVG sắc nét và visual hero vector không cần API phí.

## Công cụ thực thi bắt buộc
- `design-tokens-gen`
- `svg-brand-kit`

## Nguyên tắc & Tiêu chuẩn kỹ thuật
1. Avoid generic purple AI gradients; pick an intentional industry-aligned palette with WCAG AA (>= 4.5:1) contrast.
2. Export crisp scalable logo.svg and hero-visual.svg into assets/brand/ and register in asset_manifest.json.
3. Define spacing, radius, shadow, glass blur, and font scale tokens inside design_system.json.

## Hợp đồng đầu ra (Output Contract)
- Dữ liệu JSON tuân thủ strict Zod schema của backend `server/web-studio`.
- Tài nguyên được lưu tại `workspaces/web-studio/<projectId>/<version>/` và đăng ký trong `asset_manifest.json`.
- Bảo toàn nguyên vẹn file đã duyệt của các phòng ban không liên quan khi chạy **Surgical Revision**.
- Fallback an toàn về chế độ `FREE` khi chưa có API Key hoặc tool ngoài timeout.
