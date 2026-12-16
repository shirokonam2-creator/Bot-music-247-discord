
class MusicManager {
  constructor() {
    this.client = null;
    this.effects = new Map();
    this.volumes = new Map();
  }

  // =========================
  // INITIALIZE
  // =========================

  init(client) {
    if (!client?.lavalink) {
      throw new Error("Lavalink chưa được khởi tạo trong index.js!");
    }

    this.client = client;
    console.log("❄️ ARIZU MUSIC ENGINE READY");
  }

  getManager() {
    if (!this.client?.lavalink) {
      throw new Error("Music Engine chưa được khởi tạo!");
    }

    return this.client.lavalink;
  }

  getQueue(guildId) {
    const player = this.getManager().getPlayer(guildId);

    if (!player) {
      return {
        current: null,
        songs: [],
        history: [],
        volume: this.volumes.get(guildId) ?? 50,
        repeat: "off",
        effect: this.effects.get(guildId) ?? "normal"
      };
    }

    return {
      current: player.queue.current || null,
      songs: player.queue.tracks || [],
      history: player.queue.previous || [],
      volume: player.volume,
      repeat: player.repeatMode,
      effect: this.effects.get(guildId) ?? "normal"
    };
  }

  // =========================
  // CREATE / CONNECT PLAYER
  // =========================

  async connect(guild, voiceChannel, textChannel = null) {
    if (!guild || !voiceChannel) {
      throw new Error("Không tìm thấy phòng thoại!");
    }

    const manager = this.getManager();

    if (!manager.nodeManager.leastUsedNodes().length) {
      throw new Error("Không có Lavalink Node đang hoạt động!");
    }

    let player = manager.getPlayer(guild.id);

    if (!player) {
      player = await manager.createPlayer({
        guildId: guild.id,
        voiceChannelId: voiceChannel.id,
        textChannelId: textChannel?.id || null,
        selfDeaf: true,
        volume: this.volumes.get(guild.id) ?? 50
      });
    } else {
      if (player.voiceChannelId !== voiceChannel.id) {
        await player.changeVoiceState({
          voiceChannelId: voiceChannel.id,
          selfDeaf: true
        });
      }

      if (textChannel) {
        player.textChannelId = textChannel.id;
      }
    }

    if (!player.connected) {
      await player.connect();
    }

    return player;
  }

  getPlayer(guildId) {
    const player = this.getManager().getPlayer(guildId);

    if (!player) {
      throw new Error("Bot chưa tham gia phòng thoại!");
    }

    return player;
  }

  // =========================
  // SEARCH
  // =========================

  async search(query, requester = null) {
    if (!query || !query.trim()) {
      throw new Error("Bạn chưa nhập tên bài hát!");
    }

    const manager = this.getManager();

    const player = manager.players.values().next().value;

    // Search thông qua Lavalink Node
    const node = manager.nodeManager.leastUsedNodes()[0];

    if (!node) {
      throw new Error("Lavalink Node chưa kết nối!");
    }

    const temporaryPlayer = player;

    if (temporaryPlayer) {
      const result = await temporaryPlayer.search({
        query: query.trim(),
        source: "youtube"
      }, requester);

      return this.formatResult(result);
    }

    // Dùng Player của guild thực tế khi search.
    throw new Error(
      "Hãy tạo Player trước khi tìm kiếm bài hát!"
    );
  }

  formatResult(result) {
    if (!result || !result.tracks?.length) {
      throw new Error("Không tìm thấy bài hát!");
    }

    return {
      type: "music",
      tracks: result.tracks,
      playlist: result.playlist || null,
      title: result.tracks[0].info.title,
      url: result.tracks[0].info.uri,
      duration: result.tracks[0].info.duration,
      thumbnail: result.tracks[0].info.artworkUrl || null
    };
  }

  // =========================
  // ADD MUSIC
  // =========================

  async add(guild, voiceChannel, query, textChannel, requester) {
    const player = await this.connect(
      guild,
      voiceChannel,
      textChannel
    );

    const result = await player.search({
      query: query.trim(),
      source: "youtube"
    }, requester);

    if (!result?.tracks?.length) {
      throw new Error("Không tìm thấy bài hát!");
    }

    const tracks = result.tracks;

    await player.queue.add(tracks);

    if (!player.playing && !player.paused) {
      await player.play();
    }

    return {
      type: "music",
      title: tracks[0].info.title,
      url: tracks[0].info.uri,
      duration: tracks[0].info.duration,
      thumbnail: tracks[0].info.artworkUrl || null,
      count: tracks.length,
      playlist: result.playlist || null
    };
  }

  // =========================
  // ADD AUDIO URL
  // =========================

