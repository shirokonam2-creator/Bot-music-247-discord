require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

function readBotSessions() {
  const filePath = path.join(
    __dirname,
    "bot",
    "bot.json"
  );

  if (!fs.existsSync(filePath)) {
    throw new Error("Không tìm thấy src/bot/bot.json");
  }

  const config = JSON.parse(
    fs.readFileSync(filePath, "utf8")
  );

  if (!Array.isArray(config.bots) || config.bots.length === 0) {
    throw new Error('bot.json phải có mảng "bots".');
  }

  const max = Number(
    process.env.MAX_BOT_SESSIONS ||
    config.settings?.maxBotSessions ||
    10
  );

  if (config.bots.length > max) {
    throw new Error(`Số bot vượt giới hạn ${max}.`);
  }

  const ids = new Set();

  return config.bots.map((bot, index) => {
    const token =
      bot.token ||
      (bot.tokenEnv ? process.env[bot.tokenEnv] : "");

    if (
      !bot.name ||
      !token ||
      !/^\d{17,20}$/.test(String(bot.clientId || "")) ||
      !/^\d{17,20}$/.test(String(bot.ownerId || "")) ||
      !/^\d{17,20}$/.test(String(bot.guildId || ""))
    ) {
      throw new Error(
        `Bot thứ ${index + 1} thiếu hoặc sai cấu hình.`
      );
    }

    if (ids.has(bot.clientId)) {
      throw new Error(`clientId bị trùng: ${bot.clientId}`);
    }

    ids.add(bot.clientId);

    return {
      ...bot,
      token: token.trim()
    };
  });
}

function readLavalinkConfig() {
  const host = process.env.LAVALINK_HOST;
  const password = process.env.LAVALINK_PASSWORD;
  const port = Number(process.env.LAVALINK_PORT || 2333);

  if (!host || !password) {
    throw new Error(
      "Railway thiếu LAVALINK_HOST hoặc LAVALINK_PASSWORD."
    );
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("LAVALINK_PORT không hợp lệ.");
  }

  return {
    host,
    password,
    port,
    secure: process.env.LAVALINK_SECURE === "true",
    name: process.env.LAVALINK_NAME || "Main",
    searchPlatform: process.env.SEARCH_PLATFORM || "ytmsearch"
  };
}

module.exports = {
  readBotSessions,
  readLavalinkConfig
};
