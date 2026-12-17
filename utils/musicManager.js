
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

  getPlayer(guildId) {
    const player = this.getManager().getPlayer(guildId);

    if (!player) {
      throw new Error("Bot chưa tham gia phòng thoại!");
    }

    return player;
  }

  // =========================
  // QUEUE
  // =========================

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

  getQueueInfo(guildId) {
    return this.getQueue(guildId);
  }

  // =========================
  // CONNECT
  // =========================

  async connect(guild, voiceChannel, textChannel = null) {
    if (!guild || !voiceChannel) {
      throw new Error("Không tìm thấy máy chủ hoặc phòng thoại!");
    }

    const manager = this.getManager();

    if (!manager.useable) {
      throw new Error("Lavalink Node chưa kết nối!");
    }

    let player = manager.getPlayer(guild.id);

    if (!player) {
      player = manager.createPlayer({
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

  // =========================
  // SEARCH RESULT
  // =========================

  formatResult(result) {
    if (!result?.tracks?.length) {
      throw new Error("Không tìm thấy bài hát!");
    }

    const track = result.tracks[0];

    return {
      type: "music",
      tracks: result.tracks,
      playlist: result.playlist || null,
      title: track.info.title,
      url: track.info.uri,
      duration: track.info.duration,
      thumbnail: track.info.artworkUrl || null
    };
  }

  // =========================
  // ADD MUSIC
  // =========================

  async add(guild, voiceChannel, query, textChannel, requester) {
    if (!query || !query.trim()) {
      throw new Error("Bạn chưa nhập tên bài hát!");
    }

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

    await player.queue.add(result.tracks);

    if (!player.playing && !player.paused) {
      await player.play();
    }

    return {
      type: "music",
      title: result.tracks[0].info.title,
      url: result.tracks[0].info.uri,
      duration: result.tracks[0].info.duration,
      thumbnail: result.tracks[0].info.artworkUrl || null,
      count: result.tracks.length,
      playlist: result.playlist || null
    };
  }

  // =========================
  // ADD AUDIO URL
  // =========================

  async addAudio(guild, voiceChannel, audioUrl, textChannel, requester) {
    if (!/^https?:\/\//i.test(audioUrl || "")) {
      throw new Error(
        "Audio cần đường dẫn HTTP/HTTPS công khai mà Lavalink có thể truy cập."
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
      throw new Error("Lavalink không tải được đường dẫn âm thanh!");
    }

    const track = result.tracks[0];

    await player.queue.add(track);

    if (!player.playing && !player.paused) {
      await player.play();
    }

    return track;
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

    if (!player.playing) {
      throw new Error("Hiện không có bài hát đang phát!");
    }

    await player.pause();
    return true;
  }

  async resume(guildId) {
    const player = this.getPlayer(guildId);

    if (!player.paused) {
      throw new Error("Nhạc hiện không bị tạm dừng!");
    }

    await player.resume();
    return true;
  }

  // =========================
  // PREVIOUS
  // =========================

  async previous(guildId) {
    const player = this.getPlayer(guildId);
    const history = player.queue.previous || [];

    if (!history.length) {
      throw new Error("Không có bài hát trước đó!");
    }

    const previousTrack = history[history.length - 1];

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
  // STOP
  // =========================

  async stop(guildId) {
    const player = this.getPlayer(guildId);

    await player.stopPlaying(true, false);

    return true;
  }

  // =========================
  // DESTROY / LEAVE
  // =========================

  async destroy(guildId) {
    const manager = this.getManager();
    const player = manager.getPlayer(guildId);

    if (!player) {
      return false;
    }

    await player.destroy();

    this.effects.delete(guildId);
    this.volumes.delete(guildId);

    return true;
  }
}

module.exports = new MusicManager();
