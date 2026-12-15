
const audio = require("../../utils/audioManager");

module.exports = {
  name: "play-audio",
  category: "voice",
  description: "Phát file âm thanh có sẵn.",

  async execute(message, args) {
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel) {
      return message.reply(
        "❄️ Bạn cần vào phòng thoại trước."
      );
    }

    if (!args.length) {
      return message.reply(
        "Cách dùng: arizu.play-audio ten-file.mp3\n" +
        "File phải nằm trong assets/audio/"
      );
    }

    const permissions =
      voiceChannel.permissionsFor(message.guild.members.me);

    if (!permissions?.has(["Connect", "Speak"])) {
      return message.reply(
        "❄️ Bot cần quyền Connect và Speak."
      );
    }

    try {
      const result = await audio.playFile(
        message.guild,
        voiceChannel,
        args[0],
        message.channel
      );

      return message.reply(
        `🔊 ARIZU đang phát **${result.fileName}**.`
      );
    } catch (error) {
      console.error("ARIZU AUDIO ERROR:", error);

      return message.reply(
        `❄️ Không phát được âm thanh: ${error.message}`
      );
    }
  }
};

