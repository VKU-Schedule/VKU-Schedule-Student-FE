# Design System — VKU Schedule Student (UI V2: giữ UI cũ, bỏ chi tiết kiểu "AI làm")

> Nguồn: skill `ui-ux-pro-max` v2.15.0 (`.claude/skills/ui-ux-pro-max`, MIT, tải từ
> https://github.com/nextlevelbuilder/ui-ux-pro-max-skill, commit `a38d04c`).
>
> ```bash
> python3 -E -s .claude/skills/ui-ux-pro-max/scripts/search.py "university student timetable scheduler" --design-system -p "VKU Schedule Student"
> python3 -E -s .claude/skills/ui-ux-pro-max/scripts/search.py "flat minimal no gradient" --domain style
> python3 -E -s .claude/skills/ui-ux-pro-max/scripts/search.py "focus visible keyboard" --domain ux
> ```
>
> Lấy từ skill: style **Swiss Modernism / Minimalism** ("avoid shadows and gradients", một màu nhấn chính,
> viền thay bóng, hover 150–250ms), checklist trước khi giao, quy tắc focus / reduced motion / không emoji.
> **Không** lấy palette navy + serif (EB Garamond) và pattern "Portfolio Grid" mà skill gợi ý: user muốn giữ
> giao diện cũ (màu VKU, Roboto, sidebar navy). Pattern landing page không hợp với ứng dụng nhiều trang.
>
> Khi sửa một trang: đọc file này trước. Không đổi bố cục cũ nếu không có yêu cầu.

## Màu (token trong `src/styles/theme.css`, giữ như `main`)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--vku-red` | `#E31E24` | nút primary, `colorPrimary` antd, icon nhấn, ô tên đầu sidebar |
| `--vku-red-600` / `-700` | `#D01B20` / `#B8171B` | hover / active nút đỏ |
| `--vku-red-50` | `#FCE4E5` | nền mục đang chọn |
| `--vku-yellow` | `#FFD100` | viền dưới khối tiêu đề, avatar, điểm nhấn nhỏ |
| `--vku-navy` | `#2B3990` | sidebar, header, khối tiêu đề trang, số bước, focus ring |
| `--vku-navy-50` | `#E5E7F3` | nền nhạt thông tin |
| `--text-dark` | `#212121` | chữ chính |
| `--text-medium` | `#616161` | chữ phụ (6.2:1 trên trắng) |
| `--text-light` | `#757575` | chú thích (4.6:1 trên trắng — mức thấp nhất được dùng cho chữ) |
| `--divider` | `#E0E0E0` | viền thẻ, bảng |
| `--bg-grey` | `#F5F5F5` | nền trang |

Màu trạng thái (antd): success xanh lá mặc định (`#52C41A`), warning `#FF9800`, error `#E31E24`, info navy.
Vàng **không** dùng làm "thành công" nữa.

Tương phản: trắng trên đỏ `#E31E24` ≈ 4.7:1; trắng trên navy ≈ 10:1; `#212121` trên vàng ≈ 11:1. Không đặt chữ trắng trên vàng.

Màu ô thời khoá biểu: **15 màu tối trong `src/components/Schedule/WeeklyCalendar.css` (`.color-0`…`.color-14`) giữ nguyên.**

## Chữ

- **Roboto** (Google Fonts, có subset `vietnamese`, nạp trong `index.html`, `display=swap`), fallback hệ thống.
- Tiêu đề trang 24–28px/700, tiêu đề khối 16–18px/600, body 14px / line-height 1.6.

## Khoảng cách, góc, bóng

- Spacing 4 / 8 / 16 / 24 / 32 (`--space-xs` … `--space-xl`).
- Radius: **8px** cho thẻ, khối, nút, modal (`--radius-sm`); 4px cho tag, ô nhỏ. Không bo 12–24px, không nút "viên thuốc".
- Bóng: chỉ `--shadow-sm` rất nhẹ cho thẻ nổi (dropdown, modal của antd). Khối nội dung dùng viền 1px `--divider`. Không bóng màu.

## Thành phần

- **Khối tiêu đề trang** (`.page-hero`): nền navy phẳng, viền dưới 4px vàng, bo 8px, chữ trắng, không bóng.
- **Thẻ / khối**: antd `Card` nền trắng, viền `--divider`, bo 8px.
- **Thẻ bấm được**: cả thẻ là một nút/link có focus; hover chỉ đổi màu viền (không nhảy lên, không đổ bóng).
- **Tag**: ít màu — đỏ (chính), blue/navy (thông tin), gold (cảnh báo), green (thành công), default. Không purple/cyan/magenta.
- **Icon**: chỉ `@ant-design/icons`, kiểu Outlined, cùng cỡ trong một hàng. Icon đứng cạnh chữ là trang trí → `aria-hidden`.

## Chuyển động

- Chỉ đổi màu nền / viền / chữ trong 150ms. Không `transform: translateY` khi hover, không `pulse`, không bounce.
- `@media (prefers-reduced-motion: reduce)`: tắt transition và animation.

## Cấm (chi tiết kiểu "AI làm")

- Gradient trang trí (tím `#667eea → #764ba2`, đỏ → navy, pastel gradient trên thẻ, gradient trên nút/huy hiệu).
  Chỉ giữ sọc `repeating-linear-gradient` báo trùng lịch vì có nghĩa.
- Emoji làm icon (👋 💡 📅 👨‍🏫 ⚠️ …).
- Icon gợi "AI" cho tính năng thường: robot, tên lửa, tia sét, bóng đèn.
- Chữ "AI", "thông minh", "Insight" trên giao diện.
- Mỗi thẻ một màu pastel riêng; hover nhảy lên + bóng dày; bo góc lớn; bóng màu.
- Bỏ focus outline mà không thay thế.

## Checklist trước khi giao (theo skill)

- [ ] Không emoji làm icon; nút chỉ có icon có `aria-label`
- [ ] Mọi phần tử bấm được có `cursor: pointer`, trạng thái hover và focus
- [ ] Focus ring thấy được (2px navy, offset 2px)
- [ ] Tương phản chữ ≥ 4.5:1
- [ ] `prefers-reduced-motion`
- [ ] Responsive 375 / 768 / 1024 / 1440; trang không cuộn ngang (bảng lịch cuộn trong khung riêng)
