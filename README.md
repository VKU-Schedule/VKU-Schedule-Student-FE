# VKU Schedule - Student Web

Web application cho sinh viên xếp lịch học thông minh.

## Tính năng

### ✅ Đã hoàn thành

1. **Đăng nhập**
   - Google OAuth 2.0
   - Validate email @vku.udn.vn
   - Tự động tạo user

2. **Chọn môn học**
   - Dropdown: Năm học → Học kỳ → Khóa → Lớp → Môn
   - Tìm kiếm qua Elasticsearch
   - Quản lý danh sách môn đã chọn

3. **Xếp lịch thủ công**
   - Hiển thị bảng thời khóa biểu tuần
   - Click chọn lớp từ các ô
   - Kiểm tra xung đột lịch
   - Lưu lịch đã xếp

4. **Quản lý lịch**
   - Xem lịch đã lưu
   - Xóa lịch
   - Hiển thị chi tiết

5. **Xếp lịch tự động** (chạy nền)
   - Nhập yêu cầu bằng tiếng Việt (prompt)
   - Gửi job tới Scheduling Service (qua gateway): Guardrail → model Qwen3 → SA → số liệu review → CP-SAT
   - Hiện tiến độ thật: vị trí trong hàng đợi, bước đang chạy
   - Có thể rời trang / tải lại: job vẫn chạy, xong sẽ có thông báo "Xem kết quả"
   - Chọn 1 trong các phương án, lưu lịch

6. **Xếp lại khi đăng ký thất bại**
   - Đánh dấu lớp thất bại, giữ các lớp đã đăng ký được
   - Xếp lại tự động (job `type: "reschedule"`)

7. **Lịch sử xếp lịch** (`/scheduling-history`)
   - Danh sách các lần xếp lịch / xếp lại của mình: thời gian, trạng thái, môn, yêu cầu, số lịch, thời gian chạy
   - Chi tiết (`/scheduling-history/:id`): yêu cầu hệ thống đã hiểu, lỗi (nếu có), các phương án trên lịch tuần, "Lưu lịch này"

8. **Đánh giá môn học / giảng viên**
   - Kiểm duyệt nội dung (Guardrail) trước khi gửi
   - Thống kê, tóm tắt, insight

9. **Thêm lịch học vào Google Calendar**
   - Nút "Thêm vào Google Calendar" ở Lịch của tôi, và "Lưu & thêm vào Google Calendar" trong popup Lưu lịch
   - Sinh viên chọn ngày bắt đầu học kỳ + số tuần (lịch đã lưu chỉ có thứ + tiết); cột "Tuần học" của lớp, nếu có dạng `1-8,10-15`, được dùng thay số tuần
   - Giờ tiết theo khung của Scheduling Service (`vocab.py`): tiết 1 7:30, tiết 6 13:00, mỗi tiết 50 phút
   - Trình duyệt gọi thẳng Google Calendar API (không qua gateway) với scope `calendar.app.created`: tạo một lịch riêng "VKU · <học kỳ> · <năm học>" rồi thêm các buổi lặp hàng tuần. Token chỉ giữ trong bộ nhớ
   - Lần thêm lại cùng một bộ lịch có thể thay thế (xoá) lịch Google cũ (id lưu trong localStorage `gcal:<userId>:<scheduleId>`)
   - Dự phòng: tải file `.ics` rồi nhập vào Google Calendar
   - Code: `src/utils/googleCalendar.js`, `src/services/googleCalendarService.js`, `src/components/Schedule/GoogleCalendarModal.jsx`

## Cài đặt

### 1. Install dependencies

```bash
npm install
```

### 2. Cấu hình

Tạo file `.env`:

```bash
cp .env.example .env
```

Cập nhật các giá trị:

```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id
VITE_API_GATEWAY_URL=http://localhost:8080
VITE_USE_MOCK=false
```

| Biến | Ý nghĩa |
|---|---|
| `VITE_API_GATEWAY_URL` | URL của API Gateway (mặc định `http://localhost:8080`). FE chỉ gọi gateway, không gọi thẳng service nào. Để rỗng (`VITE_API_GATEWAY_URL=`) thì FE gọi path tương đối và `npm run dev` chuyển `/api` sang `http://localhost:8080` qua proxy của Vite. |
| `VITE_USE_MOCK` | `true`: dùng `src/services/mockApi.js` cho đăng nhập, dữ liệu môn, tìm kiếm và xếp lịch (`mockScheduling.js`: job giả chạy vài giây, lưu ở localStorage `mockSchedulingJobs`; prompt có chữ “hack” bị chặn). Review vẫn gọi gateway. |
| `VITE_GOOGLE_CLIENT_ID` | Client ID của Google Sign-In. |