  async addAudio(guild, voiceChannel, audioUrl, textChannel, requester) {
    if (!/^https?:\/\//i.test(audioUrl || "")) {
      throw new Error(
        "Audio Lavalink cần URL HTTP/HTTPS có thể truy cập được từ Lavalink Server."
      );
    }

    const player = await this.connect(
      guild,
      voiceChannel,
      textChannel
    );

    const result = await player.search({
      query: audioUrl
    }, requester);

    if (!result?.tracks?.length) {
      throw new Error("Lavalink không tải được audio URL!");
    }

    await player.queue.add(result.tracks[0]);

    if (!player.playing && !player.paused) {
      await player.play();
    }

    return result.tracks[0];
  }

  // =========================
  // SKIP
  // =========================

  async skip(guildId) {
    const player = this.getPlayer(guildId);

    if (!player.queue.current) {
      throw new Error("Không có bài hát đang phát!");
    }

    await player.skip();
    return true;
  }

  // =========================
  // PAUSE / RESUME
  // =========================

  async pause(guildId) {
    const player = this.getPlayer(guildId);
    await player.pause();
    return true;
  }

  async resume(guildId) {
    const player = this.getPlayer(guildId);
    await player.resume();
    return true;
  }

  // =========================
  // PREVIOUS
  // =========================

  async previous(guildId) {
    const player = this.getPlayer(guildId);

    const previousTrack = player.queue.previous?.[
      player.queue.previous.length - 1
    ];

    if (!previousTrack) {
      throw new Error("Không có bài hát trước đó!");
    }

    await player.queue.add(previousTrack, 0);
    await player.skip();

    return previousTrack;
  }

  // =========================
  // SHUFFLE
  // =========================

  shuffle(guildId) {
    const player = this.getPlayer(guildId);

    const tracks = player.queue.tracks;

    if (!tracks || tracks.length < 2) {
      throw new Error("Không đủ bài hát để xáo trộn!");
    }

    for (let i = tracks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [tracks[i], tracks[j]] = [tracks[j], tracks[i]];
    }

    return tracks;
  }

  // =========================
  // REPEAT
  // =========================

  async setRepeat(guildId, mode) {
    const player = this.getPlayer(guildId);

    if (!["off", "track", "queue"].includes(mode)) {
      throw new Error("Chế độ lặp không hợp lệ!");
    }

    await player.setRepeatMode(mode);
    return mode;
  }

  // =========================
  // VOLUME
  // =========================

  async setVolume(guildId, volume) {
    const player = this.getPlayer(guildId);

    const value = Number(volume);

    if (!Number.isFinite(value)) {
      throw new Error("Âm lượng không hợp lệ!");
    }

    const next = Math.max(0, Math.min(100, value));

    await player.setVolume(next);

    this.volumes.set(guildId, next);

    return next;
  }

  // =========================
  // EFFECTS
  // =========================

  async setEffect(guildId, effect) {
    const player = this.getPlayer(guildId);
    const filter = player.filterManager;

    const validEffects = [
      "normal",
      "nightcore",
      "x1",
      "x125",
      "x15",
      "x2",
      "bassboost",
      "vaporwave",
      "8d",
      "karaoke",
      "pitchup",
      "pitchdown"
    ];

    if (!validEffects.includes(effect)) {
      throw new Error("Hiệu ứng không hợp lệ!");
    }

    // Reset filter cũ trước khi áp dụng filter mới.
    await filter.resetFilters();

    switch (effect) {
      case "normal":
      case "x1":
        break;

      case "nightcore":
        await filter.toggleNightcore(1.25, 1.25, 1);
        break;

      case "x125":
        await filter.setSpeed(1.25);
        break;

      case "x15":
        await filter.setSpeed(1.5);
        break;

      case "x2":
        await filter.setSpeed(2);
        break;

      case "bassboost":
        await filter.setEQPreset("BassboostMedium");
        break;

      case "vaporwave":
        await filter.toggleVaporwave();
        break;

      case "8d":
        await filter.toggleRotation(0.2);
        break;

      case "karaoke":
        await filter.toggleKaraoke();
        break;

      case "pitchup":
        await filter.setPitch(1.2);
        break;

      case "pitchdown":
        await filter.setPitch(0.8);
        break;
    }

    this.effects.set(guildId, effect);

    return effect;
  }

  // =========================
  // QUEUE INFO
  // =========================

  getQueueInfo(guildId) {
    const player = this.getPlayer(guildId);

    return {
      current: player.queue.current,
      songs: player.queue.tracks,
      history: player.queue.previous,
      volume: player.volume,
      repeat: player.repeatMode,
      effect: this.effects.get(guildId) || "normal"
    };
  }

  // =========================
  // STOP / LEAVE
  // =========================

  async stop(guildId) {
    const player = this.getPlayer(guildId);
    await player.stopPlaying(true, false);
    return true;
  }

  async destroy(guildId) {
    const player = this.getManager().getPlayer(guildId);

    if (!player) return;

    await player.destroy();

    this.effects.delete(guildId);
    this.volumes.delete(guildId);
  }
}

module.exports = new MusicManager();
