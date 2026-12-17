
const music = require("./musicManager");

class AudioManager {
  async join(guild, voiceChannel, textChannel) {
    return music.connect(guild, voiceChannel, textChannel);
  }

  async playFile(
    guild,
    voiceChannel,
    fileName,
    textChannel,
    requester
  ) {
    if (!fileName || fileName.includes("/") || fileName.includes("\\")) {
      throw new Error("Tên file không hợp lệ!");
    }

    if (!/\.(mp3|wav|ogg|flac)$/i.test(fileName)) {
      throw new Error("File không được hỗ trợ!");
    }

    const baseURL = process.env.AUDIO_BASE_URL;

    if (!baseURL) {
      throw new Error("Thiếu AUDIO_BASE_URL!");
    }

    const url = `${baseURL.replace(/\/$/, "")}/${encodeURIComponent(fileName)}`;

    return this.playUrl(
      guild,
      voiceChannel,
      url,
      textChannel,
      requester,
      fileName
    );
  }

  async playUrl(
    guild,
    voiceChannel,
    url,
    textChannel,
    requester,
    fileName = null
  ) {
    let parsed;

    try {
      parsed = new URL(url);
    } catch {
      throw new Error("URL âm thanh không hợp lệ!");
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Chỉ hỗ trợ URL HTTP/HTTPS!");
    }

    const result = await music.addAudio(
      guild,
      voiceChannel,
      {
        url: parsed.toString(),
        fileName,
        requester
      },
      textChannel
    );

    return {
      title: fileName
        ? `${fileName} <file music>`
        : `${parsed.hostname} <file music>`,
      track: result
    };
  }

  async leave(guildId) {
    return music.destroy(guildId);
  }

  setVolume(guildId, volume) {
    return music.setVolume(guildId, volume);
  }

  setEffect(guildId, effect) {
    return music.setEffect(guildId, effect);
  }

  getQueue(guildId) {
    return music.getQueue(guildId);
  }
}

module.exports = new AudioManager();
 
