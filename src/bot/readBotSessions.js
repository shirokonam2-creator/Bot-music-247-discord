
const fs = require("node:fs");
const path = require("node:path");

const BOT_CONFIG_PATH = path.join(__dirname, "bot.json");

function readBotSessions() {
  if (!fs.existsSync(BOT_CONFIG_PATH)) {
    throw new Error(
      `Không tìm thấy file cấu hình: ${BOT_CONFIG_PATH}`
    );
  }

  let config;

  try {
    config = JSON.parse(
      fs.readFileSync(BOT_CONFIG_PATH, "utf8")
    );
  } catch (error) {
    throw new Error(
      `Không thể đọc bot.json: ${error.message}`
    );
  }

  if (!config || !Array.isArray(config.bots)) {
    throw new Error(
      'bot.json phải có cấu trúc {"bots": [...]}'
    );
  }

  if (config.bots.length === 0) {
    throw new Error("Chưa cấu hình bot nào trong bot.json.");
  }

  const maxSessions = Number(
    process.env.MAX_BOT_SESSIONS ||
    config.settings?.maxBotSessions ||
    10
  );

  if (config.bots.length > maxSessions) {
    throw new Error(
      `Có ${config.bots.length} bot nhưng giới hạn là ${maxSessions}.`
    );
  }

  const seenIds = new Set();

  return config.bots.map((bot, index) => {
    const number = index + 1;

    for (const key of [
      "name",
      "token",
      "clientId",
      "guildId",
      "ownerId"
    ]) {
      if (
        typeof bot[key] !== "string" ||
        bot[key].trim() === ""
      ) {
        throw new Error(
          `Bot số ${number} thiếu trường ${key}.`
        );
      }
    }

    if (seenIds.has(bot.clientId)) {
      throw new Error(
        `ID bot bị trùng: ${bot.clientId}`
      );
    }

    seenIds.add(bot.clientId);

    return {
      ...bot,
      name: bot.name.trim(),
      token: bot.token.trim(),
      clientId: bot.clientId.trim(),
      guildId: bot.guildId.trim(),
      ownerId: bot.ownerId.trim()
    };
  });
}

module.exports = { readBotSessions };
