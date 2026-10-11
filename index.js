require("dotenv").config();

const { readBotSessions } = require("./src/bot/readBotSessions");
const { readLavalinkConfig } = require("./src/config");
const { createBot } = require("./src/botFactory");

async function main() {
  let sessions;

  try {
    sessions = readBotSessions();
    const lavalinkConfig = readLavalinkConfig();

    console.log(`Đã đọc cấu hình ${sessions.length} bot.`);
    console.log("Đã đọc cấu hình Lavalink.");

    const bots = sessions.map(session => ({
      session,
      instance: createBot(session, lavalinkConfig)
    }));

    const results = await Promise.allSettled(
      bots.map(async ({ session, instance }) => {
        console.log(`[${session.name}] Đang đăng ký lệnh...`);

        await instance.registerCommands();

        console.log(`[${session.name}] Đang đăng nhập Discord...`);

        await instance.start();
      })
    );

    let successCount = 0;

    results.forEach((result, index) => {
      const name = bots[index].session.name;

      if (result.status === "fulfilled") {
        successCount++;
        console.log(`[${name}] Đã đăng nhập thành công.`);
      } else {
        console.error(
          `[${name}] Khởi động thất bại:`,
          result.reason?.message || result.reason
        );
      }
    });

    console.log(`Kết quả: ${successCount}/${bots.length} bot đăng nhập thành công.`);

    if (successCount === 0) {
      throw new Error(
        "Không bot nào đăng nhập thành công. Hãy kiểm tra log phía trên."
      );
    }
  } catch (error) {
    console.error("LỖI KHỞI ĐỘNG:", error.message);
    process.exitCode = 1;
  }
}

main();
