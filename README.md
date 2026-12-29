# TT GROUP — Văn Phòng AI 3D & Web Studio (Hội Nhập & Quản Trị Phần Mềm)

Tổ hợp **văn phòng công nghệ 3D tương tác** chạy trên nền web (**Three.js + Vite + TypeScript + Blender 5.x**) tích hợp **đội ngũ 7 AI Agent Web Studio**, **nhân vật 3D Poly Molly có hoạt ảnh thời gian thực**, **hiệu ứng thời tiết 4 mùa Liquid Glass**, **điều khiển bằng giọng nói Tiếng Việt**, và **Thư ký Zalo Bot**.

---

## 📸 Tổng quan dự án

### 1. Toàn cảnh Campus TT Group (Hanoi Tech City · 320m × 220m)
Không gian đô thị ven biển phong cách Hà Nội hiện đại với Tòa trụ sở TT Group, Ga Metro trên cao chạy thực, Đu quay & Hồ sen Cầu Thê Húc, Bãi biển cát trắng, Bến du thuyền TT Marina, Tòa bảo vệ & giám sát SOC, cùng giao thông chuyển động liên tục và hiệu ứng 4 mùa.

![Toàn cảnh Campus TT Group 3D](docs/images/campus-overview.jpg)

### 2. Khu Lập Trình Web — AI Web Studio (7 Phòng ban & 7 Nhân vật 3D)
Mặt bằng `28m × 22m` (`616 m²`) với 7 phòng ban chuyên môn được vận hành bởi 7 AI Agent kết nối **WebSocket thời gian thực** lên 7 nhân vật 3D Poly Molly (gõ phím, di chuyển, trao đổi tài nguyên, tự sửa lỗi QA ↔ Frontend và báo cáo lên Phòng Giám Đốc Thành):

1. **Product & BA** — Phân tích yêu cầu, PRD, sitemap
2. **UI/UX & Brand** — Design system, tokens, hình ảnh hero
3. **Frontend & Web 3D** — HTML/CSS/JS, esbuild bundle & tương tác
4. **Backend & Database** — API, schema & dữ liệu
5. **DevOps & Security** — Hạ tầng, bảo mật & đóng gói
6. **Web QA & Automation** — Kiểm thử tự động Playwright Desktop/Mobile
7. **Content, SEO & Growth** — Nội dung, SEO & điều phối sản xuất (Orchestrator)

![Khu Lập Trình Web Studio 7 Phòng Ban](docs/images/web-studio-7-depts.jpg)

---

## ✨ Tính năng nổi bật

- **6 Khu vực 3D tương tác:** Toàn cảnh Campus, Phòng Giám Đốc Thành (Penthouse + Bể bơi vô cực), Sảnh Lễ Tân, Khu Web Studio (7 phòng ban), Trung tâm Y tế, và Khu Vui chơi Giải trí.
- **Nhân vật 3D Poly Molly chuẩn hóa bằng Blender:** 27 nhân vật có skeleton Mixamo, nén Draco, hoạt ảnh ngồi gõ phím / nghỉ ngơi / đi lại / giao tiếp đồng bộ trực tiếp với trạng thái AI Agent.
- **AI Web Studio Command Center (Liquid Glass):**
  - Điều phối State Machine qua 3 cổng duyệt (**Gate 1 / Gate 2 / Gate 3**).
  - Chỉnh sửa đúng chỗ (Surgical Revision), Cây phiên bản (`v1.0 → v1.1 → ...`) có Rollback, Xóa mềm vào thùng rác & xuất ZIP.
  - Circuit Breaker giới hạn tối đa 2 vòng tự sửa lỗi QA ↔ Frontend.
  - Cấu hình Model & Skill linh hoạt theo 4 mức (**Free / Trung / Cao / Trả phí**).
- **Điều khiển giọng nói Tiếng Việt thời gian thực:**
  - **102+ lệnh mẫu** (48 điểm bay thẳng camera 3D, xoay/zoom, thời tiết 4 mùa, kính sáng/tối, mở 6 tab Web Studio, tạo/duyệt/sửa dự án, gửi báo cáo Zalo...).
  - **4 giọng đọc Tiếng Việt tinh tuyển** (Hoài My, Khánh Linh, Nam Minh, Hoàng Nam), Single-Channel Audio Mutex chống đè giọng, tự chào hỏi theo giờ thực và tự báo cáo tiến độ 7 phòng ban.
- **Thời tiết 4 mùa & Kính động Liquid Glass:** Xuân (hoa đào rơi), Hạ (nắng hè), Thu (lá vàng), Đông (tuyết rơi), Mưa rào, Giông sét, Đêm sao; kính thích ứng tự động sáng/tối.
- **Thư ký Zalo Bot:** Tự động tổng hợp và gửi báo cáo tiến độ dự án qua Zalo HTTP API.

---

## 🗂️ Cấu trúc thư mục chính

```text
├── public/models/              # Các mô hình 3D Draco GLB (campus, phòng ban, agents, npcs)
├── blender/                    # File nguồn Blender Master & script Python xử lý asset/nhân vật
├── src/
│   ├── data/                   # Cấu hình scene, camera, tọa độ nhãn 3D
│   ├── scene/                  # Engine Three.js (BlenderApp, WeatherSystem, CityTraffic...)
│   ├── ui/                     # Giao diện HUD Liquid Glass
│   └── modules/web-studio/     # Module AI Web Studio, Digital Twin Bridge & Voice Control
├── server/web-studio/          # Backend Express + WebSocket + TTS + Orchestrator + Zalo Bot
├── .agent/skills/              # Bộ Agent Skills (Web Studio 7 phòng & Voice Assistant)
└── docs/images/                # Ảnh minh họa tổng quan dự án
```

---

## 🚀 Hướng dẫn chạy dự án

### Yêu cầu môi trường
- **Node.js** `>= 20`
- **npm**

### Cài đặt & Khởi chạy

```bash
# 1. Cài dependencies cho frontend
npm install

# 2. Cài dependencies cho backend AI Web Studio
npm --prefix server/web-studio install

# 3. Khởi chạy server hợp nhất (Web + API + WebSocket tại cổng 5173)
npm run dev
```

Mở trình duyệt tại: **`http://127.0.0.1:5173/`**

> **Lưu ý bảo mật:** File khóa API (`server/web-studio/data/secrets.json`), cấu hình Zalo cá nhân (`server/web-studio/data/zalo-secretary.json`) và dữ liệu dự án sinh ra (`workspaces/web-studio/`) đã được loại trừ trong `.gitignore` để không bao giờ bị lộ lên GitHub.

---
Giảng viên hướng dẫn: Thầy Lê Trung Hiếu
## 👥 Thành viên nhóm
Nhóm trưởng: 181020535 - Trần Văn Thành

Thành viên: 1871020311 - Phùn Quang Huy

