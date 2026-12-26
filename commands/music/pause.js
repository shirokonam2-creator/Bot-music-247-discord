const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "pause",
  category: "Âm nhạc",
  description: "Tạm dừng bài đang phát.",

  async execute(message) {
    if (!music.getQueue(message.guild.id).current) {
      return message.reply({
        embeds: [iceEmbed("❄️ ARIZU • PAUSE", "Hiện không có bài hát nào đang phát.")]
      });
    }

    try {
      await music.pause(message.guild.id);
      await message.reply({
        embeds: [iceEmbed("❄️ ARIZU • PAUSE", "Đã tạm dừng trình phát.")]
      });
    } catch (error) {
      await message.reply({
        embeds: [iceEmbed("❄️ ARIZU • PAUSE", `Không thể tạm dừng: ${error.message}`)]
      });
    }
  }
};
