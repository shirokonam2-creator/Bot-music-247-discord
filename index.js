
require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Collection,
  Events,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const { LavalinkManager } = require("lavalink-client");
const music = require("./utils/musicManager");
const fs = require("node:fs");
const path = require("node:path");

// =========================
// ENV CHECK
// =========================

const requiredEnv = [
  "DISCORD_TOKEN",
  "CLIENT_ID",
  "LAVALINK_HOST",
  "LAVALINK_SERVER_PASSWORD"
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`❌ Thiếu biến môi trường: ${key}`);
    process.exit(1);
  }
}

// =========================
// DISCORD CLIENT
// =========================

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

// Kết nối MusicManager với Discord Client
music.setClient(client);

// =========================
// LAVALINK MANAGER
// =========================

client.lavalink = new LavalinkManager({
  nodes: [
    {
      id: "ARIZU-RENDER",
      host: process.env.LAVALINK_HOST,
      port: Number(process.env.LAVALINK_PORT || 443),
      authorization: process.env.LAVALINK_SERVER_PASSWORD,
      secure: process.env.LAVALINK_SECURE === "true",
      retryAmount: 5,
      retryDelay: 10000
    }
  ],

  sendToShard: (guildId, payload) => {
    client.guilds.cache.get(guildId)?.shard?.send(payload);
  },

  client: {
    id: process.env.CLIENT_ID,
    username: "ARIZU"
  },

  // ARIZU tự quản lý queue
  autoSkip: false,

  playerOptions: {
    defaultSearchPlatform: "ytmsearch",
    volumeDecrementer: 1,

    onDisconnect: {
      autoReconnect: true,
      destroyPlayer: false
    },

    onEmptyQueue: {
      destroyAfterMs: 30000
    }
  },

  queueOptions: {
    maxPreviousTracks: 25
  }
});

// =========================
// RAW DISCORD EVENT
// =========================

client.on("raw", data => {
  client.lavalink.sendRawData(data);
});

// =========================
// LOAD COMMANDS
// =========================

const commandsPath = path.join(__dirname, "commands");

if (fs.existsSync(commandsPath)) {
  for (const folder of fs.readdirSync(commandsPath)) {
    const folderPath = path.join(commandsPath, folder);

    if (!fs.statSync(folderPath).isDirectory()) continue;

    for (const file of fs.readdirSync(folderPath)) {
      if (!file.endsWith(".js")) continue;

      const filePath = path.join(folderPath, file);

      try {
        const command = require(filePath);

        if (!command.name || typeof command.execute !== "function") {
          console.warn(`⚠️ Bỏ qua: ${folder}/${file}`);
          continue;
        }

        client.commands.set(command.name, command);

        console.log(`✅ Loaded: ${folder}/${file}`);

      } catch (error) {
        console.error(`❌ Lỗi load ${folder}/${file}:`, error);
      }
    }
  }
}

// =========================
// LAVALINK EVENTS
// =========================

client.lavalink.nodeManager.on("connect", node => {
  console.log(`🎵 Lavalink connected: ${node.id}`);
});

client.lavalink.nodeManager.on("error", (node, error) => {
  console.error(`❌ Lavalink ERROR [${node.id}]:`, error);
});

client.lavalink.nodeManager.on("disconnect", node => {
  console.log(`⚠️ Lavalink disconnected: ${node.id}`);
});

// Track bắt đầu
client.lavalink.on("trackStart", (player, track) => {
  console.log(`▶️ ARIZU PLAYING: ${track.info.title}`);
});

// Track kết thúc
client.lavalink.on("trackEnd", async (player, track, payload) => {
  const reason = payload?.reason;

  console.log(
    `⏹️ ARIZU TRACK END: ${track.info.title} | ${reason}`
  );

  // Chuyển bài trong queue riêng của ARIZU
  if (["finished", "loadFailed", "stopped"].includes(reason)) {
    try {
      await music.next(player.guildId);
    } catch (error) {
      console.error("❌ ARIZU NEXT ERROR:", error);
    }
  }
});

// Track lỗi
client.lavalink.on("trackError", (player, track, payload) => {
  console.error("❌ ARIZU TRACK ERROR:", payload);
});

client.lavalink.on("trackStuck", (player, track, payload) => {
  console.error("⚠️ ARIZU TRACK STUCK:", payload);
});

// Queue kết thúc
client.lavalink.on("queueEnd", player => {
  console.log(`🎵 ARIZU QUEUE EMPTY: ${player.guildId}`);
});

// =========================
// BOT READY
// =========================

client.once(Events.ClientReady, async readyClient => {
  console.log(`✅ ${readyClient.user.tag} đã trực tuyến!`);
  console.log(`📌 Prefix: ${client.prefix}`);

  readyClient.user.setActivity("arizu.help", {
    type: 0
  });

  try {
    await client.lavalink.init({
      id: readyClient.user.id,
      username: readyClient.user.username
    });

    console.log("❄️ ARIZU LAVALINK INITIALIZED");
    console.log("🎵 ARIZU MUSIC ENGINE READY");

  } catch (error) {
    console.error("❌ LAVALINK INITIALIZATION ERROR:", error);
  }
});

// =========================
// PREFIX COMMANDS
// =========================

client.on(Events.MessageCreate, async message => {
  if (message.author.bot || !message.guild) return;

  if (!message.content.toLowerCase().startsWith(
    client.prefix.toLowerCase()
  )) return;

  const input = message.content.slice(client.prefix.length).trim();

  const [commandName, ...args] = input.split(/\s+/);

  if (!commandName) return;

  const command = client.commands.get(commandName.toLowerCase());

  if (!command) return;

  try {
    await command.execute(message, args, client);

  } catch (error) {
    console.error(`❌ Lỗi lệnh ${commandName}:`, error);

    await message.reply({
      content: "❄️ Đã xảy ra lỗi. Vui lòng thử lại.",
      allowedMentions: {
        repliedUser: false
      }
    }).catch(() => {});
  }
});

// =========================
// INTERACTION EVENTS
// =========================

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isButton()) return;

  if (!interaction.customId.startsWith("arizu:")) return;

  const [, action, ownerId, change] =
    interaction.customId.split(":");

  if (ownerId && interaction.user.id !== ownerId) {
    return interaction.reply({
      content: "❄️ Bảng điều khiển này thuộc về người đã gọi lệnh.",
      ephemeral: true
    });
  }

  if (action === "volume") {
    const player = client.lavalink.getPlayer(interaction.guildId);

    if (!player) {
      return interaction.reply({
        content: "❄️ Chưa có trình phát nhạc!",
        ephemeral: true
      });
    }

    const current = music.getQueue(interaction.guildId).volume;

    const next = change === "set50"
      ? 50
      : Math.max(0, Math.min(100, current + Number(change || 0)));

    try {
      await music.setVolume(interaction.guildId, next);

      const embed = EmbedBuilder.from(interaction.message.embeds[0])
        .setTitle("❄️ ARIZU • VOLUME CONTROL")
        .setDescription(`🔊 Âm lượng hiện tại: **${next}%**`)
        .setFooter({
          text: `ARIZU ICE • Volume: ${next}%`
        });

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

    } catch (error) {
      console.error("ARIZU VOLUME ERROR:", error);

      return interaction.reply({
        content: "❄️ Không thể thay đổi âm lượng.",
        ephemeral: true
      });
    }
  }
});

// =========================
// LOGIN
// =========================

client.login(process.env.DISCORD_TOKEN);
