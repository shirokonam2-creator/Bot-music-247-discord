
const path = require("node:path");
const music = require("./musicManager");

class AudioManager {
  // =========================
  // JOIN VOICE
  // =========================

  async join(guild, voiceChannel, textChannel = null) {
    return music.connect(guild, voiceChannel, textChannel);
  }

  // =========================
  // PLAY AUDIO
  // =========================

  async playFile(guild, voiceChannel, fileName, textChannel, requester) {
    if (!fileName || path.basename(fileName) !== fileName) {
      throw new Error("Tên file không hợp lệ!");
    }

    if (!/\.(mp3|wav|ogg|flac)$/i.test(fileName)) {
      throw new Error("Định dạng file không được hỗ trợ!");
    }

    const baseURL = process.env.AUDIO_BASE_URL;

    if (!baseURL) {
      throw new Error("Thiếu AUDIO_BASE_URL trong Environment!");
    }

    let audioURL;

    try {
      const base = baseURL.endsWith("/")
        ? baseURL
        : `${baseURL}/`;

      audioURL = new URL(
        encodeURIComponent(fileName),
        base
      ).toString();
    } catch {
      throw new Error("AUDIO_BASE_URL không hợp lệ!");
    }

    const result = await music.addAudio(
      guild,
      voiceChannel,
      audioURL,
      textChannel,
      requester
    );

    return {
      type: "audio",
      fileName,
      title: `${fileName} <file music>`,
      url: audioURL,
      track: result
    };
  }

  // =========================
  // LEAVE VOICE
  // =========================

  async leave(guildId) {
    return music.destroy(guildId);
  }

  // =========================
  // SHARED VOLUME
  // =========================

  async setVolume(guildId, volume) {
    return music.setVolume(guildId, volume);
  }

  // =========================
  // SHARED EFFECT
  // =========================

  async setEffect(guildId, effect) {
    return music.setEffect(guildId, effect);
  }

  // =========================
  // QUEUE
  // =========================

  getQueue(guildId) {
    return music.getQueue(guildId);
  }
}

module.exports = new AudioManager();
