const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "timeout",
  category: "Quản trị",
  description: "Tạm hạn chế một thành viên (bản cơ bản).",
  async execute(message, args) {
    if (!message.member.permissions.has("ModerateMembers")) {
      return message.reply({ embeds: [iceEmbed("⛔ KHÔNG ĐỦ QUYỀN", "Bạn cần quyền Timeout Members.")] });
    }
    const member = message.mentions.members.first();
    const minutes = Number(args[1]);
    if (!member || !Number.isInteger(minutes) || minutes < 1 || minutes > 10080) {
      return message.reply({ embeds: [iceEmbed("ℹ️ CÁCH DÙNG", "`arizu.timeout @thành_viên số_phút`\nTối đa 7 ngày.")] });
    }
    if (!member.moderatable) {
      return message.reply({ embeds: [iceEmbed("❌ KHÔNG THỂ THAO TÁC", "Bot không có đủ quyền hoặc vai trò bot thấp hơn thành viên này.")] });
    }
    await member.timeout(minutes * 60 * 1000, `Timeout bởi ${message.author.tag}`);
    await message.reply({ embeds: [iceEmbed("✅ TIMEOUT THÀNH CÔNG", `Đã timeout ${member} trong ${minutes} phút.`)] });
  }
};
