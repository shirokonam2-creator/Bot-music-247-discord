const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "loop",
  category: "Âm nhạc",
  description: "Chuyển chế độ lặp: off, song hoặc queue.",

  async execute(message, args) {
    const queue = music.getQueue(message.guild.id);
    const input = args[0]?.toLowerCase();
    let mode;

    if (!input) {
      mode = queue.repeat === "off" ? "song" : "off";
    } else if (input === "toggle") {
      mode = queue.repeat === "off" ? "song" : "off";
    } else {
      mode = input;
    }

    try {
      mode = await music.setRepeat(message.guild.id, mode);
    } catch (error) {
      return message.reply({
        embeds: [
          iceEmbed(
            "❄️ ARIZU • LOOP",
            "Cách dùng: `arizu.loop off|song|queue`\nHoặc `arizu.loop` để bật/tắt lặp bài."
          )
        ]
      });
    }

    const labels = {
      off: "Tắt",
      song: "Lặp một bài",
      queue: "Lặp toàn bộ hàng đợi"
    };

    await message.reply({
      embeds: [
        iceEmbed("❄️ ARIZU • LOOP", `Chế độ lặp: **${labels[mode]}**`)
      ]
    });
  }
};
