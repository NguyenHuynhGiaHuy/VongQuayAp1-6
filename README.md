# HƯỚNG DẪN CÀI ĐẶT VÀ SỬ DỤNG VÒNG QUAY MAY MẮN TRÊN LAPTOP (CHẠY OFFLINE)

Tài liệu này hướng dẫn Ban tổ chức (BTC) cách tải ứng dụng này về máy tính cá nhân để chạy tại quầy sự kiện mà không cần truy cập thông qua link mạng dùng thử của AI Studio, đồng thời giải quyết triệt để việc lưu danh sách bằng file Excel offline.

---

## PHẦN 1: QUẢN LÝ DỮ LIỆU OFFLINE QUA FILE EXCEL

Nếu không muốn liên kết với tài khoản Google hoặc gặp giới hạn vì mạng, ứng dụng đã được tính hợp nút **Xuất file Excel (.csv)**:
1. Mỗi khi người chơi quay trúng giải, thông tin (Họ tên, SĐT, Giải thưởng, Thời gian) sẽ tự động lưu dự phòng trên máy.
2. Tại khu vực hiển thị **"DANH SÁCH TRÚNG"**, BTC chỉ cần nhấn nút **"Xuất file Excel (.csv)"**.
3. File tải về sẽ được mã hóa chuẩn hóa tiếng Việt (UTF-8 có chữ lót như *Nguyễn Văn*,...) hiển thị hoàn toàn bình thường khi mở trực tiếp bằng Microsoft Excel trên Laptop hoặc nhập vào Google Sheets.

---

## PHẦN 2: CÁCH TẢI VÀ SETUP CHẠY TRÊN LAPTOP

Để chạy ứng dụng độc lập trên máy của bạn (không phụ thuộc vào link test sandbox của AI Studio):

### Bước 1: Tải mã nguồn từ AI Studio về Laptop
1. Nhìn lên góc phải hoặc bảng công cụ quản lý của giao diện **Google AI Studio Build**.
2. Tìm nút cài đặt hoặc **xuất bản (settings/export icon)** và chọn **"Export to ZIP"** (hoặc kết nối lưu vào GitHub).
3. Tải file ZIP đó về Laptop của bạn và **giải nén** ra một thư mục (ví dụ: `VongQuayAP`).

### Bước 2: Cài đặt Node.js trên Laptop (chỉ làm lần đầu)
Ứng dụng sử dụng công nghệ Vite/React cực nhẹ, bạn chỉ cần cài đặt thư viện chạy:
1. Truy cập trang chủ: [https://nodejs.org/](https://nodejs.org/) và tải phiên bản khuyến nghị **LTS** dành cho Windows hoặc macOS.
2. Nhấn đúp chuột cài đặt file vừa tải về giống các phần mềm thông thường khác (nhấn Next liên tục cho đến khi hoàn tất).

### Bước 3: Chạy ứng dụng trên Laptop
1. Mở thư mục mà bạn đã giải nén ở **Bước 1** (chứa các file `package.json`, `index.html`...).
2. Tại thanh địa chỉ đường dẫn của thư mục trên Windows, gõ chữ `cmd` và gõ Enter để mở nhanh cửa sổ dòng lệnh (Terminal/Command Prompt) trỏ đúng vào thư mục đó.
3. Gõ lệnh sau để tự động tải các tài nguyên cần thiết về máy (chỉ cần chạy một lần duy nhất):
   ```bash
   npm install
   ```
4. Sau khi tải xong, gõ lệnh sau để khởi động phần mềm vòng quay:
   ```bash
   npm run dev
   ```
5. Trên cửa sổ cmd sẽ xuất hiện dòng chữ:
   ```text
   ➜  Local:   http://localhost:3000/
   ➜  Network: http://192.168.1.XX:3000/
   ```
   * Bạn chỉ cần mở trình duyệt web trên Laptop (Chrome, Cốc Cốc, Edge, Safari...) gõ địa chỉ `http://localhost:3000` là có thể chơi vòng xoay cực kỳ mượt mà!

---

## PHẦN 3: CÁCH DÙNG CHO KHÁCH QUAY TRÊN ĐIỆN THOẠI (QUÉT QR CODE)

Dành cho kịch bản: **"Khách hàng cầm điện thoại cá nhân quét QR Code tại quầy để đăng ký thông tin, sau đó quay thưởng trên màn hình lớn của BTC tại Laptop"**.

1. Đảm bảo điện thoại của khách hàng và Laptop của BTC **đang kết nối chung một mạng WiFi** tại nơi tổ chức sự kiện.
2. Lấy địa chỉ IP tại phần dòng chữ `Network` lúc khởi tạo máy (ví dụ `http://192.168.1.25:3000`).
3. Truy cập một trang tạo QR Code miễn phí (như *qr-code-generator.com* hoặc *me-qr.com*) để tạo một mã QR chứa link IP đó.
4. In mã QR này dán lên bàn quầy sự kiện.
5. Khi khách hàng quét mã QR bằng điện thoại, giao diện đăng ký thông tin của A&P Co., Ltd sẽ hiển thị trên điện thoại của họ. Khi họ nhấn đăng ký, hệ thống truyền dữ liệu trực tuyến lên màn hình Laptop của BTC để thực hiện bấm quay ngay lập tức!

---

Chúc A&P Co., Ltd tổ chức chương trình sự kiện trúng thưởng thành công rực rỡ!
