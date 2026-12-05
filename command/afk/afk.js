const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "afk",
  category: "AFK",
  description: "Mở hướng dẫn bật chế độ AFK.",
  async execute(message) {
    await message.reply({
      embeds: [iceEmbed("❄️ ARIZU • AFK", "Chức năng AFK sẽ được kích hoạt sau khi máy chủ đã được chủ server cấp mã AFK bằng `arizu.maafk`.\n\nModule xác thực mã và lưu cấu hình server sẽ được bổ sung ở bước tiếp theo.")]
    });
  }
};
