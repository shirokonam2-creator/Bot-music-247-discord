
module.exports = {
  name: "leave",
  category: "voice",
  description: "Dừng phát nhạc và rời phòng thoại.",

  async execute(message, args, client) {
    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel) {
      return message.reply(
        "❄️ Bạn cần vào phòng thoại trước!"
      );
    }

    const player = client.lavalink?.getPlayer(
      message.guild.id
    );

    if (!player) {
      return message.reply(
        "❄️ ARIZU hiện không kết nối phòng thoại nào!"
      );
    }

    if (
      player.voiceChannelId &&
      player.voiceChannelId !== voiceChannel.id
    ) {
      return message.reply(
        "❄️ Bạn cần ở cùng phòng thoại với ARIZU!"
      );
    }

    try {
      await player.destroy("ARIZU leave command");

      return message.reply({
        content:
          "❄️ **ARIZU AUDIO SYSTEM**\n\n" +
          "⏹️ Đã dừng phát nhạc và Audio.\n" +
          "🗑️ Đã xóa Player và hàng đợi.\n" +
          "🔌 Đã rời phòng thoại."
      });

    } catch (error) {
      console.error("ARIZU LEAVE ERROR:", error);

      return message.reply(
        `❄️ Không thể rời phòng thoại: \`${error.message}\``
      );
    }
  }
};

