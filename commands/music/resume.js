const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "resume",
  category: "Âm nhạc",
  description: "Tiếp tục bài đang tạm dừng.",

  async execute(message) {
    if (!music.getQueue(message.guild.id).current) {
      return message.reply({
        embeds: [iceEmbed("❄️ ARIZU • RESUME", "Hiện không có bài hát nào đang phát.")]
      });
    }

    try {
      await music.resume(message.guild.id);
      await message.reply({
        embeds: [iceEmbed("❄️ ARIZU • RESUME", "Đã tiếp tục trình phát.")]
      });
    } catch (error) {
      await message.reply({
        embeds: [iceEmbed("❄️ ARIZU • RESUME", `Không thể tiếp tục: ${error.message}`)]
      });
    }
  }
};
