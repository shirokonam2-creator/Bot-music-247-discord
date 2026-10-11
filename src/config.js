require("dotenv").config();

function readLavalinkConfig() {
  const host = process.env.LAVALINK_HOST;
  const port = Number(process.env.LAVALINK_PORT || 2333);
  const password = process.env.LAVALINK_PASSWORD;

  const secure =
    String(process.env.LAVALINK_SECURE || "false")
      .toLowerCase() === "true";

  const name = process.env.LAVALINK_NAME || "Main";

  const searchPlatform =
    process.env.SEARCH_PLATFORM || "ytmsearch";

  if (!host) {
    throw new Error(
      "Thiếu LAVALINK_HOST trong Railway Variables."
    );
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      "LAVALINK_PORT phải là số từ 1 đến 65535."
    );
  }

  if (!password) {
    throw new Error(
      "Thiếu LAVALINK_PASSWORD trong Railway Variables."
    );
  }

  return {
    host,
    port,
    password,
    secure,
    name,
    searchPlatform
  };
}

module.exports = {
  readLavalinkConfig
};
