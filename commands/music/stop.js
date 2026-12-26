const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "stop",
  category: "Âm nhạc",
  description: "Dừng phát nhạc và xóa hàng đợi.",

  async execute(message) {
    const queue = music.getQueue(message.guild.id);
    const hadQueue = Boolean(queue.current || queue.songs.length);

    try {
      await music.leave(message.guild.id);
    } catch (error) {
      return message.reply({
        embeds: [iceEmbed("❄️ ARIZU • STOP", `Không thể dừng phát: ${error.message}`)]
      });
    }

    await message.reply({
      embeds: [
        iceEmbed(
          "❄️ ARIZU • STOP",
          hadQueue
            ? "Đã dừng phát nhạc và xóa hàng đợi."
            : "Trình phát nhạc không đang hoạt động."
        )
      ]
    });
  }
};
