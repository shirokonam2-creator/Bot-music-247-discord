
const {
  readBotSessions,
  readLavalinkConfig
} = require("./src/config");

const { createBot } = require("./src/botFactory");

async function main() {
  const sessions = readBotSessions();
  const lavalinkConfig = readLavalinkConfig();
  const bots = [];

  console.log(`Đang khởi động ${sessions.length} bot...`);

  for (const config of sessions) {
    const bot = createBot(config, lavalinkConfig);
    bots.push({ config, bot });
  }

  // Đăng ký lệnh cho từng ứng dụng bot.
  for (const { config, bot } of bots) {
    try {
      await bot.registerCommands();
    } catch (error) {
      console.error(
        `[${config.name}] Không đăng ký được lệnh:`,
        error.message
      );

      throw error;
    }
  }

  // Đăng nhập từng bot độc lập.
  const results = await Promise.allSettled(
    bots.map(async ({ config, bot }) => {
      await bot.start();
      console.log(`[${config.name}] Đã gửi yêu cầu đăng nhập.`);
    })
  );

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(
        `[${sessions[index].name}] Đăng nhập thất bại:`,
        result.reason?.message || result.reason
      );
    }
  });
}

main().catch(error => {
  console.error("Không thể khởi động hệ thống:", error);
  process.exitCode = 1;
});
