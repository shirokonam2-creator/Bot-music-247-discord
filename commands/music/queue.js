const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "queue",
  category: "Âm nhạc",
  description: "Hiển thị bài đang phát và hàng đợi.",

  async execute(message) {
    const queue = music.getQueue(message.guild.id);

    if (!queue.current && !queue.songs.length) {
      return message.reply({
        embeds: [iceEmbed("❄️ ARIZU • QUEUE", "Hàng đợi đang trống.")]
      });
    }

    const lines = [];

    if (queue.current) {
      lines.push(`**Đang phát:** ${queue.current.title}`);
    }

    if (queue.songs.length) {
      lines.push("", "**Hàng đợi:**");
      queue.songs.slice(0, 15).forEach((song, index) => {
        lines.push(`${index + 1}. ${song.title}`);
      });

      if (queue.songs.length > 15) {
        lines.push(`... và ${queue.songs.length - 15} bài khác`);
      }
    }

    await message.reply({
      embeds: [
        iceEmbed("❄️ ARIZU • QUEUE", lines.join("\n"))
          .setFooter({ text: `ARIZU ICE • ${queue.songs.length} bài trong hàng đợi` })
      ]
    });
  }
};
