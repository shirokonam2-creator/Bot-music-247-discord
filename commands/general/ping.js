const { iceEmbed } = require("../../utils/embeds");

module.exports = {
  name: "ping",
  description: "Kiểm tra độ trễ của bot.",
  async execute(message, args, client) {
    const sent = await message.reply({ embeds: [iceEmbed("🏓 ARIZU • PING", "Đang kiểm tra...")] });
    const latency = sent.createdTimestamp - message.createdTimestamp;
    await sent.edit({
      embeds: [iceEmbed("🏓 ARIZU • PING", `**Độ trễ bot:** ${latency}ms\n**Độ trễ API:** ${Math.round(client.ws.ping)}ms`)]
    });
  }
};
