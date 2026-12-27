# CASIO fx-580VN X (CLASSWIZ) — Mobile App (Android, iOS & PWA)

Ứng dụng máy tính khoa học mô phỏng giao diện và chức năng **CASIO fx-580VN X CLASSWIZ** cho điện thoại Android & iOS.

## Tính năng chính
- **Giao diện chuẩn phần cứng fx-580VN X**: Khung carbon, pin mặt trời, màn hình LCD hiển thị tự nhiên (NATURAL-V.P.A.M.), cụm D-Pad 4 chiều, phím `SHIFT` / `ALPHA`, `DEL` / `AC` xanh dương.
- **Tự động tách 3 chữ số** (`3 000 000`) cho cả dòng nhập và dòng kết quả (bật/tắt tại `SHIFT` + `MENU` → `3: Tách 3 chữ số`).
- **Đầy đủ 12 chế độ MENU**:
  1. Tính toán thường (`S⇔D`, phân số, căn thức chính xác, `° ' "`, `FACT`, tích phân, đạo hàm, `Σ`, `CALC`, `SOLVE`)
  2. Số phức (`a+bi` ⇔ `r∠θ`, `Arg`, `Conjg`)
  3. Hệ đếm cơ số n (`DEC`, `HEX`, `BIN`, `OCT`)
  4. Ma trận (`+`, `−`, `×`, `Det`, `Trn`, `Inv`)
  5. Véc-tơ (`Dot`, `Cross`, `|A|`, góc giữa 2 véc-tơ)
  6. Thống kê (1-biến & hồi quy tuyến tính)
  7. Phân phối xác suất (Normal PD/CD, Binomial PD, Poisson PD)
  8. Bảng tính (Spreadsheet)
  9. Bảng giá trị `f(x)`, `g(x)` (Table)
  10. Phương trình bậc 2–4 & Hệ phương trình 2–4 ẩn
  11. Bất phương trình bậc 2–4
  12. Tỉ lệ thức (Ratio)

## Cài đặt lên điện thoại (từ GitHub Actions)
Mỗi lần push lên `main`, workflow [build-mobile.yml](.github/workflows/build-mobile.yml) tự động build cả 2 bản cài đặt trong tab **Actions**:
- **Android**: Tải artifact **`casio-fx580vnx-android-apk`** → cài trực tiếp file `.apk`.
- **iOS (iPhone/iPad)**: Tải artifact **`casio-fx580vnx-ios-ipa`** → cài bằng **Sideloadly** hoặc **AltStore / SideStore**.

## Chạy thử trên máy tính / Wi-Fi nội bộ
```bash
node serve.mjs
# Mở http://localhost:8080
```

## Chạy kiểm thử nhân toán học
```bash
npm test
```
