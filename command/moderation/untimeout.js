const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "untimeout",
  category: "Quản trị",
  description: "Gỡ timeout cho thành viên.",
  async execute(message) {
    if (!message.member.permissions.has("ModerateMembers")) {
      return message.reply({ embeds: [iceEmbed("⛔ KHÔNG ĐỦ QUYỀN", "Bạn cần quyền Timeout Members.")] });
    }
    const member = message.mentions.members.first();
    if (!member) {
      return message.reply({ embeds: [iceEmbed("ℹ️ CÁCH DÙNG", "`arizu.untimeout @thành_viên`")] });
    }
    if (!member.moderatable) {
      return message.reply({ embeds: [iceEmbed("❌ KHÔNG THỂ THAO TÁC", "Bot không có đủ quyền hoặc vai trò bot thấp hơn thành viên này.")] });
    }
    await member.timeout(null, `Gỡ timeout bởi ${message.author.tag}`);
    await message.reply({ embeds: [iceEmbed("✅ ĐÃ GỠ TIMEOUT", `Đã gỡ timeout cho ${member}.`)] });
  }
};
