const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "nowplaying",
  category: "Âm nhạc",
  description: "Hiển thị bài hát đang phát.",

  async execute(message) {
    const queue = music.getQueue(message.guild.id);

    if (!queue.current) {
      return message.reply({
        embeds: [iceEmbed("❄️ ARIZU • NOW PLAYING", "Hiện không có bài hát nào đang phát.")]
      });
    }

    const embed = iceEmbed(
      "❄️ ARIZU • NOW PLAYING",
      [
        `🎵 **${queue.current.title}**`,
        `🔊 Âm lượng: **${queue.volume}%**`,
        `🎧 Hiệu ứng: **${queue.effect}**`,
        `🔁 Lặp: **${queue.repeat}**`
      ].join("\n")
    );

    if (queue.current.thumbnail) {
      embed.setThumbnail(queue.current.thumbnail);
    }

    await message.reply({ embeds: [embed] });
  }
};
