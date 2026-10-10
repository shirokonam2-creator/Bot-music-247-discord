
const { SlashCommandBuilder } = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("join")
    .setDescription("Cho bot vào phòng thoại của bạn"),

  new SlashCommandBuilder()
    .setName("play")
    .setDescription("Phát nhạc bằng tên bài hát hoặc URL")
    .addStringOption(option =>
      option
        .setName("query")
        .setDescription("Tên bài hát hoặc URL")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("pause")
    .setDescription("Tạm dừng nhạc"),

  new SlashCommandBuilder()
    .setName("resume")
    .setDescription("Tiếp tục phát nhạc"),

  new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Bỏ qua bài hiện tại"),

  new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Dừng nhạc và xóa hàng đợi"),

  new SlashCommandBuilder()
    .setName("queue")
    .setDescription("Xem hàng đợi nhạc"),

  new SlashCommandBuilder()
    .setName("volume")
    .setDescription("Điều chỉnh âm lượng")
    .addIntegerOption(option =>
      option
        .setName("level")
        .setDescription("Âm lượng từ 0 đến 100")
        .setMinValue(0)
        .setMaxValue(100)
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("makichhoatbottreo247")
    .setDescription("Chủ bot kích hoạt chế độ giữ kết nối 24/7")
    .addStringOption(option =>
      option
        .setName("ma_rieng_tu")
        .setDescription("Mã kích hoạt riêng tư")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("tatbottreo247")
    .setDescription("Tắt chế độ giữ kết nối 24/7"),

  new SlashCommandBuilder()
    .setName("thongtinbot")
    .setDescription("Chủ bot xem thông tin riêng tư của bot")
];

module.exports = {
  commands: commands.map(command => command.toJSON())
};
 
