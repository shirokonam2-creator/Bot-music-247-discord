const fs = require("node:fs");
const path = require("node:path");

function readBotSessions() {
  // Đọc bot.json ở thư mục gốc của dự án
  const filePath = path.join(
    __dirname,
    "..",
    "bot.json"
  );

  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Không tìm thấy file bot.json tại: ${filePath}`
    );
  }

  let config;

  try {
    config = JSON.parse(
      fs.readFileSync(filePath, "utf8")
    );
  } catch (error) {
    throw new Error(
      `Không thể đọc bot.json: ${error.message}`
    );
  }

  if (!config || !Array.isArray(config.bots)) {
    throw new Error(
      'bot.json phải có cấu trúc { "bots": [...] }.'
    );
  }

  if (config.bots.length === 0) {
    throw new Error(
      "Danh sách bot trong bot.json đang trống."
    );
  }

  const maxBotSessions = Number(
    process.env.MAX_BOT_SESSIONS ||
    config.settings?.maxBotSessions ||
    6
  );

  if (
    !Number.isInteger(maxBotSessions) ||
    maxBotSessions < 1
  ) {
    throw new Error(
      "MAX_BOT_SESSIONS phải là số nguyên dương."
    );
  }

  if (config.bots.length > maxBotSessions) {
    throw new Error(
      `Có ${config.bots.length} bot nhưng giới hạn là ${maxBotSessions}.`
    );
  }

  const usedClientIds = new Set();

  return config.bots.map((bot, index) => {
    if (!bot || typeof bot !== "object") {
      throw new Error(
        `Cấu hình bot thứ ${index + 1} không hợp lệ.`
      );
    }

    const name = String(bot.name || "").trim();
    const clientId = String(bot.clientId || "").trim();
    const ownerId = String(bot.ownerId || "").trim();
    const guildId = String(
      bot.guildId || process.env.GUILD_ID || ""
    ).trim();

    // Khuyến nghị lưu token trong Railway Variables.
    // tokenEnv là tên biến môi trường chứa token.
    const token = String(
      bot.tokenEnv
        ? process.env[bot.tokenEnv] || ""
        : bot.token || ""
    ).trim();

    if (!name) {
      throw new Error(
        `Bot thứ ${index + 1} chưa có name.`
      );
    }

    if (!token) {
      throw new Error(
        `${name}: thiếu token. Hãy cấu hình token hoặc tokenEnv trong bot.json.`
      );
    }

    if (!/^\d{17,20}$/.test(clientId)) {
      throw new Error(
        `${name}: clientId không hợp lệ.`
      );
    }

    if (!/^\d{17,20}$/.test(ownerId)) {
      throw new Error(
        `${name}: ownerId không hợp lệ.`
      );
    }

    if (!/^\d{17,20}$/.test(guildId)) {
      throw new Error(
        `${name}: guildId không hợp lệ.`
      );
    }

    if (usedClientIds.has(clientId)) {
      throw new Error(
        `${name}: clientId bị trùng với bot khác.`
      );
    }

    usedClientIds.add(clientId);

    return {
      ...bot,
      name,
      token,
      clientId,
      ownerId,
      guildId
    };
  });
}

module.exports = {
  readBotSessions
};
