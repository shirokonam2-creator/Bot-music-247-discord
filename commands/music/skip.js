const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "skip",
  category: "Âm nhạc",
  description: "Bỏ qua bài đang phát.",

  async execute(message) {
    const queue = music.getQueue(message.guild.id);

    if (!queue.current) {
      return message.reply({
        embeds: [iceEmbed("❄️ ARIZU • SKIP", "Hiện không có bài hát nào đang phát.")]
      });
    }

    const skippedTitle = queue.current.title;

    try {
      await music.skip(message.guild.id);
      await message.reply({
        embeds: [iceEmbed("❄️ ARIZU • SKIP", `Đã bỏ qua **${skippedTitle}**.`)]
      });
    } catch (error) {
      await message.reply({
        embeds: [iceEmbed("❄️ ARIZU • SKIP", `Không thể bỏ qua: ${error.message}`)]
      });
    }
  }
};
