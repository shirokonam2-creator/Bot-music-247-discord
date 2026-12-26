# Arizu Bot — Ice Edition

Bot Discord dùng Node.js + Discord.js v14, prefix mặc định `arizu.`.

## Cài đặt
1. Cài Node.js 20 trở lên.
2. Chạy `npm install`.
3. Sao chép `.env.example` thành `.env`.
4. Điền `DISCORD_TOKEN` vào `.env`.
5. Bật **Message Content Intent** trong Discord Developer Portal.
6. Mời bot vào server với các quyền cần thiết.
7. Chạy `npm start`.

## Lệnh hiện có
- `arizu.help`
- `arizu.ping`
- `arizu.botinfo`
- `arizu.volume`
- `arizu.play`
- `arizu.pause`
- `arizu.resume`
- `arizu.skip`
- `arizu.stop`
- `arizu.queue`
- `arizu.nowplaying`
- `arizu.remove`
- `arizu.clearqueue`
- `arizu.loop`
- `arizu.join`
- `arizu.leave`
- `arizu.play-audio`
- `arizu.afk` (bản khung)
- `arizu.maafk` (bản khung)
- `arizu.timeout @thành_viên số_phút`
- `arizu.untimeout @thành_viên`

## Bảo mật
- Không gửi Bot Token cho người khác.
- Không tải file `.env` lên GitHub.
- Chỉ lưu token trong Environment Variables của Render khi triển khai.
- Bật Message Content Intent trong Developer Portal.
- Chỉ cấp quyền Discord mà bot thực sự cần.

## Lưu ý về tính năng
Bộ mã hỗ trợ phát nhạc, hàng đợi, lặp, tạm dừng, bỏ qua và điều khiển âm lượng qua Lavalink. Lưu mã AFK theo từng server và PostgreSQL chưa được tích hợp trong bản này.
