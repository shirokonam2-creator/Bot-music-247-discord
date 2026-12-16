
const audio = require("../../utils/audioManager");

module.exports = {
  name: "join",
  category: "voice",
  description: "Cho bot tham gia phòng thoại.",

  async execute(message) {
    const sendPrivate = async (content) => {
      try {
        await message.author.send(content);
      } catch {
        await message.reply(content).catch(() => {});
      }
    };

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel) {
      return sendPrivate("❄️ Bạn cần vào phòng thoại trước.");
    }

    const permissions =
      voiceChannel.permissionsFor(message.guild.members.me);

    if (!permissions?.has(["Connect", "Speak"])) {
      return sendPrivate(
        "❄️ Bot cần quyền Connect và Speak trong phòng thoại."
      );
    }

    try {
      await audio.join(message.guild, voiceChannel);

      return sendPrivate(
        `❄️ ARIZU đã tham gia phòng thoại **${voiceChannel.name}** thành công!`
      );
    } catch (error) {
      console.error("ARIZU JOIN ERROR:", error);

      return sendPrivate(
        `❄️ Không thể vào phòng thoại: ${error.message}`
      );
    }
  }
};
