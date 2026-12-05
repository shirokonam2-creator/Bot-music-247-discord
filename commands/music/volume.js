const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "volume",
  category: "Âm nhạc",
  description: "Mở bảng điều khiển âm lượng.",
  async execute(message) {
    const embed = iceEmbed("❄️ ARIZU • VOLUME CONTROL",
      "**Âm lượng giao diện: 50%**\n\nDùng các nút bên dưới để điều chỉnh.\n\n*Tích hợp âm lượng phát nhạc thực tế sẽ được thực hiện trong module music.*")
      .setFooter({ text: "ARIZU ICE • Volume: 50" });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`arizu:volume:${message.author.id}:-10`).setLabel("−10").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`arizu:volume:${message.author.id}:10`).setLabel("+10").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`arizu:volume:${message.author.id}:set50`).setLabel("50%").setStyle(ButtonStyle.Secondary)
    );

    await message.reply({ embeds: [embed], components: [row] });
  }
};