Các biến `VITE_*` được đóng vào bundle lúc build: đổi giá trị thì phải build lại (kể cả image Docker).

### 3. Chạy development server

```bash
npm run dev
```

Mở http://localhost:3001

## Cấu trúc thư mục

```
src/
├── components/
│   ├── Layout/
│   │   └── StudentLayout.jsx      # Main layout với sidebar
│   ├── Course/
│   │   ├── CourseSelector.jsx     # Dropdown chọn môn
│   │   └── CourseSearch.jsx       # Tìm kiếm môn
│   └── Schedule/
│       └── WeeklyCalendar.jsx     # Bảng lịch tuần
├── pages/
│   ├── Login.jsx                  # Đăng nhập Google
│   ├── Home.jsx                   # Trang chủ
│   ├── SelectCourses.jsx          # Chọn môn học
│   ├── ManualSchedule.jsx         # Xếp lịch thủ công
│   ├── MySchedules.jsx            # Quản lý lịch
│   ├── SchedulingHistory.jsx      # Lịch sử xếp lịch
│   └── SchedulingJobDetail.jsx    # Chi tiết một lần xếp lịch
├── contexts/
│   ├── AuthContext.jsx            # Context quản lý auth
│   └── SchedulingJobsContext.jsx  # Gửi / theo dõi job xếp lịch chạy nền
├── services/
│   └── api.js                     # API calls
├── App.jsx
├── main.jsx
└── index.css
```

## API Integration

Mọi request đi qua API Gateway (`VITE_API_GATEWAY_URL`). Gateway giữ nguyên path và chuyển tới service tương ứng; path không có trong bảng dưới trả 404. Client axios tạo trong `src/services/httpClient.js` (`createClient`), lỗi đổi thành câu tiếng Việt bằng `getErrorMessage`.

| Path (qua gateway :8080) | Service | Ghi chú |
|---|---|---|
| `POST /api/auth/login` | User Service | `{credential}` = Google ID token |
| `GET /api/student/academic-years`, `semesters`, `cohorts`, `classes`, `courses` | User Service | Dropdown chọn môn |
| `GET /api/student/schedules/by-course?courseName&subtopic` | User Service | Các lớp của một môn |
| `POST /api/student/schedules/save`, `GET .../my-schedules`, `PUT/DELETE /api/student/schedules/{id}` | User Service | Lịch đã lưu |
| `GET /api/courses/search?query` (`/by-name`, `/by-subtopic`) | Search Service | Elasticsearch |
| `POST /api/scheduling/jobs`, `GET /api/scheduling/jobs?page&size`, `GET /api/scheduling/jobs/{id}` | Scheduling Service | Xếp lịch bất đồng bộ: gửi job (202) rồi hỏi trạng thái mỗi 2 s; request ngắn, timeout 30 s |
| `GET /api/reviews`, `/summary`, `/stats`, `/insights`, `POST /api/reviews` | Review Service | |
| `GET /api/subjects`, `/api/subjects/lectures`, `/api/lectures` | Review Service | |
| `POST /api/validate-review` | Guardrails | Trả 200 với `is_valid` |

Xác thực: `POST /api/auth/login` trả thông tin sinh viên kèm `token` (JWT) và `expiresAt`, lưu ở localStorage khoá `user`. `createClient` gắn `Authorization: Bearer <token>` vào mọi request khác; gặp 401 (token hết hạn hoặc User Service đã đổi khoá) thì xoá phiên và về `/login`. Gateway chỉ cho tài khoản vai trò `STUDENT` gọi `/api/student/**`, xếp lịch và gửi review; lịch đã lưu luôn là của sinh viên trong token.

Timeout: gateway 30 s cho route thường; client đặt dài hơn gateway vài giây để luôn nhận 504 của gateway. Mỗi response có header `X-Request-Id`; lỗi 5xx hiển thị kèm `(mã: …)` để tra log trên các service.

## Components

### CourseSelector

Dropdown cascade để chọn môn học:

```jsx
<CourseSelector 
  onCourseSelect={(course) => console.log(course)}
/>
```

