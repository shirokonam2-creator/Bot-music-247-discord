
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

  
async search(query) {
  if (!query?.trim()) {
    throw new Error("Bạn chưa nhập tên bài hát!");
  }

  const isURL = /^https?:\/\//i.test(query);

  const result = await this.client.lavalink.search({
    query: isURL ? query : `ytsearch:${query}`,
    requester: null
  });

  if (!result?.tracks?.length) {
    throw new Error("Không tìm thấy bài hát!");
  }

  return result.tracks[0];
}

    const result = await this.client.lavalink.search({
      query: query.startsWith("http")
        ? query
        : `ytsearch:${query}`,
      source: "youtube",
      requester: null
    });

    if (!result?.tracks?.length) {
      throw new Error("Không tìm thấy bài hát!");
    }

    return result.tracks[0];
  }

  async add(guild, voiceChannel, query, textChannel) {
    const track = await this.search(query);
    const queue = this.getQueue(guild.id);

    const player = await this.connect(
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

  const result = await this.client.lavalink.search({
    query: parsed.toString(),
    requester: null
  });

  if (!result?.tracks?.length) {
    throw new Error("Lavalink không tải được file audio!");
  }

  const track = result.tracks[0];

  const queue = this.getQueue(guild.id);

  await this.connect(
    guild,
    voiceChannel,
    textChannel
  );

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


    const result = await this.client.lavalink.search({
      query: audioInfo.url,
      source: "youtube",
      requester: audioInfo.requester || null
    });

    if (!result?.tracks?.length) {
      throw new Error("Lavalink không tải được URL audio!");
    }

    const track = result.tracks[0];

    const song = {
      type: "audio",
      title: `${audioInfo.fileName || track.info.title} <file music>`,
      track
    };

    const queue = this.getQueue(guild.id);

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

    const effects = {
      normal: {},
      nightcore: { timescale: { speed: 1.25, pitch: 1.25 } },
      x1: { timescale: { speed: 1, pitch: 1 } },
      x125: { timescale: { speed: 1.25 } },
      x15: { timescale: { speed: 1.5 } },
      x2: { timescale: { speed: 2 } },
      vaporwave: { timescale: { speed: 0.8, pitch: 0.8 } },
      "8d": { rotation: { rotationHz: 0.2 } },
      bassboost: {
        equalizer: [
          { band: 0, gain: 0.3 },
          { band: 1, gain: 0.25 },
          { band: 2, gain: 0.2 }
        ]
      }
    };

    await player.filterManager.setFilters(
      effects[queue.effect] || {}
    );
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
