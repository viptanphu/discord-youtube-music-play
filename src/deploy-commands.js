require('dotenv').config();

const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('play')
    .setDescription('Phát nhạc YouTube bằng URL hoặc từ khóa tìm kiếm')
    .addStringOption(option =>
      option
        .setName('query')
        .setDescription('YouTube URL hoặc tên bài hát')
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('queue')
    .setDescription('Xem danh sách nhạc đang chờ'),

  new SlashCommandBuilder()
    .setName('nowplaying')
    .setDescription('Xem bài hát đang phát'),

  new SlashCommandBuilder()
    .setName('pause')
    .setDescription('Tạm dừng nhạc'),

  new SlashCommandBuilder()
    .setName('resume')
    .setDescription('Phát tiếp nhạc'),

  new SlashCommandBuilder()
    .setName('skip')
    .setDescription('Bỏ qua bài hiện tại'),

  new SlashCommandBuilder()
    .setName('stop')
    .setDescription('Dừng nhạc và xóa toàn bộ queue'),

  new SlashCommandBuilder()
    .setName('leave')
    .setDescription('Cho bot rời voice channel')
].map(command => command.toJSON());

async function main() {
  const { TOKEN, CLIENT_ID, GUILD_ID } = process.env;

  if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
    console.error('❌ Thiếu TOKEN, CLIENT_ID hoặc GUILD_ID trong file .env');
    process.exit(1);
  }

  const rest = new REST({ version: '10' }).setToken(TOKEN);

  try {
    console.log('🚀 Đang deploy slash commands...');

    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands }
    );

    console.log('✅ Deploy slash commands thành công!');
  } catch (error) {
    console.error('❌ Deploy slash commands thất bại:');
    console.error(error);
  }
}

main();
