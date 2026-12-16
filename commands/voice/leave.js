
const audio = require("../../utils/audioManager");

module.exports = {
  name: "leave",
  category: "voice",
  description: "Cho bot rời khỏi phòng thoại.",

  async execute(message) {
    const sendPrivate = async (content) => {
      try {
        await message.author.send(content);
      } catch {
        await message.reply(content).catch(() => {});
      }
    };

    try {
      const botVoiceChannel =
        message.guild.members.me?.voice?.channel;

      if (!botVoiceChannel) {
        return sendPrivate(
          "❄️ ARIZU hiện không ở trong phòng thoại nào."
        );
      }

      await audio.leave(message.guild);

      return sendPrivate(
        `❄️ ARIZU đã rời phòng thoại **${botVoiceChannel.name}**.`
      );
    } catch (error) {
      console.error("ARIZU LEAVE ERROR:", error);

      return sendPrivate(
        `❄️ Không thể rời phòng thoại: ${error.message}`
      );
    }
  }
};
