require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");

function readBotSessions() {
  const configPath = path.join(__dirname, "bot", "bot.json");
  let sessions;
  let fileSettings = {};

  if (fs.existsSync(configPath)) {
    let fileConfig;

    try {
      fileConfig = JSON.parse(
        fs.readFileSync(configPath, "utf8")
      );
    } catch (error) {
      throw new Error(
        `Không đọc được src/bot/bot.json: ${error.message}`
      );
    }

    if (!fileConfig || !Array.isArray(fileConfig.bots)) {
      throw new Error(
        'src/bot/bot.json phải có thuộc tính "bots" là một mảng.'
      );
    }

    sessions = fileConfig.bots;
    fileSettings = fileConfig.settings || {};
  } else {
    try {
      sessions = JSON.parse(process.env.BOT_TOKENS || "[]");
    } catch {
      throw new Error("BOT_TOKENS phải là JSON hợp lệ.");
    }
  }

  if (!Array.isArray(sessions) || sessions.length === 0) {
    throw new Error(
      "Chưa cấu hình bot trong src/bot/bot.json."
    );
  }

  const max = Number(
    process.env.MAX_BOT_SESSIONS ||
    fileSettings.maxBotSessions ||
    10
  );

  if (!Number.isInteger(max) || max < 1) {
    throw new Error(
      "MAX_BOT_SESSIONS phải là số nguyên dương."
    );
  }

  if (sessions.length > max) {
    throw new Error(
      `Có ${sessions.length} bot nhưng giới hạn là ${max}.`
    );
  }

  const seen = new Set();

  return sessions.map((bot, index) => {
    const label = bot?.name || `Bot ${index + 1}`;

    const token =
      typeof bot?.token === "string" && bot.token.trim()
        ? bot.token.trim()
        : bot?.tokenEnv
          ? process.env[bot.tokenEnv]
          : "";

    if (
      !bot ||
      typeof bot.name !== "string" ||
      !bot.name.trim() ||
      typeof token !== "string" ||
      !token.trim() ||
      typeof bot.clientId !== "string" ||
      !/^\d{17,20}$/.test(bot.clientId.trim()) ||
      typeof bot.ownerId !== "string" ||
      !/^\d{17,20}$/.test(bot.ownerId.trim()) ||
      typeof bot.guildId !== "string" ||
      !/^\d{17,20}$/.test(bot.guildId.trim())
    ) {
      throw new Error(
        `${label}: cần name, token (hoặc tokenEnv), ` +
        "clientId, ownerId và guildId hợp lệ."
      );
    }

    if (seen.has(bot.clientId.trim())) {
      throw new Error(
        `clientId bị trùng: ${bot.clientId}`
      );
    }

    seen.add(bot.clientId.trim());

    return {
      ...bot,
      name: bot.name.trim(),
      token: token.trim(),
      clientId: bot.clientId.trim(),
      ownerId: bot.ownerId.trim(),
      guildId: bot.guildId.trim()
    };
  });
}

function readLavalinkConfig() {
  const host = process.env.LAVALINK_HOST;
  const password = process.env.LAVALINK_PASSWORD;
  const port = Number(process.env.LAVALINK_PORT || 2333);

  if (!host || !password) {
    throw new Error(
      "Thiếu LAVALINK_HOST hoặc LAVALINK_PASSWORD."
    );
  }

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("LAVALINK_PORT không hợp lệ.");
  }

  return {
    host,
    password,
    port,
    secure: process.env.LAVALINK_SECURE === "true",
    name: process.env.LAVALINK_NAME || "Main",
    searchPlatform:
      process.env.SEARCH_PLATFORM || "ytmsearch"
  };
}

module.exports = {
  readBotSessions,
  readLavalinkConfig
};
