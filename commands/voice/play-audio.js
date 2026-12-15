
const music = require("../../utils/musicManager");

module.exports = {
  name: "play-audio",
  category: "voice",
  description: "Thêm file âm thanh vào hàng đợi nhạc.",

  async execute(message, args, client) {
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel) {
      return message.reply(
        "❄️ Bạn cần vào phòng thoại trước!"
      );
    }

    if (!args.length) {
      return message.reply(
        "❄️ Cách sử dụng:\n" +
        "`arizu.play-audio ten-file.mp3`\n\n" +
        "File phải nằm trong `assets/audio/`."
      );
    }

    const permissions = voiceChannel.permissionsFor(client.user);

    if (!permissions?.has(["Connect", "Speak"])) {
      return message.reply(
        "❄️ Bot cần quyền Connect và Speak!"
      );
    }

    try {
      const result = await music.addAudio(
        message.guild,
        voiceChannel,
        args[0],
        message.channel
      );

      const queue = music.getQueue(message.guild.id);

      const position = queue.current === result
        ? "▶️ Đang phát"
        : `📋 Vị trí chờ: ${queue.songs.indexOf(result) + 1}`;

      return message.reply(
        `❄️ **ARIZU • AUDIO PLAYER**\n\n` +
        `🔊 ${result.title}\n` +
        `${position}`
      );

    } catch (error) {
      console.error("ARIZU AUDIO ERROR:", error);

      return message.reply(
        `❄️ Không thể thêm âm thanh: ${error.message}`
      );
    }
  }
};
