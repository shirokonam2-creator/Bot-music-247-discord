const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "clearqueue",
  category: "Âm nhạc",
  description: "Xóa toàn bộ bài trong hàng đợi.",

  async execute(message) {
    const queue = music.getQueue(message.guild.id);
    const removed = queue.songs.length;

    queue.songs = [];

    await message.reply({
      embeds: [
        iceEmbed(
          "❄️ ARIZU • QUEUE",
          removed
            ? `Đã xóa **${removed}** bài khỏi hàng đợi.`
            : "Hàng đợi hiện đang trống."
        )
      ]
    });
  }
};
