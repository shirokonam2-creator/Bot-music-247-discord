require("dotenv").config();

const { readBotSessions } = require("./src/bot/readBotSessions");
const { readLavalinkConfig } = require("./src/config");
const { createBot } = require("./src/botFactory");

async function main() {
  try {
    // Đọc danh sách bot từ bot.json thông qua readBotSessions.js
    const botSessions = readBotSessions();

    // Đọc cấu hình Lavalink riêng từ Railway Variables
    const lavalinkConfig = readLavalinkConfig();

    console.log(`Đã đọc ${botSessions.length} cấu hình bot.`);
    console.log("Đã đọc cấu hình Lavalink.");

    const runningBots = [];

    for (const session of botSessions) {
      console.log(`Đang khởi động bot: ${session.name}`);

      try {
        const bot = createBot(session, lavalinkConfig);
        runningBots.push(bot);
      } catch (error) {
        console.error(
          `Không thể khởi tạo bot ${session.name}:`,
          error.message
        );
      }
    }

    if (runningBots.length === 0) {
      throw new Error(
        "Không có bot nào được khởi tạo. Hãy kiểm tra src/botFactory.js."
      );
    }

    await Promise.all(
      runningBots.map(async (bot) => {
        try {
          await bot.login(bot.token);
        } catch (error) {
          console.error(
            `Đăng nhập bot thất bại (${bot.user?.tag || "chưa xác định"}):`,
            error.message
          );
        }
      })
    );

    console.log("Đã hoàn tất quá trình khởi chạy các bot.");
  } catch (error) {
    console.error("LỖI KHỞI ĐỘNG:", error.message);
    process.exitCode = 1;
  }
}

main();
