
const music = require("../../utils/musicManager");

module.exports = {
  name: "play-audio",
  category: "voice",
  description: "Phát file âm thanh trong assets/audio.",

  async execute(message, args) {
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel) {
      return message.reply("❄️ Bạn cần vào phòng thoại trước.");
    }

    if (!args.length) {
      return message.reply(
        "Cách dùng: `arizu.play-audio ten-file.mp3`\n" +
        "File phải nằm trong `assets/audio/`."
      );
    }

    const permissions = voiceChannel.permissionsFor(
      message.guild.members.me
    );

    if (!permissions?.has(["Connect", "Speak"])) {
      return message.reply(
        "❄️ Bot cần quyền Connect và Speak."
      );
    }

    try {
      const result = await music.addAudio(
        message.guild,
        voiceChannel,
        args[0],
        message.channel
      );

      return message.reply(
        `🔊 ARIZU đã nhận **${result.title}**.`
      );

    } catch (error) {
      console.error("ARIZU AUDIO ERROR:", error);

      return message.reply(
        `❄️ Không phát được âm thanh: ${error.message}`
      );
    }
  }
};
