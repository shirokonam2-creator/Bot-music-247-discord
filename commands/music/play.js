
const music = require("../../utils/musicManager");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "play",
  category: "Am nhac",
  description: "Phát nhạc bằng hệ thống ARIZU Lavalink.",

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

    const voiceChannel = message.member?.voice?.channel;

    if (!voiceChannel) {
      return message.reply(
        "❄️ Bạn cần vào kênh thoại trước khi phát nhạc!"
      );
    }

    const permissions = voiceChannel.permissionsFor(client.user);

    if (!permissions?.has(["Connect", "Speak"])) {
      return message.reply(
        "❄️ Bot cần quyền Connect và Speak!"
      );
    }

    const query = args.join(" ");

    const loading = await message.reply({
      embeds: [
        iceEmbed(
          "❄️ ARIZU • LAVALINK",
          "Đang tìm kiếm bài hát trên Lavalink..."
        )
      ]
    });

    try {
      const song = await music.add(
        message.guild,
        voiceChannel,
        query,
        message.channel,
        message.author
      );

      const queue = music.getQueueInfo(message.guild.id);

      const embed = iceEmbed(
        "❄️ ARIZU • MUSIC PLAYER",
        [
          `🎵 **${song.title}**`,
          "",
          `⏱️ Thời lượng: **${song.duration || "Unknown"}**`,
          `👤 Yêu cầu: ${message.author}`,
          `🔊 Âm lượng: **${queue.volume}%**`,
          `🎧 Hiệu ứng: **${queue.effect}**`,
          "",
          `📋 Hàng đợi: **${queue.songs.length}**`,
          queue.current?.title === song.title
            ? "▶️ Đang phát"
            : "➕ Đã thêm vào hàng đợi"
        ].join("\n")
      );

      if (song.thumbnail) {
        embed.setThumbnail(song.thumbnail);
      }

      await loading.edit({
        content: null,
        embeds: [embed]
      });

    } catch (error) {
      console.error("ARIZU LAVALINK PLAY ERROR:", error);

      await loading.edit({
        content:
          `❄️ Lỗi Lavalink: \`${String(error.message || error).slice(0, 300)}\``,
        embeds: []
      }).catch(() => {});
    }
  }
};
