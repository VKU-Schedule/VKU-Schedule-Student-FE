# Design System — VKU Schedule Student (UI V2: giữ nguyên UI cũ, bỏ yếu tố kiểu "AI làm")

> Nguồn: skill `ui-ux-pro-max` v2.15.0 (`.claude/skills/ui-ux-pro-max`, MIT, tải từ
> https://github.com/nextlevelbuilder/ui-ux-pro-max-skill, commit `a38d04c`).
>
> ```bash
> python3 -E -s .claude/skills/ui-ux-pro-max/scripts/search.py "university student timetable scheduler" --design-system -p "VKU Schedule Student"
> python3 -E -s .claude/skills/ui-ux-pro-max/scripts/search.py "focus visible keyboard" --domain ux
> python3 -E -s .claude/skills/ui-ux-pro-max/scripts/search.py "reduced motion" --domain ux
> ```
>
> **Quyết định của user (2026-12-11):** giao diện giữ như bản cũ — màu, **gradient**, thẻ pastel ở Trang chủ, nền
> Đăng nhập, bóng đổ, bo góc, màu tag. Chỉ bỏ các yếu tố trông như "AI làm" (mục Cấm bên dưới). Palette navy + serif
> và pattern "Portfolio Grid" mà skill gợi ý **không dùng**. Từ skill chỉ lấy các quy tắc UX không đổi giao diện:
> không emoji làm icon, focus thấy được, `prefers-reduced-motion`, không cuộn ngang ở 375px, nút chỉ có icon phải có nhãn.
>
> Khi sửa một trang: đọc file này trước. Không đổi bố cục / màu cũ nếu không có yêu cầu.

## Màu (token trong `src/styles/theme.css`, như cũ)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--vku-red` (+ thang `-50` … `-900`) | `#E31E24` | nút primary, `colorPrimary` antd, gradient đỏ |
| `--vku-yellow` (+ thang) | `#FFD100` | avatar, `colorSuccess` antd, gradient vàng |
| `--vku-navy` (+ thang) | `#2B3990` | sidebar, header, gradient navy, focus ring |
| `--text-dark` / `--text-medium` / `--text-light` | `#212121` / `#616161` / `#757575` | chữ |
| `--divider` / `--bg-grey` | `#E0E0E0` / `#F5F5F5` | viền, nền trang |

Gradient đang dùng (giữ): đỏ → navy (khối tiêu đề Trang chủ / Lịch của tôi / Đánh giá, ô tên sidebar), navy → navy-700
(header), tím `#667eea → #764ba2` (nền Đăng nhập), pastel ở 4 thẻ Trang chủ, thẻ Tóm tắt đánh giá, chip môn đã chọn,
huy hiệu số, ô trọng số đã chỉnh.

Riêng antd: `colorInfoBg: #E5E7F3`, `colorInfoBorder: #BFC3E1` — nếu không antd tự sinh nền info từ navy ra màu xám đục.

Màu ô thời khoá biểu: **15 màu tối trong `src/components/Schedule/WeeklyCalendar.css` (`.color-0`…`.color-14`) giữ nguyên.**

## Chữ

- **Roboto** (nạp từ Google Fonts trong `index.html`, `display=swap`), fallback hệ thống.

## Cấm (yếu tố kiểu "AI làm")

- Emoji làm icon hoặc trang trí (👋 💡 📅 👨‍🏫 ⚠️ ✓ …) — dùng `@ant-design/icons`.
- Icon gợi "AI" cho tính năng thường: tia sét (`ThunderboltOutlined`), bóng đèn (`BulbOutlined`), robot, tên lửa.
  Xếp lịch tự động dùng `ScheduleOutlined`; tóm tắt / nhận xét dùng `FileTextOutlined`.
- Chữ "AI", "Insight", "thông minh" trên giao diện: "Tóm tắt đánh giá", "Nhận xét tổng hợp", "Tạo nhận xét".
- Hover làm phần tử nảy lên (`transform: translateY` khi hover); animation trang trí lặp lại (`pulse`).
  Hover chỉ đổi bóng / màu.

## Quy tắc UX (theo skill, không đổi giao diện)

- Focus bằng bàn phím: viền 2px navy (`:focus-visible` trong `theme.css`); nút tài khoản trên header viền vàng.
- `@media (prefers-reduced-motion: reduce)` tắt transition / animation.
- Dưới 992px sidebar thành menu trượt (nút ☰ trên header); trang không cuộn ngang ở 375px.
- Nút chỉ có icon có `aria-label`; icon đứng cạnh chữ có `aria-hidden`.

## Checklist trước khi giao

- [ ] Không emoji, không icon tia sét / bóng đèn / robot / tên lửa, không chữ "AI" / "Insight" / "thông minh"
- [ ] Không `translateY` khi hover
- [ ] Focus thấy được; nút chỉ có icon có nhãn
- [ ] 375px không cuộn ngang; menu trượt mở / đóng được
