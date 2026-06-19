require('dotenv').config();

const {
  Client,
  EmbedBuilder,
  GatewayIntentBits
} = require('discord.js');

const {
  createQueue,
  deleteQueue,
  getQueue,
  resolveSong
} = require('./musicManager');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

client.once('ready', () => {
  console.log(`🎧 Bot đã online: ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, guild, member, channel } = interaction;

  if (!guild) {
    return interaction.reply({
      content: '❌ Lệnh này chỉ dùng được trong server Discord.',
      ephemeral: true
    });
  }

  try {
    if (commandName === 'play') {
      await interaction.deferReply();

      const query = interaction.options.getString('query', true);
      const voiceChannel = member.voice.channel;

      if (!voiceChannel) {
        return interaction.editReply('❌ Bạn phải vào voice channel trước đã.');
      }

      const botMember = guild.members.me;
      const permissions = voiceChannel.permissionsFor(botMember);

      if (!permissions.has('Connect') || !permissions.has('Speak')) {
        return interaction.editReply('❌ Bot cần quyền **Connect** và **Speak** trong voice channel.');
      }

      const result = await resolveSong(query, interaction.user.tag);

      if (!result) {
        return interaction.editReply('❌ Không tìm thấy bài hát phù hợp.');
      }

      const queue = createQueue({
        guild,
        textChannel: channel,
        voiceChannel
      });

      await queue.connect();

      if (result.type === 'playlist') {
        for (const song of result.songs) {
          queue.addSong(song);
        }

        await interaction.editReply(`📃 Đã thêm playlist **${result.title}** vào queue. Tổng cộng **${result.songs.length}** bài.`);
      } else {
        queue.addSong(result.song);
        await interaction.editReply(`✅ Đã thêm vào queue: **${result.song.title}**`);
      }

      if (!queue.isPlaying && !queue.currentSong) {
        await queue.playNext();
      }

      return;
    }

    if (commandName === 'queue') {
      const queue = getQueue(guild.id);

      if (!queue || (!queue.currentSong && queue.songs.length === 0)) {
        return interaction.reply('📭 Queue đang trống.');
      }

      const list = queue.songs
        .slice(0, 10)
        .map((song, index) => `${index + 1}. **${song.title}** \`${song.duration}\``)
        .join('\n');

      const embed = new EmbedBuilder()
        .setTitle('🎶 Music Queue')
        .setDescription([
          queue.currentSong ? `**Đang phát:** ${queue.currentSong.title}` : '**Đang phát:** Không có',
          '',
          list || 'Không còn bài nào đang chờ.'
        ].join('\n'))
        .setFooter({ text: `Còn ${Math.max(queue.songs.length - 10, 0)} bài chưa hiển thị` });

      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === 'nowplaying') {
      const queue = getQueue(guild.id);

      if (!queue || !queue.currentSong) {
        return interaction.reply('📭 Hiện không có bài nào đang phát.');
      }

      return interaction.reply(`🎧 Đang phát: **${queue.currentSong.title}**\n${queue.currentSong.url}`);
    }

    if (commandName === 'pause') {
      const queue = getQueue(guild.id);

      if (!queue || !queue.currentSong) {
        return interaction.reply('❌ Không có bài nào để pause.');
      }

      const paused = queue.pause();
      return interaction.reply(paused ? '⏸️ Đã tạm dừng nhạc.' : '⚠️ Không pause được, có thể bot đã pause rồi.');
    }

    if (commandName === 'resume') {
      const queue = getQueue(guild.id);

      if (!queue || !queue.currentSong) {
        return interaction.reply('❌ Không có bài nào để resume.');
      }

      const resumed = queue.resume();
      return interaction.reply(resumed ? '▶️ Đã phát tiếp nhạc.' : '⚠️ Không resume được, có thể bot đang phát rồi.');
    }

    if (commandName === 'skip') {
      const queue = getQueue(guild.id);

      if (!queue || !queue.currentSong) {
        return interaction.reply('❌ Không có bài nào để skip.');
      }

      const skippedSong = queue.currentSong.title;
      queue.skip();
      return interaction.reply(`⏭️ Đã skip: **${skippedSong}**`);
    }

    if (commandName === 'stop') {
      const queue = getQueue(guild.id);

      if (!queue) {
        return interaction.reply('❌ Bot hiện không phát nhạc.');
      }

      queue.stop();
      deleteQueue(guild.id);
      return interaction.reply('🛑 Đã dừng nhạc và xóa queue.');
    }

    if (commandName === 'leave') {
      const queue = getQueue(guild.id);

      if (!queue) {
        return interaction.reply('❌ Bot hiện không ở voice channel.');
      }

      queue.destroy();
      deleteQueue(guild.id);
      return interaction.reply('👋 Bot đã rời voice channel.');
    }
  } catch (error) {
    console.error(error);

    const message = '❌ Có lỗi xảy ra. Kiểm tra terminal để xem log chi tiết.';

    if (interaction.deferred || interaction.replied) {
      return interaction.editReply(message).catch(() => {});
    }

    return interaction.reply({ content: message, ephemeral: true }).catch(() => {});
  }
});

client.login(process.env.TOKEN);
