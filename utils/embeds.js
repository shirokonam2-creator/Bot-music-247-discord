const { EmbedBuilder } = require("discord.js");

const ICE = 0xEAF8FF;
const ACCENT = 0x38BDF8;

function iceEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(ICE)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: "ARIZU • ICE EDITION" })
    .setTimestamp();
}

module.exports = { iceEmbed, ICE, ACCENT };
