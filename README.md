# FogOfKnowledge Lớp 10 (Toán · Vật lí · Hóa học)

Bản đồ tri thức tương tác theo chương trình GDPT 2018 (36 chuyên đề / 360 câu hỏi chẩn đoán kèm thuật toán truy ngược lỗ hổng kiến thức).

## 1. Chạy thử trên máy cá nhân
```bash
npm install
npm run dev
```

## 2. Build bản production
```bash
npm run build
```

## 3. Deploy lên Vercel (nhanh nhất)
1. Đẩy thư mục này lên GitHub (hoặc kéo thả trực tiếp trên Vercel / Netlify).
2. Chọn Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.
3. (Tùy chọn) Nếu muốn bật Bảng xếp hạng cộng đồng & Đồng bộ đám mây:
   - Tạo project trên [Firebase Console](https://console.firebase.google.com/), bật **Authentication (Anonymous)** và **Cloud Firestore**.
   - Thêm các biến môi trường trong `.env.example` vào phần **Environment Variables** trên Vercel.
   - Nếu không cấu hình Firebase, ứng dụng vẫn chạy đầy đủ tính năng và tự lưu tiến độ bằng `localStorage`.
