
const fs = require("node:fs");
const path = require("node:path");
const {
  createAudioResource,
  AudioPlayerStatus
} = require("@discordjs/voice");

const music = require("./musicManager");

class AudioManager {
  async join(guild, voiceChannel) {
    if (!guild || !voiceChannel) {
      throw new Error("Không tìm thấy máy chủ hoặc phòng thoại.");
    }

    return music.connect(guild, voiceChannel);
  }

  async playFile(guild, voiceChannel, fileName, textChannel) {
    if (!fileName || path.basename(fileName) !== fileName) {
      throw new Error("Tên file không hợp lệ.");
    }

    const audioDir = path.resolve("assets", "audio");
    const filePath = path.resolve(audioDir, fileName);

    if (!filePath.startsWith(audioDir + path.sep)) {
      throw new Error("Đường dẫn không hợp lệ.");
    }

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      throw new Error("Không tìm thấy file âm thanh.");
    }

    if (!/\.(mp3|wav|ogg|flac)$/i.test(fileName)) {
      throw new Error("Định dạng âm thanh không được hỗ trợ.");
    }

    const connection = await this.join(guild, voiceChannel);
    const queue = music.getQueue(guild.id);

    if (
      queue.current ||
      queue.player.state.status !== AudioPlayerStatus.Idle
    ) {
      throw new Error("Trình phát đang bận.");
    }

    const resource = createAudioResource(filePath, {
      inlineVolume: true,
      metadata: {
        type: "sound-effect",
        fileName
      }
    });

    resource.volume.setVolume(queue.volume / 100);

    queue.resource = resource;
    queue.textChannel = textChannel || queue.textChannel;

    connection.subscribe(queue.player);
    queue.player.play(resource);

    return { fileName };
  }

  pause(guildId) {
    return music.pause(guildId);
  }

  resume(guildId) {
    return music.resume(guildId);
  }

  stop(guildId) {
    return music.getQueue(guildId).player.stop(true);
  }

  setVolume(guildId, volume) {
    return music.setVolume(guildId, volume);
  }

  leave(guildId) {
    return music.destroy(guildId);
  }
}

module.exports = new AudioManager();

