
const {
  createAudioPlayer,
  createAudioResource,
  joinVoiceChannel,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  StreamType,
  entersState
} = require("@discordjs/voice");

const fs = require("node:fs");
const path = require("node:path");
const play = require("play-dl");
const { spawn } = require("node:child_process");
const ffmpegPath = require("ffmpeg-static");

class MusicManager {
  constructor() {
    this.queues = new Map();
  }

  // =========================
  // QUEUE
  // =========================

  getQueue(guildId) {
    if (!this.queues.has(guildId)) {
      const player = createAudioPlayer();

      const queue = {
        songs: [],
        current: null,
        history: [],
        connection: null,
        player,
        textChannel: null,
        voiceChannel: null,
        volume: 50,
        repeat: "off",
        effect: "normal",
        process: null,
        source: null,
        resource: null,
        starting: false,
        advancing: false,
        pendingAdvance: false,
        destroyed: false,
        generation: 0
      };

      player.on(AudioPlayerStatus.Idle, () => {
        this.next(guildId);
      });

      player.on("error", error => {
        console.error("ARIZU PLAYER ERROR:", error);
        this.next(guildId);
      });

      this.queues.set(guildId, queue);
    }

    return this.queues.get(guildId);
  }

  // =========================
  // VOICE CONNECTION
  // =========================

  async connect(guild, voiceChannel) {
    if (!guild || !voiceChannel) {
      throw new Error("Không tìm thấy phòng thoại!");
    }

    const queue = this.getQueue(guild.id);

    if (
      queue.connection &&
      queue.connection.state.status !== VoiceConnectionStatus.Destroyed &&
      queue.connection.joinConfig.channelId === voiceChannel.id
    ) {
      return queue.connection;
    }

    if (queue.connection) {
      queue.connection.destroy();
      queue.connection = null;
    }

    queue.voiceChannel = voiceChannel;

    const connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: guild.id,
      adapterCreator: guild.voiceAdapterCreator,
      selfDeaf: true
    });

    queue.connection = connection;
    connection.subscribe(queue.player);

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5000)
        ]);
      } catch {
        connection.destroy();

        if (queue.connection === connection) {
          queue.connection = null;
        }
      }
    });

    await entersState(
      connection,
      VoiceConnectionStatus.Ready,
      20000
    );

    return connection;
  }

  // =========================
  // SEARCH MUSIC
  // =========================

  
