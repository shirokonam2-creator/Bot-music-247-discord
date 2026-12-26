const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { iceEmbed } = require("../../utils/embeds");
const music = require("../../utils/musicManager");

module.exports = {
  name: "volume",
  category: "Âm nhạc",
  description: "Mở bảng điều khiển âm lượng.",
  async execute(message, args) {
    const queue = music.getQueue(message.guild.id);

    if (args.length) {
      const volume = Number(args[0]);

      if (!Number.isInteger(volume) || volume < 0 || volume > 100) {
        return message.reply({
          embeds: [iceEmbed("❄️ ARIZU • VOLUME", "Vui lòng nhập mức âm lượng từ **0** đến **100**.")]
        });
      }

      try {
        await music.setVolume(message.guild.id, volume);
      } catch (error) {
        return message.reply({
          embeds: [iceEmbed("❄️ ARIZU • VOLUME", `Không thể thay đổi âm lượng: ${error.message}`)]
        });
      }
    }

    const current = music.getQueue(message.guild.id).volume;
    const embed = iceEmbed(
      "❄️ ARIZU • VOLUME CONTROL",
      `**Âm lượng hiện tại: ${current}%**\n\nDùng các nút bên dưới hoặc lệnh \`arizu.volume <0-100>\` để điều chỉnh.`
    ).setFooter({ text: `ARIZU ICE • Volume: ${current}%` });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`arizu:volume:${message.author.id}:-10`).setLabel("−10").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`arizu:volume:${message.author.id}:10`).setLabel("+10").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`arizu:volume:${message.author.id}:set50`).setLabel("50%").setStyle(ButtonStyle.Secondary)
    );

    await message.reply({ embeds: [embed], components: [row] });
  }
};