### CourseSearch

Tìm kiếm môn học qua Elasticsearch:

```jsx
<CourseSearch 
  onCourseSelect={(course) => console.log(course)}
/>
```

### WeeklyCalendar

Hiển thị lịch học theo tuần:

```jsx
<WeeklyCalendar
  schedules={allSchedules}
  selectedSchedules={selectedSchedules}
  onSelectSchedule={(schedule) => handleSelect(schedule)}
/>
```

## Workflow

### 1. Chọn môn học

```
Trang chủ → Chọn môn học
  ├─ Tab 1: Chọn từ dropdown
  │   └─ Năm học → Học kỳ → Khóa → Lớp → Môn
  └─ Tab 2: Tìm kiếm
      └─ Search box → Kết quả → Click chọn
```

### 2. Xếp lịch thủ công

```
Chọn môn học → Xếp lịch thủ công
  ├─ Nhập tên môn → Tìm lịch
  ├─ Hiển thị bảng lịch tuần
  ├─ Click chọn lớp (kiểm tra xung đột)
  └─ Lưu lịch
```

### 3. Xếp lịch tự động

```
Chọn môn học → Xếp lịch tự động
  ├─ Nhập prompt (ưu tiên, tránh...)
  ├─ POST /api/scheduling/jobs {type: "schedule", courses, prompt} → 202 {id, position}
  ├─ GET /api/scheduling/jobs/{id} mỗi 2 s (SchedulingJobsContext): đang chờ / bước đang chạy / kết quả
  │    (id job đang chạy lưu localStorage `schedulingActiveJobs:<userId>`; rời trang thì báo bằng notification)
  ├─ Chọn một phương án
  └─ Lưu lịch (kèm prompt + parsedPrompt để xếp lại sau)
```

## Build

```bash
npm run build
```

Output: `dist/`

## Deploy

```bash
docker build -t vku-student-web --build-arg VITE_API_GATEWAY_URL=http://localhost:8080 --build-arg VITE_GOOGLE_CLIENT_ID=... .
```

Trong cả hệ thống, `docker-compose.yml` ở thư mục gốc build image này (`student-web`, port 3001). Nginx (`nginx.conf`) chỉ phục vụ file tĩnh với SPA fallback; trình duyệt gọi thẳng API Gateway theo `VITE_API_GATEWAY_URL`. Origin của trang (vd. `http://localhost:3001`) phải nằm trong `CORS_ALLOWED_ORIGINS` của gateway.

## Troubleshooting

### Google OAuth không hoạt động

1. Kiểm tra `VITE_GOOGLE_CLIENT_ID` trong `.env`
2. Kiểm tra redirect URI trong Google Cloud Console
3. Đảm bảo domain được authorize

### "Thêm vào Google Calendar" báo lỗi quyền / API chưa bật

Dùng cùng OAuth client với đăng nhập (`VITE_GOOGLE_CLIENT_ID`). Trong Google Cloud Console của project đó:

1. APIs & Services → Library → bật **Google Calendar API**
2. OAuth consent screen → Data access / Scopes → thêm `https://www.googleapis.com/auth/calendar.app.created`
3. App còn ở chế độ Testing: thêm tài khoản sinh viên vào **Test users** (hoặc publish app)
4. Authorized JavaScript origins phải có origin của FE (giống đăng nhập Google)

### API không kết nối được

1. Kiểm tra API Gateway đang chạy: `curl http://localhost:8080/actuator/health`
2. Lỗi CORS: origin của FE phải có trong `CORS_ALLOWED_ORIGINS` của gateway (mặc định `http://localhost:3000,http://localhost:3001`; `npm run preview` chạy port 4173 nên cần thêm vào)
3. 401: chưa đăng nhập / token hết hạn (FE tự về trang đăng nhập); 403: sai vai trò (vd. token admin gọi route sinh viên)
4. 404: path không có trong bảng route của gateway; 502/503/504: service phía sau chưa chạy hoặc quá giờ — tra log theo mã `X-Request-Id`

### Lịch không hiển thị đúng

1. Kiểm tra format của `periods` field
2. Kiểm tra `dayOfWeek` có đúng format không
3. Check console log để debug

## TODO

- [ ] Add loading states
- [ ] Add error boundaries
- [ ] Add unit tests
- [ ] Optimize performance
- [ ] Add PWA support
- [ ] Add dark mode
