
const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "play",
  category: "Am nhac",
  description: "Phát nhạc hoặc thêm bài hát vào danh sách.",

  async execute(message, args, client) {
    if (!args.length) {
      return message.reply({
        embeds: [
          iceEmbed(
            "❄️ ARIZU • MUSIC",
            "Cách sử dụng:\n`arizu.play <tên bài hát hoặc URL>`"
          )
        ]
      });
    }

    const voiceChannel = message.member.voice.channel;

    if (!voiceChannel) {
      return message.reply({
        content: "❄️ Bạn cần vào kênh thoại trước khi phát nhạc!"
      });
    }

    const permissions = voiceChannel.permissionsFor(client.user);

    if (
      !permissions ||
      !permissions.has(["Connect", "Speak"])
    ) {
      return message.reply({
        content: "❄️ Bot cần quyền Connect và Speak trong kênh thoại!"
      });
    }

    const query = args.join(" ");

    const loading = await message.reply({
      embeds: [
        iceEmbed(
          "❄️ ARIZU • MUSIC",
          "Đang tìm kiếm bài hát..."
        )
      ]
    });

    try {
      const song = await music.add(
        message.guild,
        voiceChannel,
        query,
        message.channel
      );

      const queue = music.getQueue(message.guild.id);

      const embed = iceEmbed(
        "❄️ ARIZU • MUSIC PLAYER",
        `**${song.title}**\n\n` +
        `⏱️ Thời lượng: ${song.duration}\n` +
        `👤 Yêu cầu bởi: ${message.author}\n` +
        `🔊 Âm lượng: ${queue.volume}%\n` +
        `🎧 Hiệu ứng: ${queue.effect}`
      );

      if (song.thumbnail) {
        embed.setThumbnail(song.thumbnail);
      }

      embed.addFields({
        name: "📋 Trạng thái",
        value: queue.current === song
          ? "▶️ Đang phát"
          : `➕ Đã thêm vào hàng đợi (${queue.songs.length})`
      });

      await loading.edit({
        content: null,
        embeds: [embed]
      });

    } catch (error) {
      console.error("Play command error:", error);

      await loading.edit({
        content: "❄️ Không thể phát bài hát. Hãy kiểm tra lại tên bài hát hoặc URL.",
        embeds: []
      }).catch(() => {});
    }
  }
};
