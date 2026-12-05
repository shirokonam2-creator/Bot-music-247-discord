const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "maafk",
  category: "AFK",
  description: "Thiết lập mã AFK cho máy chủ (bản khung).",
  async execute(message) {
    if (!message.member.permissions.has("Administrator")) {
      return message.reply({ embeds: [iceEmbed("⛔ KHÔNG ĐỦ QUYỀN", "Chỉ quản trị viên máy chủ mới được thiết lập mã AFK.")] });
    }
    await message.reply({
      embeds: [iceEmbed("🔐 ARIZU • AFK SETUP", "Module lưu và đổi mã AFK an toàn sẽ được kết nối với PostgreSQL ở bước tiếp theo. Không gửi mã bí mật trong kênh công khai.")]
    });
  }
};
