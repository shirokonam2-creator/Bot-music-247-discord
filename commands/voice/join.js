
const music = require("../../utils/musicManager");

module.exports = {
  name: "join",
  category: "voice",
  description: "Cho bot tham gia phòng thoại.",

  async execute(message, args, client) {
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel) {
      return message.reply(
        "❄️ Bạn cần vào phòng thoại trước."
      );
    }

    const permissions =
      voiceChannel.permissionsFor(client.user);

    if (!permissions?.has(["Connect", "Speak"])) {
      return message.reply(
        "❄️ Bot cần quyền Connect và Speak."
      );
    }

    try {
      await music.connect(message.guild, voiceChannel);

      return message.reply(
        `❄️ **ARIZU • VOICE**\n` +
        `Đã tham gia phòng thoại **${voiceChannel.name}**!\n` +
        `🎧 Music Player đã sẵn sàng.`
      );

    } catch (error) {
      console.error("ARIZU JOIN ERROR:", error);

      return message.reply(
        `❄️ Không thể vào phòng thoại: ${error.message}`
      );
    }
  }
};
