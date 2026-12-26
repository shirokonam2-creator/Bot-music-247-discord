const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "remove",
  category: "Âm nhạc",
  description: "Xóa một bài trong hàng đợi theo vị trí.",

  async execute(message, args) {
    const position = Number(args[0]);
    const queue = music.getQueue(message.guild.id);

    if (!Number.isInteger(position) || position < 1) {
      return message.reply({
        embeds: [iceEmbed("❄️ ARIZU • REMOVE", "Cách dùng: `arizu.remove <vị_trí>`")]
      });
    }

    if (position > queue.songs.length) {
      return message.reply({
        embeds: [iceEmbed("❄️ ARIZU • REMOVE", "Vị trí nằm ngoài hàng đợi.")]
      });
    }

    const [removed] = queue.songs.splice(position - 1, 1);

    await message.reply({
      embeds: [
        iceEmbed("❄️ ARIZU • REMOVE", `Đã xóa **${removed.title}** khỏi hàng đợi.`)
      ]
    });
  }
};
