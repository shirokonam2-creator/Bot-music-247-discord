require("dotenv").config();
const { REST, Routes } = require("discord.js");
const { commands } = require("./commands");

const {
  Client,
  GatewayDispatchEvents,
  Events,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} = require("discord.js");
const { Riffy } = require("riffy");

const required = ["DISCORD_TOKEN", "CLIENT_ID", "LAVALINK_HOST", "LAVALINK_PASSWORD"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Thiếu biến môi trường bắt buộc: ${key}`);
    process.exit(1);
  }
}

const client = new Client({
  intents: ["Guilds", "GuildVoiceStates"],
});

const lavalinkPort = Number(process.env.LAVALINK_PORT || 2333);
const lavalinkSecure = String(process.env.LAVALINK_SECURE || "false").toLowerCase() === "true";

client.riffy = new Riffy(
  client,
  [{
    host: process.env.LAVALINK_HOST,
    port: lavalinkPort,
    password: process.env.LAVALINK_PASSWORD,
    secure: lavalinkSecure,
    name: process.env.LAVALINK_NAME || "RailwayLavalink",
  }],
  {
    send: payload => {
      const guild = client.guilds.cache.get(payload.d.guild_id);
      if (guild) guild.shard.send(payload);
    },
    defaultSearchPlatform: process.env.SEARCH_PLATFORM || "ytmsearch",
    restVersion: "v4",
  }
);

function isOwner(interaction) {
  return Boolean(process.env.BOT_OWNER_ID) &&
    interaction.user.id === process.env.BOT_OWNER_ID;
}

function canControlMusic(interaction) {
  if (isOwner(interaction)) return true;
  return interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ||
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);
}

function memberVoiceChannel(interaction) {
  // Slash command interaction.member không phải lúc nào cũng có trường voice.
  return interaction.guild?.members?.cache?.get(interaction.user.id)?.voice?.channel;
}

function getPlayer(guildId) {
  return client.riffy.players.get(guildId);
}

function makePanel(guildId) {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`music_pause:${guildId}`).setLabel("Tạm dừng").setEmoji("⏸️").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId(`music_resume:${guildId}`).setLabel("Tiếp tục").setEmoji("▶️").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`music_skip:${guildId}`).setLabel("Bỏ qua").setEmoji("⏭️").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`music_stop:${guildId}`).setLabel("Dừng").setEmoji("⏹️").setStyle(ButtonStyle.Danger),
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`music_queue:${guildId}`).setLabel("Xem hàng chờ").setEmoji("📜").setStyle(ButtonStyle.Secondary),
    ),
  ];
}

async function requirePlayer(interaction) {
  const player = getPlayer(interaction.guildId);
  if (!player) {
    await interaction.reply({ content: "Bot chưa phát nhạc trong server này.", ephemeral: true });
    return null;
  }
  return player;
}

client.once(Events.ClientReady, readyClient => {
  console.log(`🤖 Đăng nhập thành công: ${readyClient.user.tag}`);
  client.riffy.init(readyClient.user.id);
});

client.on("raw", packet => {
  if (![GatewayDispatchEvents.VoiceStateUpdate, GatewayDispatchEvents.VoiceServerUpdate].includes(packet.t)) return;
  client.riffy.updateVoiceState(packet);
});

client.riffy.on("nodeConnect", node => {
  console.log(`✅ Lavalink đã kết nối: ${node.name}`);
});
client.riffy.on("nodeError", (node, error) => {
  console.error(`❌ Lavalink ${node.name}:`, error.message);
});
client.riffy.on("trackStart", async (player, track) => {
  const channel = client.channels.cache.get(player.textChannel);
  if (!channel) return;
  const embed = new EmbedBuilder()
    .setColor(0x7C3AED)
    .setTitle("🎶 Đang phát")
    .setDescription(`[${track.info.title}](${track.info.uri || "https://youtube.com"})`)
    .addFields({ name: "Kênh", value: String(track.info.author || "Không rõ"), inline: true })
    .setFooter({ text: "Arizu Music Network" });
  channel.send({ embeds: [embed] }).catch(() => {});
});
client.riffy.on("queueEnd", async player => {
  const channel = client.channels.cache.get(player.textChannel);
  if (channel) channel.send("📭 Hàng chờ đã hết.").catch(() => {});
  try { player.destroy(); } catch {}
});

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.isButton()) {
      const [action, guildId] = interaction.customId.split(":");
      if (!action.startsWith("music_")) return;
      if (interaction.guildId !== guildId) {
        return interaction.reply({ content: "Bảng điều khiển này không thuộc server hiện tại.", ephemeral: true });
      }
      if (!canControlMusic(interaction)) {
        return interaction.reply({ content: "Bạn cần quyền Manage Server hoặc Administrator để dùng nút điều khiển.", ephemeral: true });
      }
      const player = getPlayer(guildId);
      if (!player && action !== "music_queue") {
        return interaction.reply({ content: "Hiện không có phiên nhạc đang chạy.", ephemeral: true });
      }
      if (action === "music_pause") {
        player.pause(true);
        return interaction.reply({ content: "⏸️ Đã tạm dừng.", ephemeral: true });
      }
      if (action === "music_resume") {
        player.pause(false);
        return interaction.reply({ content: "▶️ Đã tiếp tục.", ephemeral: true });
      }
      if (action === "music_skip") {
        player.stop();
        return interaction.reply({ content: "⏭️ Đã yêu cầu bỏ qua bài.", ephemeral: true });
      }
      if (action === "music_stop") {
        player.queue.clear();
        player.destroy();
        return interaction.reply({ content: "⏹️ Đã dừng nhạc và ngắt kết nối.", ephemeral: true });
      }
      if (action === "music_queue") {
        const p = getPlayer(guildId);
        const tracks = p?.queue?.map((t, i) => `${i + 1}. ${t.info.title}`).slice(0, 10) || [];
        return interaction.reply({ content: tracks.length ? `📜 **Hàng chờ**\n${tracks.join("\n")}` : "Hàng chờ hiện đang trống.", ephemeral: true });
      }
    }

    if (!interaction.isChatInputCommand()) return;
    if (!interaction.inGuild()) {
      return interaction.reply({ content: "Lệnh này chỉ dùng được trong server Discord.", ephemeral: true });
    }

    const command = interaction.commandName;

    if (command === "ping") {
      return interaction.reply({ content: `🏓 Pong! Độ trễ Gateway: ${client.ws.ping} ms`, ephemeral: true });
    }

    if (command === "play") {
      const voice = memberVoiceChannel(interaction);
      if (!voice) {
        return interaction.reply({ content: "Bạn cần vào một phòng thoại trước khi phát nhạc.", ephemeral: true });
      }
      const query = interaction.options.getString("query", true);
      await interaction.deferReply();

      let player = getPlayer(interaction.guildId);
      if (!player) {
        player = client.riffy.createConnection({
          guildId: interaction.guildId,
          voiceChannel: voice.id,
          textChannel: interaction.channelId,
          deaf: true,
        });
      } else if (player.voiceChannel !== voice.id) {
        return interaction.editReply("Bot đang phát nhạc ở phòng thoại khác trong server này. Một tài khoản bot chỉ có thể kết nối một phòng thoại mỗi server.");
      }

      const result = await client.riffy.resolve({ query, requester: interaction.user });
      const { loadType, tracks, playlistInfo } = result;

      if (!tracks || tracks.length === 0 || loadType === "empty" || loadType === "error") {
        return interaction.editReply("Không tìm thấy bài phù hợp. Hãy thử tên bài khác hoặc URL khác.");
      }

      if (loadType === "playlist") {
        for (const track of tracks) {
          track.info.requester = { id: interaction.user.id, username: interaction.user.username };
          player.queue.add(track);
        }
        await interaction.editReply(`📚 Đã thêm **${tracks.length} bài** từ playlist **${playlistInfo?.name || "YouTube"}**.`);
      } else {
        const track = tracks[0];
        track.info.requester = { id: interaction.user.id, username: interaction.user.username };
        player.queue.add(track);
        await interaction.editReply(`➕ Đã thêm **${track.info.title}** vào hàng chờ.`);
      }
      if (!player.playing && !player.paused) player.play();
      return;
    }

    if (["pause", "resume", "skip", "stop", "queue", "volume"].includes(command)) {
      const player = await requirePlayer(interaction);
      if (!player) return;
      if (command !== "queue" && !canControlMusic(interaction)) {
        return interaction.reply({ content: "Bạn cần quyền Manage Server hoặc Administrator để điều khiển nhạc.", ephemeral: true });
      }
      if (command === "pause") {
        player.pause(true);
        return interaction.reply("⏸️ Đã tạm dừng.");
      }
      if (command === "resume") {
        player.pause(false);
        return interaction.reply("▶️ Đã tiếp tục.");
      }
      if (command === "skip") {
        player.stop();
        return interaction.reply("⏭️ Đã yêu cầu bỏ qua bài hiện tại.");
      }
      if (command === "stop") {
        player.queue.clear();
        player.destroy();
        return interaction.reply("⏹️ Đã dừng nhạc và ngắt kết nối.");
      }
      if (command === "queue") {
        const tracks = player.queue.map((t, i) => `${i + 1}. ${t.info.title}`).slice(0, 10);
        return interaction.reply(tracks.length ? `📜 **Hàng chờ**\n${tracks.join("\n")}` : "Hàng chờ hiện đang trống.");
      }
      if (command === "volume") {
        const level = interaction.options.getInteger("level", true);
        player.setVolume(level);
        return interaction.reply(`🔊 Đã đặt âm lượng Lavalink thành **${level}%**.`);
      }
    }

    if (command === "panel") {
      if (!canControlMusic(interaction)) {
        return interaction.reply({ content: "Bạn cần quyền Manage Server hoặc Administrator để tạo bảng điều khiển.", ephemeral: true });
      }
      const embed = new EmbedBuilder()
        .setColor(0x7C3AED)
        .setTitle("🎧 Arizu Music Control")
        .setDescription("Dùng các nút bên dưới để điều khiển phiên nhạc của server này.")
        .setFooter({ text: "Arizu Music Network · quyền điều khiển được giới hạn" });
      return interaction.reply({ embeds: [embed], components: makePanel(interaction.guildId) });
    }

    if (command === "admin") {
      if (!canControlMusic(interaction)) {
        return interaction.reply({ content: "Bạn cần quyền Manage Server hoặc Administrator.", ephemeral: true });
      }
      const sub = interaction.options.getSubcommand();
      const player = getPlayer(interaction.guildId);
      if (sub === "status") {
        return interaction.reply({
          content: player
            ? `🟢 Có phiên nhạc.\nPhòng thoại: <#${player.voiceChannel}>\nHàng chờ: ${player.queue.size ?? player.queue.length} bài`
            : "⚪ Server này chưa có phiên nhạc.",
          ephemeral: true,
        });
      }
      if (sub === "clearqueue") {
        if (!player) return interaction.reply({ content: "Không có phiên nhạc.", ephemeral: true });
        player.queue.clear();
        return interaction.reply({ content: "🧹 Đã xóa hàng chờ.", ephemeral: true });
      }
      if (sub === "disconnect") {
        if (!player) return interaction.reply({ content: "Không có phiên nhạc.", ephemeral: true });
        player.queue.clear();
        player.destroy();
        return interaction.reply({ content: "🔌 Đã ngắt kết nối bot.", ephemeral: true });
      }
    }
  } catch (error) {
    console.error("Lỗi xử lý interaction:", error);
    const message = "Có lỗi khi xử lý yêu cầu. Kiểm tra Railway Deploy Logs để xem chi tiết.";
    if (interaction.isRepliable()) {
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp({ content: message, ephemeral: true }).catch(() => {});
      } else {
        await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
      }
    }
  }
});

async function startBot() {
  // Đăng ký slash commands trước khi đăng nhập bot
  try {
    const rest = new REST({ version: "10" })
      .setToken(process.env.DISCORD_TOKEN);

    console.log(`Đang đăng ký ${commands.length} slash commands...`);

    if (process.env.GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(
          process.env.CLIENT_ID,
          process.env.GUILD_ID
        ),
        { body: commands }
      );

      console.log("✅ Đã đăng ký lệnh cho server:", process.env.GUILD_ID);
    } else {
      await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: commands }
      );

      console.log("✅ Đã đăng ký slash commands toàn cục.");
    }
  } catch (error) {
    console.error("❌ Đăng ký slash commands thất bại:", error);
  }

  // Tiếp tục khởi động bot kể cả khi đăng ký lệnh thất bại
  try {
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    console.error("Không thể đăng nhập Discord:", error);
    process.exit(1);
  }
}

startBot();
