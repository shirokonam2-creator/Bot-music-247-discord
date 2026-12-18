
class MusicManager {
  constructor() {
    this.queues = new Map();
    this.client = null;
  }

  setClient(client) {
    this.client = client;
  }

  getQueue(guildId) {
    if (!this.queues.has(guildId)) {
      this.queues.set(guildId, {
        songs: [],
        current: null,
        history: [],
        volume: 50,
        repeat: "off",
        effect: "normal",
        textChannel: null
      });
    }

    return this.queues.get(guildId);
  }

  getPlayer(guildId) {
    const player = this.client?.lavalink?.getPlayer(guildId);

    if (!player) {
      throw new Error("Chưa có Lavalink player!");
    }

    return player;
  }

  async connect(guild, voiceChannel, textChannel) {
    if (!this.client?.lavalink?.useable) {
      throw new Error("Lavalink chưa kết nối!");
    }

    const player = this.client.lavalink.createPlayer({
      guildId: guild.id,
      voiceChannelId: voiceChannel.id,
      textChannelId: textChannel?.id || voiceChannel.id,
      selfDeaf: true,
      selfMute: false,
      volume: this.getQueue(guild.id).volume
    });

    if (!player.connected) {
      await player.connect();
    }

    return player;
  }

  async search(query, requester = null) {
    const searchTerm = query?.trim();

    if (!searchTerm) {
      throw new Error("Bạn chưa nhập tên bài hát!");
    }

    const node = this.client?.lavalink?.nodeManager
      ?.leastUsedNodes("players")[0];

    if (!node) {
      throw new Error("Lavalink chưa kết nối!");
    }

    const isURL = /^https?:\/\//i.test(searchTerm);
    const searches = isURL
      ? [{ source: "URL", query: searchTerm }]
      : [
          { source: "YouTube", query: `ytsearch:${searchTerm}` },
          { source: "YouTube Music", query: `ytmsearch:${searchTerm}` },
          { source: "SoundCloud", query: `scsearch:${searchTerm}` }
        ];
    const failures = [];

    for (const search of searches) {
      try {
        const result = await node.search(
          { query: search.query },
          requester
        );

        if (result?.tracks?.length) {
          if (failures.length) {
            console.warn(
              `ARIZU LAVALINK SEARCH FALLBACK [${node.id}]: ${search.source} succeeded after ${failures.join("; ")}`
            );
          }

          return result.tracks[0];
        }

        if (result?.loadType === "error" || result?.exception) {
          const exception = result.exception;
          const detail = [
            exception?.message,
            exception?.cause,
            exception?.severity
          ].filter(Boolean).join(" | ");

          failures.push(
            `${search.source}: ${detail || "Lavalink returned an error"}`
          );
        } else {
          failures.push(`${search.source}: no tracks found`);
        }
      } catch (error) {
        failures.push(
          `${search.source}: ${String(error.message || error)}`
        );
      }
    }

    console.error(
      `ARIZU LAVALINK SEARCH FAILED [${node.id}]: ${failures.join("; ")}`
    );

    if (isURL) {
      throw new Error(
        "Lavalink không tải được URL này. Nếu đây là link YouTube, hãy thử tìm bằng tên bài hát; YouTube có thể đang chặn máy chủ Lavalink."
      );
    }

    throw new Error(
      "Không tìm được bài trên YouTube hoặc SoundCloud. Hãy thử tên bài hát khác; nếu vẫn lỗi, kiểm tra log máy chủ Lavalink."
    );
  }

  async add(guild, voiceChannel, query, textChannel, requester = null) {
    const track = await this.search(query, requester);
    const queue = this.getQueue(guild.id);

    await this.connect(
      guild,
      voiceChannel,
      textChannel
    );

    const song = {
      type: "music",
      title: track.info.title,
      duration: track.info.duration,
      thumbnail: track.info.artworkUrl || null,
      track
    };

    queue.textChannel = textChannel;
    queue.songs.push(song);

    if (!queue.current) {
      await this.start(guild.id);
    }

    return song;
  }

