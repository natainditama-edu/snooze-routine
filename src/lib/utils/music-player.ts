import type { BuiltinSynthId, MusicPlatform } from "../types";

export interface ParsedMusicSource {
  valid: boolean;
  platform: MusicPlatform;
  kind: "track" | "playlist";
  embedUrl: string;
  cleanUrl: string;
}

export function parseMusicUrl(rawInput: string): ParsedMusicSource | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("builtin://")) {
    return {
      valid: true,
      platform: "builtin",
      kind: "track",
      embedUrl: trimmed,
      cleanUrl: trimmed,
    };
  }

  const spotifyUriMatch = /^spotify:(track|playlist|album|artist|episode|show):([a-zA-Z0-9]+)$/i.exec(trimmed);
  if (spotifyUriMatch) {
    const kindSeg = spotifyUriMatch[1].toLowerCase();
    const itemId = spotifyUriMatch[2];
    const isPlaylistLike = kindSeg === "playlist" || kindSeg === "album" || kindSeg === "artist" || kindSeg === "show";
    return {
      valid: true,
      platform: "spotify",
      kind: isPlaylistLike ? "playlist" : "track",
      embedUrl: `https://open.spotify.com/embed/${kindSeg}/${itemId}?utm_source=generator&theme=0`,
      cleanUrl: `https://open.spotify.com/${kindSeg}/${itemId}`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();

  if (host === "open.spotify.com" || host === "play.spotify.com") {
    let segments = parsed.pathname
      .split("/")
      .filter(Boolean)
      .filter((seg) => !seg.startsWith("intl-"));

    if (segments[0] === "embed") {
      segments = segments.slice(1);
    }
    if (segments[0] === "user" && segments.length >= 3) {
      segments = segments.slice(2);
    }

    const kindSeg = segments[0]?.toLowerCase();
    const itemId = segments[1];
    if (itemId && /^[a-zA-Z0-9]+$/.test(itemId) && (kindSeg === "track" || kindSeg === "playlist" || kindSeg === "album" || kindSeg === "artist" || kindSeg === "episode" || kindSeg === "show")) {
      const isPlaylistLike = kindSeg === "playlist" || kindSeg === "album" || kindSeg === "artist" || kindSeg === "show";
      return {
        valid: true,
        platform: "spotify",
        kind: isPlaylistLike ? "playlist" : "track",
        embedUrl: `https://open.spotify.com/embed/${kindSeg}/${itemId}?utm_source=generator&theme=0`,
        cleanUrl: `https://open.spotify.com/${kindSeg}/${itemId}`,
      };
    }
    return null;
  }

  if (host === "music.youtube.com" || host === "www.youtube.com" || host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
    const isYtMusic = host === "music.youtube.com";
    const listId = parsed.searchParams.get("list");
    let videoId = parsed.searchParams.get("v");

    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (parsed.pathname.startsWith("/embed/") || parsed.pathname.startsWith("/shorts/") || parsed.pathname.startsWith("/live/")) {
      videoId = parsed.pathname.split("/")[2] ?? null;
    }

    const safeVideoId = videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId) ? videoId : null;
    const safeListId = listId && /^[a-zA-Z0-9_-]{6,120}$/.test(listId) ? listId : null;
    const isAutoMixList = safeListId ? /^(RD|LL|WL)/.test(safeListId) : false;

    if (safeListId && (!safeVideoId || parsed.pathname.startsWith("/playlist"))) {
      return {
        valid: true,
        platform: isYtMusic ? "ytmusic" : "youtube",
        kind: "playlist",
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(safeListId)}&autoplay=1&rel=0&playsinline=1`,
        cleanUrl: trimmed,
      };
    }

    if (safeVideoId) {
      const embeddableList = safeListId && !isAutoMixList ? safeListId : null;
      const listQuery = embeddableList ? `&list=${encodeURIComponent(embeddableList)}` : "";
      return {
        valid: true,
        platform: isYtMusic ? "ytmusic" : "youtube",
        kind: embeddableList ? "playlist" : "track",
        embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(safeVideoId)}?autoplay=1&rel=0&playsinline=1${listQuery}`,
        cleanUrl: trimmed,
      };
    }
    return null;
  }

  if (host === "music.apple.com" || host === "embed.music.apple.com") {
    const cleanPath = parsed.pathname.replace(/[^a-zA-Z0-9/_.-]/g, "");
    const hasValidSection = /\/(song|album|playlist|station|music-video)\//.test(cleanPath);
    if (!hasValidSection) {
      return null;
    }
    const songParam = parsed.searchParams.get("i");
    const safeSongParam = songParam && /^[0-9]+$/.test(songParam) ? songParam : null;
    const query = safeSongParam ? `?i=${safeSongParam}&theme=dark` : "?theme=dark";
    const isSingleTrack = cleanPath.includes("/song/") || cleanPath.includes("/music-video/") || Boolean(safeSongParam);

    return {
      valid: true,
      platform: "applemusic",
      kind: isSingleTrack ? "track" : "playlist",
      embedUrl: `https://embed.music.apple.com${cleanPath}${query}`,
      cleanUrl: trimmed,
    };
  }

  if (host === "soundcloud.com" || host === "m.soundcloud.com") {
    const isSet = parsed.pathname.includes("/sets/");
    return {
      valid: true,
      platform: "soundcloud",
      kind: isSet ? "playlist" : "track",
      embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(trimmed)}&color=%235E6AD2&auto_play=false&hide_related=true&show_comments=false&visual=false`,
      cleanUrl: trimmed,
    };
  }

  if (/\.(mp3|ogg|wav|m4a)(\?.*)?$/i.test(parsed.pathname)) {
    return {
      valid: true,
      platform: "audio",
      kind: "track",
      embedUrl: trimmed,
      cleanUrl: trimmed,
    };
  }

  return null;
}

export class MellowSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private activeNodes: AudioNode[] = [];
  private isPlaying = false;

  public start(synthId: BuiltinSynthId = "midnight-piano", volume = 0.25): void {
    this.stopImmediate();
    if (typeof window === "undefined") return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.02, Math.min(volume, 0.5)), ctx.currentTime + 1.5);
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    this.isPlaying = true;

    if (synthId === "velvet-rain") {
      this.startVelvetRain(ctx, master);
    } else if (synthId === "deep-violet") {
      this.startDeepVioletDrone(ctx, master);
    } else {
      this.startMidnightChords(ctx, master);
    }
  }

  private startMidnightChords(ctx: AudioContext, dest: AudioNode): void {
    const progressions = [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63],
      [130.81, 164.81, 196.0, 246.94],
    ];
    let step = 0;

    const playChord = () => {
      if (!this.isPlaying || !this.ctx) return;
      const freqs = progressions[step % progressions.length];
      step += 1;
      const now = ctx.currentTime;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(680, now);
      filter.connect(dest);

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);

        env.gain.setValueAtTime(0.0001, now + idx * 0.12);
        env.gain.linearRampToValueAtTime(0.14, now + idx * 0.12 + 0.9);
        env.gain.exponentialRampToValueAtTime(0.0008, now + 4.6);

        osc.connect(env);
        env.connect(filter);
        osc.start(now + idx * 0.12);
        osc.stop(now + 4.8);
      });
    };

    playChord();
    this.chordTimer = window.setInterval(playChord, 4600);
  }

  private startVelvetRain(ctx: AudioContext, dest: AudioNode): void {
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = ((i * 9301 + 49297) % 233280) / 233280 - 0.5;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      output[i] = (b0 + b1 + b2) * 0.5;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, ctx.currentTime);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.35, ctx.currentTime);

    noise.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(dest);
    noise.start();

    const padOsc = ctx.createOscillator();
    const padGain = ctx.createGain();
    padOsc.type = "sine";
    padOsc.frequency.setValueAtTime(174.61, ctx.currentTime);
    padGain.gain.setValueAtTime(0.08, ctx.currentTime);
    padOsc.connect(padGain);
    padGain.connect(dest);
    padOsc.start();

    this.activeNodes.push(noise, padOsc);
  }

  private startDeepVioletDrone(ctx: AudioContext, dest: AudioNode): void {
    const freqs = [108, 162, 216];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      gain.gain.setValueAtTime(0.11, ctx.currentTime);
      osc.connect(gain);
      gain.connect(dest);
      osc.start();
      this.activeNodes.push(osc);
    });
  }

  public fadeOutAndStop(fadeSeconds = 1.8): void {
    if (!this.ctx || !this.masterGain || !this.isPlaying) {
      this.stopImmediate();
      return;
    }
    this.isPlaying = false;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
      const closingCtx = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      this.activeNodes = [];
      window.setTimeout(
        () => {
          closingCtx.close().catch(() => undefined);
        },
        fadeSeconds * 1000 + 150,
      );
    } catch {
      this.stopImmediate();
    }
  }

  public stopImmediate(): void {
    this.isPlaying = false;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    this.activeNodes = [];
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
    this.masterGain = null;
  }
}