async search(query) {
  if (!query || !query.trim()) {
    throw new Error("Bạn chưa nhập tên bài hát!");
  }

  try {
    const validation = await play.validate(query);

    let video = null;

    if (validation === "yt_video") {
      const info = await play.video_info(query);

      video = {
        title: info.video_details?.title || info.title,
        url: info.video_details?.url || info.url,
        durationRaw:
          info.video_details?.durationRaw || info.durationRaw,
        thumbnails:
          info.video_details?.thumbnails || info.thumbnails
      };
    } else {
      const results = await play.search(query, {
        limit: 5,
        source: { youtube: "video" }
      });

      video = results?.find(item => item.url);
    }

    if (!video || !video.url) {
      throw new Error("Không tìm thấy kết quả hợp lệ.");
    }

    return {
      type: "music",
      title: video.title || "Unknown",
      url: video.url,
      duration: video.durationRaw || "Unknown",
      thumbnail: video.thumbnails?.[0]?.url || null
    };

  } catch (error) {
    console.error("ARIZU SEARCH ERROR:", error);
    throw new Error(`Lỗi tìm kiếm: ${error.message}`);
  }
}


    let video;

    const validation = await play.validate(query);

    if (validation === "yt_video") {
      video = await play.video_info(query);
    } else {
      const results = await play.search(query, {
        limit: 1,
        source: { youtube: "video" }
      });

      video = results[0];
    }

    if (!video || !video.url) {
      throw new Error("Không tìm thấy bài hát!");
    }

    return {
      type: "music",
      title: video.title || "Unknown",
      url: video.url,
      duration: video.durationRaw || "Unknown",
      thumbnail: video.thumbnails?.[0]?.url || null
    };
  }

  // =========================
  // ADD MUSIC
  // =========================

  async add(guild, voiceChannel, query, textChannel) {
    const song = await this.search(query);
    const queue = this.getQueue(guild.id);

    await this.connect(guild, voiceChannel);

    queue.textChannel = textChannel;
    queue.songs.push(song);

    if (
      !queue.current &&
      !queue.starting &&
      !queue.advancing
    ) {
      await this.start(guild.id);
    }

    return song;
  }

  // =========================
  // ADD AUDIO
  // =========================

  async addAudio(guild, voiceChannel, fileName, textChannel) {
    if (!fileName || path.basename(fileName) !== fileName) {
      throw new Error("Tên file không hợp lệ!");
    }

    if (!/\.(mp3|wav|ogg|flac)$/i.test(fileName)) {
      throw new Error("Định dạng âm thanh không được hỗ trợ!");
    }

    const audioDir = path.resolve(
      process.cwd(),
      "assets",
      "audio"
    );

    const filePath = path.resolve(audioDir, fileName);

    if (!filePath.startsWith(audioDir + path.sep)) {
      throw new Error("Đường dẫn không hợp lệ!");
    }

    if (
      !fs.existsSync(filePath) ||
      !fs.statSync(filePath).isFile()
    ) {
      throw new Error("Không tìm thấy file âm thanh!");
    }

    await this.connect(guild, voiceChannel);

    const queue = this.getQueue(guild.id);

    const audioItem = {
      type: "audio",
      title: `${fileName} <file music>`,
      fileName,
      filePath,
      duration: "Audio",
      thumbnail: null
    };

    queue.textChannel = textChannel;
    queue.songs.push(audioItem);

    if (
      !queue.current &&
      !queue.starting &&
      !queue.advancing
    ) {
      await this.start(guild.id);
    }

    return audioItem;
  }

  // =========================
  // SHARED EFFECT FILTERS
  // =========================

  getFilters(effect) {
    const filters = {
      normal: [],
      nightcore: [
        "asetrate=48000*1.25",
        "aresample=48000",
        "atempo=0.8"
      ],
      x1: [],
      x125: ["atempo=1.25"],
      x15: ["atempo=1.5"],
      x2: ["atempo=2.0"],
      bassboost: ["bass=g=10"],
      vaporwave: [
        "asetrate=48000*0.8",
        "aresample=48000",
        "atempo=1.25"
      ],
      "8d": ["apulsator=hz=0.125"],
      karaoke: ["stereotools=mlev=0.03"],
      pitchup: [
        "asetrate=48000*1.2",
        "aresample=48000",
        "atempo=0.833333"
      ],
      pitchdown: [
        "asetrate=48000*0.8",
        "aresample=48000",
        "atempo=1.25"
      ]
    };

    return filters[effect] || [];
  }

  // =========================
  // CLEANUP PROCESS
  // =========================

  cleanupProcess(queue) {
    if (queue.source) {
      queue.source.destroy();
      queue.source = null;
    }

    if (queue.process) {
      const process = queue.process;
      queue.process = null;

      if (process.exitCode === null && !process.killed) {
        process.kill();
      }
    }

    queue.resource = null;
  }

  // =========================
  // START PLAYBACK
  // =========================

  async start(guildId) {
    const queue = this.getQueue(guildId);

    if (
      queue.destroyed ||
      queue.starting ||
      queue.advancing
    ) {
      return;
    }

    if (!queue.current && !queue.songs.length) {
      return;
    }

    if (!ffmpegPath) {
      throw new Error("Không tìm thấy FFmpeg!");
    }

    queue.starting = true;

    const generation = ++queue.generation;
    let failed = false;

    try {
      if (!queue.current) {
        queue.current = queue.songs.shift();
      }

      const item = queue.current;
      const filters = this.getFilters(queue.effect);

      const args = [
        "-hide_banner",
        "-loglevel", "error"
      ];

      let source = null;

      if (item.type === "audio") {
        args.push("-i", item.filePath);
      } else {
        source = await play.stream(item.url);

        if (
          generation !== queue.generation ||
          queue.destroyed
        ) {
          source.stream.destroy();
          return;
        }

        queue.source = source.stream;
        args.push("-i", "pipe:0");
      }

      args.push("-vn");

      if (filters.length) {
        args.push("-af", filters.join(","));
      }

      args.push(
        "-f", "s16le",
        "-ar", "48000",
        "-ac", "2",
        "pipe:1"
      );

      const ffmpeg = spawn(ffmpegPath, args, {
        stdio: ["pipe", "pipe", "ignore"]
      });

      queue.process = ffmpeg;

      if (source) {
        source.stream.on("error", error => {
          console.error("ARIZU SOURCE ERROR:", error);
          if (queue.current === item) {
            queue.player.stop(true);
          }
        });

        source.stream.pipe(ffmpeg.stdin);
      }

      ffmpeg.on("error", error => {
        console.error("ARIZU FFMPEG ERROR:", error);

        if (queue.current === item) {
          queue.player.stop(true);
        }
      });

      const resource = createAudioResource(ffmpeg.stdout, {
        inputType: StreamType.Raw,
        inlineVolume: true,
        metadata: item
      });

      resource.volume.setVolume(queue.volume / 100);

      queue.resource = resource;
      queue.connection?.subscribe(queue.player);
      queue.player.play(resource);

      console.log(
        item.type === "audio"
          ? `🔊 ARIZU AUDIO: ${item.fileName}`
          : `🎵 ARIZU MUSIC: ${item.title}`
      );

    } catch (error) {
      console.error("ARIZU START ERROR:", error);

      queue.current = null;
      this.cleanupProcess(queue);
      failed = true;

    } finally {
      queue.starting = false;

      if (queue.pendingAdvance) {
        queue.pendingAdvance = false;
        this.next(guildId);
        return;
      }
    }

    if (failed && queue.songs.length && !queue.destroyed) {
      this.start(guildId).catch(console.error);
    }
  }

  // =========================
  // NEXT ITEM
  // =========================

  next(guildId) {
    const queue = this.queues.get(guildId);

    if (!queue || queue.destroyed || queue.advancing) {
      return;
    }

    if (queue.starting) {
      queue.pendingAdvance = true;
      return;
    }

    queue.advancing = true;

    const finished = queue.current;

    if (finished && finished.type !== "audio") {
      if (queue.repeat === "song") {
        queue.songs.unshift(finished);
      } else {
        queue.history.push(finished);

        if (queue.history.length > 20) {
          queue.history.shift();
        }

        if (queue.repeat === "queue") {
          queue.songs.push(finished);
        }
      }
    }

    queue.current = null;
    queue.generation++;

    this.cleanupProcess(queue);

    queue.advancing = false;

    if (queue.songs.length) {
      this.start(guildId).catch(console.error);
    }
  }

  // =========================
  // SKIP
  // =========================

  skip(guildId) {
    const queue = this.getQueue(guildId);

    if (!queue.current) {
      throw new Error("Không có nội dung đang phát!");
    }

    queue.player.stop(true);
  }

  // =========================
  // PAUSE / RESUME
  // =========================

  pause(guildId) {
    return this.getQueue(guildId).player.pause();
  }

  resume(guildId) {
    return this.getQueue(guildId).player.unpause();
  }

  // =========================
  // PREVIOUS
  // =========================

  previous(guildId) {
    const queue = this.getQueue(guildId);

    if (!queue.history.length) {
      throw new Error("Không có bài hát trước đó!");
    }

    const previousSong = queue.history.pop();

    if (queue.current) {
      queue.songs.unshift(queue.current);
    }

    queue.songs.unshift(previousSong);
    queue.current = null;

    queue.generation++;
    this.cleanupProcess(queue);

    queue.player.stop(true);

    return previousSong;
  }

  // =========================
  // SHUFFLE
  // =========================

  shuffle(guildId) {
    const queue = this.getQueue(guildId);

    for (let i = queue.songs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [queue.songs[i], queue.songs[j]] =
        [queue.songs[j], queue.songs[i]];
    }

    return queue.songs;
  }

  // =========================
  // REPEAT
  // =========================

  setRepeat(guildId, mode) {
    const queue = this.getQueue(guildId);

    if (!["off", "song", "queue"].includes(mode)) {
      throw new Error("Chế độ repeat không hợp lệ!");
    }

    queue.repeat = mode;
    return mode;
  }

  // =========================
  // VOLUME
  // =========================

  setVolume(guildId, volume) {
    const queue = this.getQueue(guildId);
    const value = Number(volume);

    if (!Number.isFinite(value)) {
      throw new Error("Âm lượng không hợp lệ!");
    }

    const next = Math.max(0, Math.min(100, value));

    queue.volume = next;

    if (queue.resource?.volume) {
      queue.resource.volume.setVolume(next / 100);
    }

    return next;
  }

  // =========================
  // EFFECT
  // =========================

  setEffect(guildId, effect) {
    const queue = this.getQueue(guildId);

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

    queue.effect = effect;

    if (queue.current) {
      const current = queue.current;

      queue.songs.unshift(current);
      queue.current = null;

      queue.generation++;
      this.cleanupProcess(queue);

      queue.player.stop(true);

      if (queue.player.state.status === AudioPlayerStatus.Idle) {
        this.next(guildId);
      }
    }

    return effect;
  }

  // =========================
  // QUEUE INFORMATION
  // =========================

  getQueueInfo(guildId) {
    const queue = this.getQueue(guildId);

    return {
      current: queue.current,
      songs: queue.songs,
      history: queue.history,
      volume: queue.volume,
      repeat: queue.repeat,
      effect: queue.effect
    };
  }

  // =========================
  // LEAVE / DESTROY
  // =========================

  destroy(guildId) {
    const queue = this.queues.get(guildId);

    if (!queue) return;

    queue.destroyed = true;
    queue.generation++;

    queue.player.stop(true);
    this.cleanupProcess(queue);

    queue.connection?.destroy();

    this.queues.delete(guildId);
  }
}

module.exports = new MusicManager();
