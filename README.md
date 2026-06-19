# Discord YouTube Music Bot

Bot nhạc Discord đơn giản dùng **Node.js**, **discord.js**, **@discordjs/voice** và **play-dl**.


## Tính năng

- `/play` phát nhạc YouTube bằng URL hoặc từ khóa tìm kiếm
- `/queue` xem hàng chờ
- `/nowplaying` xem bài đang phát
- `/pause` tạm dừng
- `/resume` phát tiếp
- `/skip` bỏ qua bài hiện tại
- `/stop` dừng nhạc và xóa queue
- `/leave` cho bot rời voice channel

## Cài đặt

```bash
npm install
```

Tạo file `.env` dựa theo `.env.example`:

```env
TOKEN=YOUR_BOT_TOKEN_HERE
CLIENT_ID=YOUR_CLIENT_ID_HERE
GUILD_ID=YOUR_TEST_SERVER_ID_HERE
```

Deploy slash commands vào server test:

```bash
npm run deploy
```

Chạy bot:

```bash
npm start
```

## Invite bot

Trong Discord Developer Portal, tạo OAuth2 URL với scope:

- `bot`
- `applications.commands`

Bot permissions cần có:

- View Channels
- Send Messages
- Use Slash Commands
- Connect
- Speak