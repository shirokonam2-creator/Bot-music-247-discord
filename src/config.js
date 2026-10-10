
require("dotenv").config();

function readBotSessions() {
  let sessions;

  try {
    sessions = JSON.parse(process.env.BOT_TOKENS || "[]");
  } catch {
    throw new Error("BOT_TOKENS phải là JSON hợp lệ.");
  }

  if (!Array.isArray(sessions) || sessions.length === 0) {
    throw new Error("Chưa cấu hình bot trong BOT_TOKENS.");
  }

  const max = Number(process.env.MAX_BOT_SESSIONS || 2);

  if (!Number.isInteger(max) || max < 1) {
    throw new Error("MAX_BOT_SESSIONS phải là số nguyên dương.");
  }

  if (sessions.length > max) {
    throw new Error(
      `Có ${sessions.length} bot nhưng giới hạn là ${max}.`
    );
  }

  const seen = new Set();

  for (const [index, bot] of sessions.entries()) {
    if (
      !bot ||
      typeof bot.name !== "string" ||
      typeof bot.token !== "string" ||
      typeof bot.clientId !== "string" ||
      !bot.name.trim() ||
      !bot.token.trim() ||
      !bot.clientId.trim()
    ) {
      throw new Error(
        `Cấu hình bot thứ ${index + 1} thiếu name, token hoặc clientId.`
      );
    }
    
if (
  typeof bot.ownerId !== "string" ||
  !/^\d{17,20}$/.test(bot.ownerId)
) {
  throw new Error(
    `Bot ${bot.name || index + 1} thiếu ownerId hợp lệ.`
  );
}

    if (seen.has(bot.clientId)) {
      throw new Error(
        `clientId bị trùng: ${bot.clientId}`
      );
    }

    seen.add(bot.clientId);
  }

  return sessions;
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
