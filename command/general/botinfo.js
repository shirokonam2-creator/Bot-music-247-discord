const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "botinfo",
  description: "Xem thông tin Arizu Bot.",
  async execute(message, args, client) {
    const embed = iceEmbed("🤖 ARIZU BOT • INFORMATION",
      `**Tên:** ${client.user.tag}\n**Máy chủ:** ${client.guilds.cache.size}\n**Người dùng (cache):** ${client.users.cache.size}\n**Prefix:** \`${client.prefix}\`\n**Discord.js:** v14`);
    await message.reply({ embeds: [embed] });
  }
};
