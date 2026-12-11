# Design System Master File — VKU Schedule Student (UI V2)

> Nguồn: chạy skill `ui-ux-pro-max` (`.claude/skills/ui-ux-pro-max`, v2.15.0):
> `python3 -E -s .claude/skills/ui-ux-pro-max/scripts/search.py "university student portal timetable education" --design-system --density 6 --variance 3 --persist -p "VKU Schedule Student" --output-dir .`
>
> Skill chọn style **Minimalism & Swiss Style** (giữ). Palette navy/serif mà skill gợi ý **bị thay** bằng màu và kiểu
> của cổng Daotao VKU (daotao.vku.udn.vn, đo bằng computed style ngày 2026-12-11), vì sinh viên đã quen giao diện đó.
> Pattern "Portfolio Grid" của skill là pattern landing page, không dùng: đây là ứng dụng nhiều trang.
>
> Khi làm một trang: đọc file này, rồi `pages/<trang>.md` nếu có (file trang ghi đè file này).

## Màu (tokens trong `src/styles/theme.css`)

| Token | Giá trị | Lấy từ Daotao | Dùng cho |
|---|---|---|---|
| `--vku-red` | `#C42031` | dải trên cùng `.ntop` | dải trên cùng, nút primary, `colorPrimary` antd |
| `--vku-red-hover` | `#A51A29` | — | hover/active nút primary |
| `--vku-red-text` | `#D11E2E` | link "Xem thêm", mũi tên danh sách | chữ nhấn, link, mũi tên `›` |
| `--vku-red-soft` | `#FBEAEC` | — | nền nhạt cho trạng thái chọn/lỗi |
| `--vku-yellow` | `#FED014` | thanh menu, dropdown, footer | thanh menu, footer |
| `--vku-yellow-deep` | `#EABD01` | viền trái tiêu đề khối | viền trái `Panel`, mục menu đang chọn |
| `--vku-yellow-soft` | `#FFF8D6` | — | nền gợi ý / highlight nhẹ |
| `--vku-navy` | `#374F8A` | ô "Khoa/Phòng" | info, focus ring, tag phụ |
| `--vku-orange` | `#F7961E` | ô cam trên dải đỏ | warning, xung đột lịch |
| `--text` | `#333333` | body | chữ chính |
| `--text-muted` | `#666666` | — | chữ phụ (≥ 4.5:1 trên trắng) |
| `--border` | `#DDDDDD` | viền `.block` | viền khối, bảng |
| `--panel-bg` | `#FDFDFD` | nền `.block` | nền khối |
| `--panel-title-bg` | `#F1F1F1` | nền `.h3_title` | tiêu đề khối, header bảng |
| `--page-bg` | `#F4F4F4` | — | nền trang |

Cam tên trường (dòng 2 của logo) dùng `#B06100` (4.6:1 trên trắng) thay cho cam gốc `#F7961E`.

Màu ô thời khoá biểu: **15 màu tối trong `src/components/Schedule/WeeklyCalendar.css` (`.color-0`…`.color-14`)
giữ nguyên** — đã lấy từ thời khoá biểu của Daotao.

Tương phản: chữ trắng trên `#C42031` ≈ 5.9:1; chữ `#1A1A1A` trên `#FED014` ≈ 13:1; không đặt chữ trắng trên vàng.

## Chữ

- **Inter** (Google Fonts, có subset vietnamese) — đúng font body của Daotao. Không dùng serif mà skill gợi ý.
- Body 14px / line-height 1.6 (mật độ như cổng đào tạo); tiêu đề khối 16px/600; tiêu đề trang 20px/700.
- Menu: chữ IN HOA, 13px, 600, letter-spacing 0.02em (gợi lại menu Bebas Neue của Daotao, nhưng đủ dấu tiếng Việt).

## Khoảng cách, góc, bóng

- Spacing 4 / 8 / 12 / 16 / 24 / 32 (`--space-1` … `--space-6`).
- Radius 2 (ô lịch, tag) / 4 (nút, input, khối) / 6 (modal). Không bo tròn lớn, không pill.
- **Không bóng đổ** cho khối: dùng viền 1px `--border`. Chỉ dropdown/modal có bóng nhẹ mặc định của antd.

## Thành phần

- **Panel** (`src/components/ui/Panel.jsx`): khung `--panel-bg` + viền 1px; tiêu đề nền `--panel-title-bg`,
  `border-left: 4px solid --vku-yellow-deep` — chính là `.block` + `.h3_title` của Daotao.
- **PageHeader**: breadcrumb `Trang chủ › …`, tiêu đề trang, nút phụ bên phải.
- **Danh sách mũi tên** (`.vku-arrow-list`): mỗi dòng có `›` đỏ, như danh sách thông báo Daotao.
- **Bảng** (`.vku-table`, antd Table): header nền `--panel-title-bg`, chữ đậm, viền `--border`.
- **Nút**: primary đỏ phẳng; default trắng viền xám; không gradient, không icon trang trí thừa.
- **EmptyState**: icon antd xám + một câu + một nút hành động.

## Chuyển động

- Chỉ đổi màu nền/viền/chữ 150ms. Không `translateY` khi hover, không `pulse`, không animation trang trí.
- Tôn trọng `prefers-reduced-motion` (tắt transition).

## Cấm (anti-patterns)

- Gradient (đặc biệt tím/hồng kiểu "AI" như `#667eea → #764ba2`, đỏ → navy).
- Emoji làm icon (👋 💡 📅 👨‍🏫 …) — dùng `@ant-design/icons`.
- Icon gợi "AI" cho tính năng thường: robot, tên lửa, tia sét, bóng đèn.
- Chữ "AI", "thông minh" trên giao diện.
- Thẻ nhiều màu pastel cho mỗi tính năng; hover nhảy lên + bóng đổ dày.
- Bỏ focus outline mà không thay thế.

## Checklist trước khi giao

- [ ] Không emoji làm icon; icon-only button có `aria-label`
- [ ] Mọi phần tử bấm được có `cursor: pointer` và trạng thái hover/focus
- [ ] Focus ring thấy được (2px `--vku-navy`)
- [ ] Tương phản chữ ≥ 4.5:1
- [ ] `prefers-reduced-motion`
- [ ] Responsive 375 / 768 / 1024 / 1440; trang không cuộn ngang (bảng lịch cuộn trong khung riêng)
