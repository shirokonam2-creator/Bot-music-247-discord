const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("play")
    .setDescription("Phát nhạc bằng tên bài hoặc URL")
    .addStringOption(option =>
      option.setName("query")
        .setDescription("Tên bài hát hoặc đường dẫn")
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
    .setDescription("Dừng nhạc và xóa hàng chờ"),
  new SlashCommandBuilder()
    .setName("queue")
    .setDescription("Xem hàng chờ nhạc"),
  new SlashCommandBuilder()
    .setName("volume")
    .setDescription("Đặt âm lượng từ 1 đến 100")
    .addIntegerOption(option =>
      option.setName("level")
        .setDescription("Âm lượng")
        .setMinValue(1)
        .setMaxValue(100)
        .setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("panel")
    .setDescription("Tạo bảng điều khiển nhạc bằng nút bấm"),
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Kiểm tra độ trễ của bot"),
  new SlashCommandBuilder()
    .setName("admin")
    .setDescription("Lệnh quản trị bot")
    .addSubcommand(sub =>
      sub.setName("status")
        .setDescription("Xem trạng thái phiên nhạc của server")
    )
    .addSubcommand(sub =>
      sub.setName("clearqueue")
        .setDescription("Xóa hàng chờ nhạc")
    )
    .addSubcommand(sub =>
      sub.setName("disconnect")
        .setDescription("Ngắt bot khỏi phòng thoại")
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
].map(command => command.toJSON());

module.exports = { commands };
