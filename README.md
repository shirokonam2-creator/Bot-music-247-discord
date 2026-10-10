# Arizu Music Network

Bot nhạc Discord bằng Discord.js + Riffy + Lavalink v4. Hướng dẫn này dành cho GitHub + Railway, thao tác trên điện thoại Android.

# Noxyr Clone

A custom multi-bot Discord music system built with
Node.js, discord.js, Riffy and Lavalink.

## Requirements

- Node.js 20 or newer
- Discord bot applications
- A running Lavalink v4 server
- Railway and GitHub accounts

## Setup

1. Copy `.env.example` values into Railway Variables.
2. Configure BOT_TOKENS with each bot's name, token and clientId.
3. Configure LAVALINK_HOST, LAVALINK_PORT and LAVALINK_PASSWORD.
4. Set GUILD_ID to a test server ID for faster command registration.
5. Deploy the repository on Railway.

## Commands

- /join
- /play query
- /pause
- /resume
- /skip
- /stop
- /queue
- /volume level

## Security

Never commit real bot tokens or Lavalink passwords.

This is an independently written project. It is not the
official Noxyr source code.

## Quan trọng về nhiều bot/phòng thoại

Một tài khoản bot Discord chỉ kết nối được một phòng thoại trong cùng một server tại một thời điểm. Muốn nhiều phòng thoại trong cùng server phát độc lập, hãy tạo bot Discord riêng cho từng phiên và deploy mỗi bot thành một Railway service riêng, dùng chung mã nguồn nhưng mỗi service có `DISCORD_TOKEN`, `CLIENT_ID` và có thể `LAVALINK_NAME` riêng. Mỗi bot vẫn phải được mời vào server với quyền phù hợp. Nhiều server khác nhau có thể dùng chung một bot, mỗi server có player riêng.

## Bước 1 — Tạo bot Discord

1. Mở https://discord.com/developers/applications
2. Tạo Application, đặt tên `Arizu Music`.
3. Vào mục Bot, tạo bot và sao chép token. Không gửi token cho người khác, không dán vào GitHub.
4. Vào OAuth2 > URL Generator.
5. Chọn scopes `bot` và `applications.commands`.
6. Chọn quyền tối thiểu: View Channels, Send Messages, Embed Links, Connect, Speak, Read Message History.
7. Mở URL mời bot và thêm bot vào server bạn quản lý.
8. Ghi lại Application ID (CLIENT_ID) và ID server thử nghiệm (GUILD_ID).

## Bước 2 — Tạo Lavalink

Bot cần một Lavalink v4 đang chạy. Tạo dịch vụ Lavalink riêng trên Railway hoặc dùng node Lavalink mà bạn có quyền sử dụng. Trong Lavalink service, cần biết hostname có thể truy cập từ bot service, cổng nội bộ, password và có TLS hay không.

Không dùng `localhost` nếu Lavalink chạy trong một Railway service khác. Dùng hostname nội bộ Railway nếu hai service ở cùng project/network, và cổng mà Lavalink thực sự lắng nghe. Nếu dùng public TCP proxy thì phải dùng đúng host/cổng proxy. Đặt password mạnh và giống nhau ở cả hai service.

## Bước 3 — Đưa mã nguồn lên GitHub bằng điện thoại

1. Tạo repository mới tên `ArizuMusicNetwork`.
2. Tải ZIP này về, giải nén bằng ứng dụng quản lý tệp.
3. Tải các tệp và thư mục bên trong lên repository, giữ nguyên cấu trúc.
4. Không tạo hoặc tải tệp `.env` có token thật. `.env.example` chỉ là mẫu.

## Bước 4 — Deploy lên Railway

1. Mở https://railway.com/ và đăng nhập bằng GitHub.
2. Tạo Project → Deploy from GitHub Repo → chọn `ArizuMusicNetwork`.
3. Vào service bot → Variables, thêm:
   - `DISCORD_TOKEN` = token của bot
   - `CLIENT_ID` = Application ID
   - `GUILD_ID` = ID server thử nghiệm (nên đặt lúc đầu)
   - `LAVALINK_HOST` = hostname Lavalink
   - `LAVALINK_PORT` = cổng Lavalink thực sự
   - `LAVALINK_PASSWORD` = password Lavalink
   - `LAVALINK_SECURE` = `true` nếu kết nối TLS, ngược lại `false`
   - `LAVALINK_NAME` = `RailwayLavalink`
   - `SEARCH_PLATFORM` = `ytmsearch`
   - `BOT_OWNER_ID` = ID Discord của bạn (không bắt buộc)
4. Đặt Start Command là `npm start` nếu Railway không tự nhận.
5. Deploy và xem Deploy Logs. Phải thấy đăng nhập Discord thành công và Lavalink kết nối thành công.

## Bước 5 — Đăng ký slash commands

Trong Railway, mở service bot → Settings/Deploy configuration. Tạo một lần chạy lệnh `npm run deploy-commands`, hoặc tạm đổi Start Command thành lệnh này để chạy một lần rồi đổi lại `npm start` và redeploy. Nếu Railway UI của bạn không có chức năng chạy lệnh một lần, có thể dùng service tạm thời cùng repo và cùng variables. Khi `GUILD_ID` được đặt, lệnh xuất hiện nhanh hơn trong server thử nghiệm.

Khi đã kiểm tra xong, có thể xóa `GUILD_ID` và chạy `npm run deploy-commands` lại để đăng ký lệnh toàn cục.

## Bước 6 — Dùng bot

- Vào một phòng thoại.
- Gõ `/play` và nhập tên bài hoặc URL.
- Gõ `/panel` để gửi bảng điều khiển.
- `/pause`, `/resume`, `/skip`, `/stop`, `/queue`, `/volume`.
- `/admin status`, `/admin clearqueue`, `/admin disconnect`.

## Thêm bot thứ hai

1. Tạo Application/Bot Discord thứ hai.
2. Mời bot thứ hai vào cùng server.
3. Tạo một Railway service nữa từ cùng repository.
4. Đặt `DISCORD_TOKEN`, `CLIENT_ID`, `BOT_OWNER_ID` của bot thứ hai.
5. Dùng `LAVALINK_NAME` khác nếu cần phân biệt logs.
6. Chạy `npm run deploy-commands` cho bot thứ hai.

## Ghi chú

- Bản này là nền tảng khởi đầu, không phải cam kết tương đương hoàn toàn Noxyr.
- Phát YouTube có thể thay đổi theo chính sách, extractor và cấu hình Lavalink; không thể bảo đảm mọi URL luôn phát được.
- Railway có thể tính phí và dịch vụ có thể dừng nếu hết hạn mức/tài nguyên. “24/7” phụ thuộc trạng thái dịch vụ và Lavalink.
- Cấu hình tệp cục bộ không được dùng để lưu bí mật. Bản khởi đầu chưa có cơ sở dữ liệu lâu dài cho cấu hình tuỳ chỉnh.
- Không commit token, mật khẩu Lavalink hoặc tệp `.env` lên GitHub.
