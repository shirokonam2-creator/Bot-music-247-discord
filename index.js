require("dotenv").config();

const { Client, GatewayIntentBits, Collection, Events } = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");

if (!process.env.DISCORD_TOKEN) {
  console.error("❌ Thiếu DISCORD_TOKEN. Hãy tạo file .env từ .env.example.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

client.commands = new Collection();
client.prefix = process.env.PREFIX || "arizu.";

const commandFolders = fs.readdirSync(path.join(__dirname, "commands"));
for (const folder of commandFolders) {
  const folderPath = path.join(__dirname, "commands", folder);
  if (!fs.statSync(folderPath).isDirectory()) continue;

  for (const file of fs.readdirSync(folderPath).filter(f => f.endsWith(".js"))) {
    const command = require(path.join(folderPath, file));
    if (!command.name || typeof command.execute !== "function") {
      console.warn(`Bỏ qua lệnh không hợp lệ: ${folder}/${file}`);
      continue;
    }
    client.commands.set(command.name, command);
  }
}

client.once(Events.ClientReady, readyClient => {
  console.log(`✅ ${readyClient.user.tag} đã trực tuyến!`);
  console.log(`📌 Prefix: ${client.prefix}`);
  readyClient.user.setActivity("arizu.help", { type: 0 });
});

client.on(Events.MessageCreate, async message => {
  if (message.author.bot || !message.guild) return;
  if (!message.content.toLowerCase().startsWith(client.prefix.toLowerCase())) return;

  const input = message.content.slice(client.prefix.length).trim();
  const [commandName, ...args] = input.split(/\s+/);
  if (!commandName) return;

  const command = client.commands.get(commandName.toLowerCase());
  if (!command) return;

  try {
    await command.execute(message, args, client);
  } catch (error) {
    console.error(`Lỗi lệnh ${commandName}:`, error);
    await message.reply({
      content: "❄️ Đã xảy ra lỗi khi thực hiện lệnh. Vui lòng thử lại sau.",
      allowedMentions: { repliedUser: false }
    }).catch(() => {});
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isButton()) return;
  if (!interaction.customId.startsWith("arizu:")) return;

  const [namespace, action, ownerId] = interaction.customId.split(":");
  if (namespace !== "arizu") return;

  if (ownerId && interaction.user.id !== ownerId) {
    return interaction.reply({
      content: "❄️ Bảng điều khiển này thuộc về người đã gọi lệnh.",
      ephemeral: true
    });
  }

  
if (action === "volume") {
  const music = require("./utils/musicManager");

  const guildId = interaction.guildId;
  const queue = music.getQueue(guildId);

  const change = interaction.customId.split(":")[3] || "0";

  const current = queue.volume;
  const next = change === "set50"
    ? 50
    : Math.max(0, Math.min(100, current + Number(change)));

  music.setVolume(guildId, next);

  const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } =
    require("discord.js");

  const embed = EmbedBuilder.from(interaction.message.embeds[0])
    .setTitle("❄️ ARIZU • VOLUME CONTROL")
    .setDescription(`🔊 Âm lượng hiện tại: **${next}%**`)
    .setFooter({ text: `ARIZU ICE • Volume: ${next}` });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`arizu:volume:${ownerId}:-10`)
      .setLabel("−10")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId(`arizu:volume:${ownerId}:10`)
      .setLabel("+10")
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId(`arizu:volume:${ownerId}:set50`)
      .setLabel("50%")
      .setStyle(ButtonStyle.Secondary)
  );

  return interaction.update({
    embeds: [embed],
    components: [row]
  });
}
});

client.login(process.env.DISCORD_TOKEN);
