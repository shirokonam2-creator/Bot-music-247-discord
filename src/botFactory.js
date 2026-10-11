const {
  Client,
  Events,
  REST,
  Routes
} = require("discord.js");

const { Riffy } = require("riffy");
const { commands } = require("./commands");
const crypto = require("node:crypto");

function createBot(botConfig, lavalinkConfig) {
  const client = new Client({
    intents: ["Guilds", "GuildVoiceStates"]
  });

  const afk247Guilds = new Set();

  function isBotOwner(userId) {
    return userId === botConfig.ownerId;
  }

  function verifyPrivateCode(input) {
    const expected = process.env.BOT_247_CODE;

    if (
      typeof expected !== "string" ||
      expected.length < 16 ||
      typeof input !== "string"
    ) {
      return false;
    }

    const actualBuffer = Buffer.from(input);
    const expectedBuffer = Buffer.from(expected);

    return (
      actualBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(actualBuffer, expectedBuffer)
    );
  }

  client.riffy = new Riffy(
    client,
    [
      {
        host: lavalinkConfig.host,
        port: lavalinkConfig.port,
        password: lavalinkConfig.password,
        secure: lavalinkConfig.secure,
        name: lavalinkConfig.name
      }
    ],
    {
      send(payload) {
        const guild = client.guilds.cache.get(
          payload.d.guild_id
        );

        if (guild) {
          guild.shard.send(payload);
        }
      },
      defaultSearchPlatform: lavalinkConfig.searchPlatform,
      restVersion: "v4"
    }
  );

  client.on("raw", packet => {
    client.riffy.updateVoiceState(packet);
  });

  client.once(Events.ClientReady, readyClient => {
    console.log(
      `[${botConfig.name}] Đã đăng nhập: ${readyClient.user.tag}`
    );

    client.riffy.init(readyClient.user.id);
  });

  client.riffy.on("nodeConnect", node => {
    console.log(
      `[${botConfig.name}] Lavalink đã kết nối: ${node.name}`
    );
  });

  client.riffy.on("nodeError", (node, error) => {
    console.error(
      `[${botConfig.name}] Lỗi Lavalink ${node.name}:`,
      error.message
    );
  });

  client.riffy.on("trackStart", (player, track) => {
    console.log(
      `[${botConfig.name}] Đang phát: ${
        track.info?.title || "Không rõ"
      }`
    );
  });

  client.riffy.on("trackError", (player, error) => {
    console.error(
      `[${botConfig.name}] Lỗi phát nhạc:`,
      error
    );
  });

  client.riffy.on("queueEnd", player => {
    if (afk247Guilds.has(player.guildId)) {
      console.log(
        `[${botConfig.name}] Giữ kết nối 24/7 tại guild ${player.guildId}`
      );
      return;
    }

    try {
      player.destroy();
    } catch (error) {
      console.error(
        "Không thể ngắt player:",
        error.message
      );
    }
  });

  function getPlayer(guildId) {
    return client.riffy.players.get(guildId);
  }

  function getVoiceChannel(interaction) {
    return interaction.member?.voice?.channel || null;
  }

  function ensurePlayer(interaction, voiceChannel) {
    let player = getPlayer(interaction.guildId);

    if (!player) {
      player = client.riffy.createConnection({
        guildId: interaction.guildId,
        voiceChannel: voiceChannel.id,
        textChannel: interaction.channelId,
        deaf: true
      });
    }

    return player;
  }

  async function handleInteraction(interaction) {
    if (!interaction.isChatInputCommand()) return;

    if (!interaction.inGuild()) {
      await interaction.reply({
        content: "Lệnh này chỉ dùng được trong server Discord.",
        ephemeral: true
      });
      return;
    }

    const commandName = interaction.commandName;

    const privateCommands = [
      "makichhoatbottreo247",
      "tatbottreo247",
      "thongtinbot"
    ];

    if (
      privateCommands.includes(commandName) &&
      !isBotOwner(interaction.user.id)
    ) {
      await interaction.reply({
        content: "Bạn không có quyền sử dụng lệnh riêng tư này.",
        ephemeral: true
      });
      return;
    }

    // Bật chế độ giữ kết nối 24/7.
    if (commandName === "makichhoatbottreo247") {
      const code = interaction.options.getString(
        "ma_rieng_tu",
        true
      );

      if (!verifyPrivateCode(code)) {
        await interaction.reply({
          content: "Mã bí mật không đúng hoặc chưa được cấu hình.",
          ephemeral: true
        });
        return;
      }

      const voiceChannel = getVoiceChannel(interaction);

      if (!voiceChannel) {
        await interaction.reply({
          content: "Bạn hãy vào phòng thoại trước khi kích hoạt.",
          ephemeral: true
        });
        return;
      }

      try {
        ensurePlayer(interaction, voiceChannel);
        afk247Guilds.add(interaction.guildId);

        await interaction.reply({
          content:
            `Đã bật chế độ giữ kết nối 24/7 cho **${botConfig.name}** ` +
            `tại phòng thoại **${voiceChannel.name}**. ` +
            "Trạng thái sẽ mất nếu tiến trình bot khởi động lại.",
          ephemeral: true
        });
      } catch (error) {
        console.error("Lỗi kích hoạt 24/7:", error);

        await interaction.reply({
          content: "Không thể kích hoạt. Hãy kiểm tra kết nối Lavalink.",
          ephemeral: true
        });
      }

      return;
    }

    // Tắt chế độ 24/7.
    if (commandName === "tatbottreo247") {
      afk247Guilds.delete(interaction.guildId);

      const player = getPlayer(interaction.guildId);

      if (player) {
        try {
          player.destroy();
        } catch (error) {
          console.error(
            "Lỗi ngắt kết nối:",
            error.message
          );
        }
      }

      await interaction.reply({
        content: `Đã tắt chế độ 24/7 của **${botConfig.name}**.`,
        ephemeral: true
      });

      return;
    }

    // Thông tin bot riêng tư.
    if (commandName === "thongtinbot") {
      const player = getPlayer(interaction.guildId);
      const nodeCount = client.riffy.nodes?.size ?? "Không rõ";
      const voiceChannelId = player?.voiceChannel;

      await interaction.reply({
        content: [
          `**Thông tin ${botConfig.name}**`,
          `• Trạng thái Discord: ${client.isReady() ? "Online" : "Offline"}`,
          `• Server hiện tại: ${interaction.guild.name}`,
          `• Lavalink node: ${nodeCount}`,
          `• Phòng thoại: ${
            voiceChannelId ? `<#${voiceChannelId}>` : "Chưa kết nối"
          }`,
          `• Chế độ 24/7: ${
            afk247Guilds.has(interaction.guildId)
              ? "Đang bật"
              : "Đang tắt"
          }`
        ].join("\n"),
        ephemeral: true
      });

      return;
    }

    const voiceChannel = getVoiceChannel(interaction);

    if (!voiceChannel) {
      await interaction.reply({
        content: "Bạn cần vào phòng thoại trước.",
        ephemeral: true
      });
      return;
    }

    let player = getPlayer(interaction.guildId);

    // Cho bot vào phòng thoại.
    if (commandName === "join") {
      try {
        ensurePlayer(interaction, voiceChannel);

        await interaction.reply({
          content:
            `Đã yêu cầu **${botConfig.name}** vào ` +
            `**${voiceChannel.name}**.`,
          ephemeral: true
        });
      } catch (error) {
        console.error("Lỗi join:", error);

        await interaction.reply({
          content: "Không thể vào phòng thoại. Hãy kiểm tra Lavalink.",
          ephemeral: true
        });
      }

      return;
    }

    // Phát nhạc bằng tên hoặc URL.
    if (commandName === "play") {
      const query = interaction.options.getString(
        "query",
        true
      );

      await interaction.deferReply();

      try {
        player = ensurePlayer(interaction, voiceChannel);

        const result = await client.riffy.resolve({
          query,
          requester: interaction.user
        });

        const { loadType, tracks, playlistInfo } = result;

        if (
          !tracks ||
          tracks.length === 0 ||
          loadType === "empty"
        ) {
          await interaction.editReply(
            "Không tìm thấy bài hát phù hợp."
          );
          return;
        }

        if (loadType === "error") {
          await interaction.editReply(
            "Lavalink không thể tải bài hát này."
          );
          return;
        }

        if (loadType === "playlist") {
          for (const track of tracks) {
            player.queue.add(track);
          }

          if (!player.playing && !player.paused) {
            player.play();
          }

          await interaction.editReply(
            `Đã thêm playlist **${
              playlistInfo?.name || "Playlist"
            }** (${tracks.length} bài) vào hàng đợi.`
          );

          return;
        }

        const track = tracks[0];

        player.queue.add(track);

        if (!player.playing && !player.paused) {
          player.play();
        }

        await interaction.editReply(
          `Đã thêm **${track.info?.title || query}** vào hàng đợi.`
        );
      } catch (error) {
        console.error("Lỗi play:", error);

        await interaction.editReply(
          "Không phát được bài hát. Kiểm tra Lavalink và URL/tên bài hát."
        );
      }

      return;
    }

    if (!player) {
      await interaction.reply({
        content: "Bot chưa có phiên phát nhạc. Dùng `/join` hoặc `/play` trước.",
        ephemeral: true
      });
      return;
    }

    // Tạm dừng.
    if (commandName === "pause") {
      if (!player.playing) {
        await interaction.reply({
          content: "Hiện không có bài hát đang phát.",
          ephemeral: true
        });
        return;
      }

      player.pause(true);
      await interaction.reply("Đã tạm dừng nhạc.");
      return;
    }

    // Tiếp tục.
    if (commandName === "resume") {
      player.pause(false);
      await interaction.reply("Đã yêu cầu tiếp tục phát nhạc.");
      return;
    }

    // Bỏ qua bài.
    if (commandName === "skip") {
      if (!player.playing) {
        await interaction.reply({
          content: "Hiện không có bài hát để bỏ qua.",
          ephemeral: true
        });
        return;
      }

      player.stop();
      await interaction.reply("Đã bỏ qua bài hiện tại.");
      return;
    }

    // Dừng và xóa hàng đợi.
    if (commandName === "stop") {
      player.queue.clear();
      afk247Guilds.delete(interaction.guildId);
      player.destroy();

      await interaction.reply(
        "Đã dừng nhạc, xóa hàng đợi và ngắt kết nối."
      );
      return;
    }

    // Xem hàng đợi.
    if (commandName === "queue") {
      const tracks = player.queue?.tracks || player.queue || [];
      const items = Array.from(tracks).slice(0, 10);

      if (items.length === 0) {
        await interaction.reply(
          "Hàng đợi hiện đang trống."
        );
        return;
      }

      const list = items.map((track, index) => {
        return `${index + 1}. ${
          track.info?.title || "Không rõ tên"
        }`;
      });

      await interaction.reply({
        content: `**Hàng đợi nhạc**\n${list.join("\n")}`,
        ephemeral: true
      });

      return;
    }

    // Điều chỉnh âm lượng.
    if (commandName === "volume") {
      const level = interaction.options.getInteger(
        "level",
        true
      );

      player.setVolume(level);

      await interaction.reply(
        `Đã đặt âm lượng thành **${level}%**.`
      );
    }
  }

  client.on(Events.InteractionCreate, async interaction => {
    try {
      await handleInteraction(interaction);
    } catch (error) {
      console.error(
        `[${botConfig.name}] Lỗi xử lý lệnh:`,
        error
      );

      const message = {
        content: "Đã xảy ra lỗi. Hãy kiểm tra log Railway.",
        ephemeral: true
      };

      if (interaction.isRepliable()) {
        if (interaction.deferred || interaction.replied) {
          await interaction.followUp(message).catch(() => {});
        } else {
          await interaction.reply(message).catch(() => {});
        }
      }
    }
  });

  async function registerCommands() {
    const rest = new REST({ version: "10" })
      .setToken(botConfig.token);

    const guildId = botConfig.guildId || process.env.GUILD_ID;

    const route = guildId
      ? Routes.applicationGuildCommands(
          botConfig.clientId,
          guildId
        )
      : Routes.applicationCommands(botConfig.clientId);

    await rest.put(route, {
      body: commands
    });

    console.log(
      `[${botConfig.name}] Đã đăng ký ${commands.length} lệnh ` +
      `${guildId ? `cho server ${guildId}` : "toàn cục"}.`
    );
  }

  return {
    client,
    registerCommands,
    start: () => client.login(botConfig.token)
  };
}

module.exports = { createBot };
