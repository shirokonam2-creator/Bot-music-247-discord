
const audio = require("../../utils/audioManager");

module.exports = {
  name: "play-audio",
  category: "voice",
  description: "Phát file hoặc link âm thanh qua Lavalink.",

  async execute(message, args) {
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel) {
      return message.reply("❄️ Bạn cần vào phòng thoại trước!");
    }

    if (!args.length) {
      return message.reply(
        "❄️ Cách sử dụng:\n" +
        "`arizu.play-audio ten-file.mp3`\n" +
        "`arizu.play-audio https://example.com/music.mp3`"
      );
    }

    const permissions = voiceChannel.permissionsFor(
      message.guild.members.me
    );

    if (!permissions?.has(["Connect", "Speak"])) {
      return message.reply(
        "❄️ Bot cần quyền Connect và Speak!"
      );
    }

    const input = args[0];

    try {
      let result;

      if (/^https?:\/\//i.test(input)) {
        result = await audio.playUrl(
          message.guild,
          voiceChannel,
          input,
          message.channel,
          message.author
        );
      } else {
        result = await audio.playFile(
          message.guild,
          voiceChannel,
          input,
          message.channel,
          message.author
        );
      }

      return message.reply({
        content:
          `🔊 **ARIZU • AUDIO**\n` +
          `🎵 ${result.title}\n` +
          `📋 Đã thêm vào hàng đợi Lavalink.`
      });

    } catch (error) {
      console.error("ARIZU PLAY AUDIO ERROR:", error);

      return message.reply(
        `❄️ Không thể thêm âm thanh: ${error.message}`
      );
    }
  }
};