  async addAudio(guild, voiceChannel, audioInfo, textChannel) {
    if (!audioInfo?.url) {
      throw new Error("Thiếu URL âm thanh!");
    }

    const parsed = new URL(audioInfo.url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("URL âm thanh không hợp lệ!");
    }

    const track = await this.search(
      parsed.toString(),
      audioInfo.requester
    );

    const queue = this.getQueue(guild.id);

    await this.connect(guild, voiceChannel, textChannel);

    const song = {
      type: "audio",
      title: audioInfo.fileName || track.info.title,
      duration: track.info.duration || 0,
      thumbnail: track.info.artworkUrl || null,
      track
    };

    queue.textChannel = textChannel;
    queue.songs.push(song);

    if (!queue.current) {
      await this.start(guild.id);
    }

    return song;
  }

  async start(guildId) {
    const queue = this.getQueue(guildId);

    if (queue.current || !queue.songs.length) return;

    const player = this.getPlayer(guildId);

    const song = queue.songs.shift();

    queue.current = song;

    try {
      await player.play({
        clientTrack: song.track
      });

      await player.setVolume(queue.volume);

      await this.applyEffect(guildId);
    } catch (error) {
      queue.current = null;
      throw error;
    }
  }

  async next(guildId) {
    const queue = this.getQueue(guildId);

    if (queue.current) {
      if (queue.current.type === "music") {
        queue.history.push(queue.current);
      }

      if (queue.repeat === "song") {
        queue.songs.unshift(queue.current);
      } else if (queue.repeat === "queue") {
        queue.songs.push(queue.current);
      }
    }

    queue.current = null;

    if (queue.songs.length) {
      await this.start(guildId);
    }
  }

  async skip(guildId) {
    const player = this.getPlayer(guildId);

    if (!this.getQueue(guildId).current) {
      throw new Error("Không có nhạc đang phát!");
    }

    await player.stopPlaying();
  }

  async pause(guildId) {
    return this.getPlayer(guildId).pause();
  }

  async resume(guildId) {
    return this.getPlayer(guildId).resume();
  }

  async setVolume(guildId, volume) {
    const queue = this.getQueue(guildId);

    queue.volume = Math.max(0, Math.min(100, Number(volume)));

    await this.getPlayer(guildId).setVolume(queue.volume);

    return queue.volume;
  }

  async applyEffect(guildId) {
    const queue = this.getQueue(guildId);
    const player = this.getPlayer(guildId);
    const filters = player.filterManager;

    if (!filters?.resetFilters) {
      throw new Error("Lavalink filter manager không khả dụng.");
    }

    await filters.resetFilters();

    switch (queue.effect) {
      case "nightcore":
        await filters.setSpeed(1.25);
        await filters.setPitch(1.25);
        break;
      case "x125":
        await filters.setSpeed(1.25);
        break;
      case "x15":
        await filters.setSpeed(1.5);
        break;
      case "x2":
        await filters.setSpeed(2);
        break;
      case "vaporwave":
        await filters.setSpeed(0.8);
        await filters.setPitch(0.8);
        break;
      case "8d":
        await filters.toggleRotation(0.2);
        break;
      case "bassboost":
        await filters.setEQ([
          { band: 0, gain: 0.3 },
          { band: 1, gain: 0.25 },
          { band: 2, gain: 0.2 }
        ]);
        break;
      case "normal":
      case "x1":
      default:
        break;
    }
  }

  async setEffect(guildId, effect) {
    const queue = this.getQueue(guildId);

    queue.effect = effect;

    await this.applyEffect(guildId);

    return effect;
  }

  async setRepeat(guildId, mode) {
    if (!["off", "song", "queue"].includes(mode)) {
      throw new Error("Chế độ lặp không hợp lệ!");
    }

    this.getQueue(guildId).repeat = mode;

    return mode;
  }

  shuffle(guildId) {
    const queue = this.getQueue(guildId);

    for (let i = queue.songs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [queue.songs[i], queue.songs[j]] =
        [queue.songs[j], queue.songs[i]];
    }

    return queue.songs;
  }

  getQueueInfo(guildId) {
    return this.getQueue(guildId);
  }

  async leave(guildId) {
    const player = this.client.lavalink.getPlayer(guildId);

    if (player) {
      await player.destroy();
    }

    this.queues.delete(guildId);
  }

  destroy(guildId) {
    return this.leave(guildId);
  }
}

module.exports = new MusicManager();
