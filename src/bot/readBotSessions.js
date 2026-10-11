const fs = require("node:fs");
const path = require("node:path");

function readBotSessions() {
  // Từ src/bot/ đi lên hai cấp đến thư mục gốc.
  const filePath = path.join(
    __dirname,
    "..",
    "..",
    "bot.json"
  );

  if (!fs.existsSync(filePath)) {
    throw new Error(`Không tìm thấy bot.json: ${filePath}`);
  }

  let config;

  try {
    config = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    throw new Error(`bot.json không hợp lệ: ${error.message}`);
  }

  if (!config || !Array.isArray(config.bots)) {
    throw new Error('bot.json phải chứa danh sách "bots".');
  }

  if (config.bots.length === 0) {
    throw new Error("Danh sách bot đang trống.");
  }

  const maxSessions = Number(
    process.env.MAX_BOT_SESSIONS ||
    config.settings?.maxBotSessions ||
    6
  );

  if (!Number.isInteger(maxSessions) || maxSessions < 1) {
    throw new Error("MAX_BOT_SESSIONS phải là số nguyên dương.");
  }

  if (config.bots.length > maxSessions) {
    throw new Error(
      `Có ${config.bots.length} bot, vượt giới hạn ${maxSessions}.`
    );
  }

  const usedClientIds = new Set();

  return config.bots.map((bot, index) => {
    if (!bot || typeof bot !== "object" || Array.isArray(bot)) {
      throw new Error(`Cấu hình bot số ${index + 1} không hợp lệ.`);
    }

    const name = String(bot.name || "").trim();
    const clientId = String(bot.clientId || "").trim();
    const ownerId = String(bot.ownerId || "").trim();
    const guildId = String(
      bot.guildId || process.env.GUILD_ID || ""
    ).trim();
    const tokenEnv = String(bot.tokenEnv || "").trim();
const token = String(process.env[tokenEnv] || "").trim();

if (!tokenEnv) {
  throw new Error(`${name}: thiếu tokenEnv trong bot.json.`);
}

if (!token) {
  throw new Error(
    `${name}: Railway chưa cấu hình biến ${tokenEnv}.`
  );
}

    if (!token) {
      throw new Error(
        `${name}: Railway Variables chưa có biến ${tokenEnv}.`
      );
    }

    if (!/^\d{17,20}$/.test(clientId)) {
      throw new Error(`${name}: clientId không hợp lệ.`);
    }

    if (!/^\d{17,20}$/.test(ownerId)) {
      throw new Error(`${name}: ownerId không hợp lệ.`);
    }

    if (!/^\d{17,20}$/.test(guildId)) {
      throw new Error(`${name}: guildId không hợp lệ.`);
    }

    if (usedClientIds.has(clientId)) {
      throw new Error(`${name}: clientId bị trùng.`);
    }

    usedClientIds.add(clientId);

    return {
      name,
      clientId,
      ownerId,
      guildId,
      token
    };
  });
}

module.exports = { readBotSessions };
