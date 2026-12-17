
require("dotenv").config();

const { LavalinkManager } = require("lavalink-client");
const musicManager = require("./utils/musicManager");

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

const music = require("./utils/musicManager");
const { LavalinkManager } = require("lavalink-client");
const fs = require("node:fs");
const path = require("node:path");

// =========================
// ENV CHECK
// =========================

const requiredEnv = [
  "DISCORD_TOKEN",
  "CLIENT_ID",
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
      secure: true,
      retryAmount: 5,
      retryDelay: 10000
    }
  ],

  sendToShard: (guildId, payload) => {
    const guild = client.guilds.cache.get(guildId);
    guild?.shard?.send(payload);
  },

  client: {
    id: process.env.CLIENT_ID,
    username: "ARIZU"
  },

  autoSkip: true,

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

// Chuyển dữ liệu Discord Gateway sang Lavalink
client.on("raw", packet => {
  client.lavalink.sendRawData(packet);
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
        delete require.cache[require.resolve(filePath)];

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
  console.error(`❌ Lavalink error [${node.id}]:`, error);
});

client.lavalink.nodeManager.on("disconnect", node => {
  console.log(`⚠️ Lavalink disconnected: ${node.id}`);
});

// =========================
// BOT READY
// =========================

client.once(Events.ClientReady, async readyClient => {
  console.log(`✅ ${readyClient.user.tag} đã trực tuyến!`);

  try {
    await client.lavalink.init({ ...readyClient.user });

// Khởi tạo bộ quản lý nhạc ARIZU
music.init(client);

console.log("❄️ ARIZU LAVALINK INITIALIZED");
console.log("🎵 ARIZU MUSIC ENGINE READY");
  } catch (error) {
    console.error("❌ Lavalink initialization error:", error);
  }

  console.log(`📌 Prefix: ${client.prefix}`);

  readyClient.user.setActivity("arizu.help", {
    type: 0
  });
});

// =========================
// PREFIX COMMANDS
// =========================

client.on(Events.MessageCreate, async message => {
  if (message.author.bot || !message.guild) return;

  if (
    !message.content.toLowerCase().startsWith(
      client.prefix.toLowerCase()
    )
  ) return;

  const input = message.content
    .slice(client.prefix.length)
    .trim();

  const [commandName, ...args] = input.split(/\s+/);

  if (!commandName) return;

  const command = client.commands.get(
    commandName.toLowerCase()
  );

  if (!command) return;

  try {
    await command.execute(message, args, client);
  } catch (error) {
    console.error(`Lỗi lệnh ${commandName}:`, error);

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

  const parts = interaction.customId.split(":");
  const [, action, ownerId, change] = parts;

  if (ownerId && interaction.user.id !== ownerId) {
    return interaction.reply({
      content: "❄️ Bảng điều khiển này thuộc về người đã gọi lệnh.",
      ephemeral: true
    });
  }

  // =========================
  // VOLUME CONTROL
  // =========================

  if (action === "volume") {
    const player = client.lavalink.getPlayer(
      interaction.guildId
    );

    if (!player) {
      return interaction.reply({
        content: "❄️ Chưa có trình phát nhạc!",
        ephemeral: true
      });
    }

    const current = player.volume;

    const next = change === "set50"
      ? 50
      : Math.max(
          0,
          Math.min(100, current + Number(change || 0))
        );

    try {
      await player.setVolume(next);

      const embed = EmbedBuilder.from(
        interaction.message.embeds[0]
      )
        .setTitle("❄️ ARIZU • VOLUME CONTROL")
        .setDescription(
          `🔊 Âm lượng hiện tại: **${next}%**`
        )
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

client.lavalink = new LavalinkManager({
  nodes: [
    {
      id: "arizu-lavalink",
      host: process.env.LAVALINK_HOST,
      port: Number(process.env.LAVALINK_PORT || 443),
      authorization: process.env.LAVALINK_PASSWORD,
      secure: process.env.LAVALINK_SECURE === "true"
    }
  ],

  sendToShard: (guildId, payload) => {
    client.guilds.cache.get(guildId)?.shard?.send(payload);
  },

  client: {
    id: process.env.CLIENT_ID,
    username: "Arizu"
  },

  autoSkip: false
});

client.on("raw", (data) => {
  client.lavalink.sendRawData(data).catch(console.error);
});

client.lavalink.on("trackEnd", async (player, track, payload) => {
  const reason = payload?.reason;

  if (reason === "finished" || reason === "loadFailed") {
    try {
      await musicManager.next(player.guildId);
    } catch (error) {
      console.error("Lỗi chuyển bài:", error);
    }
  }
});

client.lavalink.on("queueEnd", (player) => {
  console.log(`🎵 Hàng chờ đã kết thúc: ${player.guildId}`);
});

client.lavalink.nodeManager.on("connect", (node) => {
  console.log(`✅ Lavalink đã kết nối: ${node.id}`);
});

client.lavalink.nodeManager.on("error", (node, error) => {
  console.error(`❌ Lavalink lỗi (${node.id}):`, error);
});


client.once("ready", async () => {
  console.log(`❄️ Arizu đã online: ${client.user.tag}`);

  try {
    await client.lavalink.init(client.user);
    console.log("🎵 Đã khởi tạo Lavalink!");
  } catch (error) {
    console.error("❌ Không thể khởi tạo Lavalink:", error);
  }
});

client.login(process.env.DISCORD_TOKEN);
