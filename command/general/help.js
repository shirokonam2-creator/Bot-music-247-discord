const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "help",
  description: "Hiển thị danh sách lệnh.",
  async execute(message, args, client) {
    const groups = new Map();
    for (const command of client.commands.values()) {
      const category = command.category || "Khác";
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(`\`${client.prefix}${command.name}\` — ${command.description || "Chưa có mô tả"}`);
    }

    const description = [...groups.entries()]
      .map(([category, commands]) => `**${category}**\n${commands.join("\n")}`)
      .join("\n\n");

    await message.reply({
      embeds: [iceEmbed("❄️ ARIZU • COMMANDS", description || "Chưa có lệnh nào được đăng ký.")]
    });
  }
};
