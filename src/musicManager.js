const {
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
  getVoiceConnection,
  joinVoiceChannel,
  NoSubscriberBehavior,
  VoiceConnectionStatus
} = require('@discordjs/voice');

const play = require('play-dl');

class MusicQueue {
  constructor({ guild, textChannel, voiceChannel }) {
    this.guild = guild;
    this.textChannel = textChannel;
    this.voiceChannel = voiceChannel;
    this.connection = null;
    this.player = createAudioPlayer({
      behaviors: {
        noSubscriber: NoSubscriberBehavior.Play
      }
    });
    this.songs = [];
    this.currentSong = null;
    this.isPlaying = false;
    this.isStopped = false;

    this.player.on(AudioPlayerStatus.Idle, () => {
      this.currentSong = null;
      this.isPlaying = false;

      if (!this.isStopped) {
        this.playNext().catch(error => {
          console.error('Player idle error:', error);
          this.textChannel.send('❌ Có lỗi khi phát bài tiếp theo.').catch(() => {});
        });
      }
    });

    this.player.on('error', error => {
      console.error('Audio player error:', error);
      this.textChannel.send('❌ Bài này bị lỗi stream, mình bỏ qua bài tiếp theo nhé.').catch(() => {});
      this.currentSong = null;
      this.isPlaying = false;
      this.playNext().catch(() => {});
    });
  }

  async connect() {
    if (this.connection) return this.connection;

    this.connection = joinVoiceChannel({
      channelId: this.voiceChannel.id,
      guildId: this.guild.id,
      adapterCreator: this.guild.voiceAdapterCreator,
      selfDeaf: true
    });

    this.connection.subscribe(this.player);

    this.connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(this.connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(this.connection, VoiceConnectionStatus.Connecting, 5_000)
        ]);
      } catch {
        this.destroy();
      }
    });

    await entersState(this.connection, VoiceConnectionStatus.Ready, 20_000);
    return this.connection;
  }

  addSong(song) {
    this.songs.push(song);
  }

  async playNext() {
    if (this.songs.length === 0) {
      this.isPlaying = false;
      return;
    }

    this.isStopped = false;
    const song = this.songs.shift();
    this.currentSong = song;

    let stream;

    try {
      stream = await play.stream(song.url, {
        discordPlayerCompatibility: true
      });
    } catch (error) {
      console.error('play.stream error:', error);
      this.textChannel.send(`⚠️ Không phát được: **${song.title}**. Mình bỏ qua bài này.`).catch(() => {});
      return this.playNext();
    }

    const resource = createAudioResource(stream.stream, {
      inputType: stream.type,
      metadata: song
    });

    this.player.play(resource);
    this.isPlaying = true;

    await this.textChannel.send(`🎶 Đang phát: **${song.title}**\n${song.url}`).catch(() => {});
  }

  pause() {
    return this.player.pause();
  }

  resume() {
    return this.player.unpause();
  }

  skip() {
    this.player.stop(true);
  }

  stop() {
    this.isStopped = true;
    this.songs = [];
    this.currentSong = null;
    this.isPlaying = false;
    this.player.stop(true);
  }

  destroy() {
    this.stop();

    const existingConnection = getVoiceConnection(this.guild.id);
    if (existingConnection) {
      existingConnection.destroy();
    }

    this.connection = null;
  }
}

const queues = new Map();

function getQueue(guildId) {
  return queues.get(guildId);
}

function createQueue({ guild, textChannel, voiceChannel }) {
  let queue = queues.get(guild.id);

  if (!queue) {
    queue = new MusicQueue({ guild, textChannel, voiceChannel });
    queues.set(guild.id, queue);
  } else {
    queue.textChannel = textChannel;
    queue.voiceChannel = voiceChannel;
  }

  return queue;
}

function deleteQueue(guildId) {
  queues.delete(guildId);
}

async function resolveSong(query, requestedBy) {
  const isUrl = play.yt_validate(query) === 'video';
  const isPlaylist = play.yt_validate(query) === 'playlist';

  if (isPlaylist) {
    const playlist = await play.playlist_info(query, { incomplete: true });
    const videos = await playlist.all_videos();

    return {
      type: 'playlist',
      title: playlist.title,
      songs: videos
        .filter(video => video.url && video.title)
        .map(video => ({
          title: video.title,
          url: video.url,
          duration: video.durationRaw || 'Không rõ',
          requestedBy
        }))
    };
  }

  if (isUrl) {
    const info = await play.video_basic_info(query);
    const video = info.video_details;

    return {
      type: 'song',
      song: {
        title: video.title,
        url: video.url,
        duration: video.durationRaw || 'Không rõ',
        requestedBy
      }
    };
  }

  const results = await play.search(query, {
    limit: 1,
    source: { youtube: 'video' }
  });

  if (!results.length) return null;

  const video = results[0];

  return {
    type: 'song',
    song: {
      title: video.title,
      url: video.url,
      duration: video.durationRaw || 'Không rõ',
      requestedBy
    }
  };
}

module.exports = {
  createQueue,
  deleteQueue,
  getQueue,
  resolveSong
};
