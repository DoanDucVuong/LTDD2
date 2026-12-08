# Hệ thống Chung cư Thông minh (Smart Apartment IoT & BMS)

Đồ án môn **Lập trình di động** gồm 3 phân hệ đồng bộ 100% cấu trúc dữ liệu JSON & REST API giữa **ESP32 (Wokwi)**, **Backend Cloud + Web BMS (Node.js/Express)** và **Mobile App (React Native Expo)**.

## Cấu trúc thư mục

- [`lab1-esp32-wokwi/`](./lab1-esp32-wokwi/): Firmware ESP32 (`SmartApartment_ESP32.ino`), sơ đồ mạch Wokwi (`diagram.json`) và danh sách thư viện (`libraries.txt`).
- [`lab2-backend-bms/`](./lab2-backend-bms/): Backend Cloud API + Web BMS Dashboard dark-mode tại route `/bms`, sẵn sàng deploy miễn phí lên Render.com.
- [`lab3-mobile-app/`](./lab3-mobile-app/): Ứng dụng di động React Native (Expo) tiếng Việt với 4 tab chức năng (`🏠 Căn hộ`, `🔑 Ra vào`, `🚨 Cảnh báo`, `🏢 Tiện ích`).

---

## 1. Chạy Lab 2: Backend Cloud & Web BMS Dashboard (Local)

```bash
cd lab2-backend-bms
npm install
npm start
```

- API mặc định chạy tại: `http://localhost:3000`
- Web BMS Dashboard: `http://localhost:3000/bms` (tự động làm mới mỗi 3 giây).
- Tài khoản cư dân mẫu: `cudan1204` / `123456` (Căn hộ `A-1204`, Tầng `12`, Ô xe `B1 - Ô P1204`, Biển số `43A-567.89`).

### Deploy miễn phí lên Render.com
1. Đẩy toàn bộ repository lên GitHub.
2. Đăng nhập [Render.com](https://render.com) → **New +** → **Web Service** → kết nối repo GitHub.
3. Cấu hình:
   - **Root Directory**: `lab2-backend-bms`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
4. Sau khi deploy thành công, lấy URL Render (ví dụ `https://smart-apartment-bms.onrender.com`), truy cập `/bms` để xem dashboard và cập nhật `DIA_CHI_SERVER` trong Lab 1 & `API URL` trong Lab 3.

---

## 2. Chạy Lab 1: Phần cứng ESP32 trên Wokwi

1. Mở [Wokwi.com](https://wokwi.com) → tạo dự án **ESP32**.
2. Copy nội dung 3 file từ `lab1-esp32-wokwi/`:
   - `SmartApartment_ESP32.ino` → tab code chính
   - `diagram.json` → tab `diagram.json`
   - `libraries.txt` → tab Library Manager (`libraries.txt`)
3. Chế độ kết nối Cloud:
   - Khi test offline mạch & Serial Monitor: giữ `#define DUNG_CLOUD_API false`.
   - Khi kết nối trực tiếp Backend Render: đổi `#define DUNG_CLOUD_API true` và sửa `DIA_CHI_SERVER` thành `https://<your-render-app>.onrender.com/api`.
4. Lệnh test nhanh trên Serial Monitor (115200 baud):
   - `1`: Bật/tắt đèn căn hộ
   - `2`: Mở/khóa cửa chính
   - `3`: Mở/đóng Barie bãi xe
   - `4`: Bật/tắt chế độ Vắng nhà (Chống trộm)
   - `PIN:xxxxxx`: Xác thực mã PIN tạm thời từ Backend (`POST /api/access/verify-pin`) để mở cửa & cấp quyền thang máy Tầng 12.

---

## 3. Chạy Lab 3: Mobile App React Native (Expo)

```bash
cd lab3-mobile-app
npm install
npx expo start
```

- Quét mã QR bằng **Expo Go** (Android/iOS) hoặc nhấn `w` để mở bản Web, `a` để chạy Android Emulator.
- Tại màn hình Đăng nhập:
  - Nhập `API URL`: dùng `http://<IP-LAN-MAY-TINH>:3000/api` nếu test local bằng điện thoại thật (hoặc `http://localhost:3000/api` trên Web/Emulator, hoặc link Render `https://<your-app>.onrender.com/api`).
  - Tài khoản điền sẵn: `cudan1204` / `123456`.

---

## 4. Đẩy đồ án lên GitHub

```bash
git init
git add .
git commit -m "Complete Smart Apartment IoT & BMS project (Lab 1, Lab 2, Lab 3)"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

