require("dotenv").config();
const { REST, Routes } = require("discord.js");
const { commands } = require("./commands");

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;

if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error("Thiếu DISCORD_TOKEN hoặc CLIENT_ID trong Railway Variables.");
  process.exit(1);
}

const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);

(async () => {
  try {
    console.log(`Đang đăng ký ${commands.length} slash commands...`);
    if (GUILD_ID) {
      await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
      console.log("Đã đăng ký lệnh cho server thử nghiệm:", GUILD_ID);
    } else {
      await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
      console.log("Đã đăng ký lệnh toàn cục. Có thể cần thời gian để hiển thị.");
    }
  } catch (error) {
    console.error("Không thể đăng ký slash commands:", error);
    process.exit(1);
  }
})();
