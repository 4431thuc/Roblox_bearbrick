'use strict';
// Âm thanh thủ tục (Web Audio API): SoundEngine + instance `sound`. Hiệu ứng SFX và nhạc nền theo theme/mode.

// ==========================================
// 1. PURE CODE WEB AUDIO API SOUND ENGINE
// ==========================================
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.masterGain = null;
        this.musicBus = null;
        this.musicTimer = null;
        this.musicTrackKey = '';
        this.musicStep = 0;
        this.musicTheme = 'galaxy';
        this.musicMode = 'menu';
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.muted ? 0 : 0.36;
            this.masterGain.connect(this.ctx.destination);
            this.musicBus = this.ctx.createGain();
            this.musicBus.gain.value = 0;
            this.musicBus.connect(this.masterGain);
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        if (this.ctx) this.syncBackgroundMusic(this.musicTheme, this.musicMode);
    }

    toggleMute() {
        this.init();
        this.muted = !this.muted;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.36, this.ctx.currentTime, 0.02);
        }
        this.syncBackgroundMusic(this.musicTheme, this.musicMode);
        return this.muted;
    }

    syncBackgroundMusic(theme, mode) {
        this.musicTheme = theme === 'noel' ? 'noel' : 'galaxy';
        // 'office': chế độ Cờ công sở tự phát nhạc riêng (js/modes/office/audio/audio.js), nhạc chính im
        this.musicMode = mode === 'bomber' ? 'bomber' : mode === 'playing' ? 'playing' : mode === 'office' ? 'office' : 'menu';
        const trackKey = `${this.musicTheme}:${this.musicMode}`;
        if (!this.ctx || !this.musicBus) return;

        if (this.muted || this.musicMode === 'office') {
            if (this.musicTimer !== null) clearTimeout(this.musicTimer);
            this.musicTimer = null;
            this.musicTrackKey = '';
            this.musicBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
            return;
        }
        if (this.musicTrackKey === trackKey && this.musicTimer !== null) return;

        if (this.musicTimer !== null) clearTimeout(this.musicTimer);
        const changingTrack = Boolean(this.musicTrackKey && this.musicTrackKey !== trackKey);
        this.musicTrackKey = trackKey;
        this.musicStep = 0;
        this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
        if (changingTrack) {
            this.musicBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
            this.musicTimer = setTimeout(() => {
                if (!this.ctx || this.muted || this.musicTrackKey !== trackKey) return;
                this.musicBus.gain.setTargetAtTime(0.72, this.ctx.currentTime, 0.3);
                this.scheduleMusicStep(trackKey);
            }, 140);
        } else {
            this.musicBus.gain.setTargetAtTime(0.72, this.ctx.currentTime, 0.35);
            this.scheduleMusicStep(trackKey);
        }
    }

    scheduleMusicStep(trackKey) {
        if (!this.ctx || this.muted || this.musicTrackKey !== trackKey) return;

        const isNoel = this.musicTheme === 'noel';
        const isBomber = this.musicMode === 'bomber';
        const isPlaying = this.musicMode !== 'menu';
        const bpm = isBomber
            ? 128
            : isPlaying
            ? (isNoel ? 126 : 116)
            : (isNoel ? 82 : 68);
        const beat = 60 / bpm;
        const step = this.musicStep++;
        const now = this.ctx.currentTime + 0.025;
        const galaxyLobby = [0, 3, 7, 10, 7, 5, 3, 5];
        const galaxyGame = [0, 3, 5, 7, 10, 7, 5, 12, 10, 7, 5, 3, 7, 10, 12, 7];
        const bomberGame = [0, 3, 5, 10, 7, 5, 2, 3, 0, 3, 7, 10, 5, 3, 2, 7];
        const noelLobby = [0, 4, 7, 9, 7, 4, 2, 4];
        const noelGame = [0, 4, 7, 9, 11, 9, 7, 4, 2, 4, 7, 11, 9, 7, 4, 2];
        const phrase = isBomber
            ? bomberGame
            : isNoel
                ? (isPlaying ? noelGame : noelLobby)
                : (isPlaying ? galaxyGame : galaxyLobby);
        const semitone = phrase[step % phrase.length];
        const root = isBomber ? 110 : isNoel ? (isPlaying ? 164.81 : 130.81) : (isPlaying ? 146.83 : 196);
        const leadOctave = isBomber ? 2 : isPlaying ? 2 : 1;
        const leadFrequency = root * Math.pow(2, (semitone + leadOctave * 12) / 12);
        const leadType = isBomber ? 'square' : isNoel ? 'triangle' : 'sine';
        this.playMusicNote(leadFrequency, now, beat * (isPlaying ? 0.72 : 1.25), leadType, isBomber ? 0.055 : isPlaying ? 0.105 : 0.055);

        if (step % 4 === 0) {
            const chordShift = Math.floor(step / 8) % 2 === 0 ? 0 : (isNoel ? 5 : 3);
            const chordRoot = root * Math.pow(2, chordShift / 12);
            this.playMusicNote(chordRoot * 0.5, now, beat * 3.6, 'sine', isPlaying ? 0.11 : 0.065);
            this.playMusicNote(chordRoot * Math.pow(2, 7 / 12), now, beat * 2.8, 'triangle', isPlaying ? 0.035 : 0.025);
        }

        if (isNoel && step % 2 === 0) {
            this.playMusicNote(leadFrequency * 2, now + beat * 0.12, beat * 0.42, 'sine', isPlaying ? 0.075 : 0.045);
        }
        if (isPlaying && step % 4 === 0) this.playMusicKick(now, 0.12);
        if (isPlaying && step % 4 === 2) this.playMusicTick(now, isNoel ? 1450 : 980, 0.035);

        this.musicTimer = setTimeout(() => this.scheduleMusicStep(trackKey), beat * 1000);
    }

    playMusicNote(frequency, startTime, duration, waveform, volume) {
        const oscillator = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        oscillator.type = waveform;
        oscillator.frequency.setValueAtTime(frequency, startTime);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(waveform === 'sine' ? 1800 : 2800, startTime);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(volume, startTime + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        oscillator.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicBus);
        oscillator.start(startTime);
        oscillator.stop(startTime + duration + 0.03);
    }

    playMusicKick(startTime, volume) {
        const oscillator = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(105, startTime);
        oscillator.frequency.exponentialRampToValueAtTime(48, startTime + 0.14);
        gain.gain.setValueAtTime(volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);
        oscillator.connect(gain);
        gain.connect(this.musicBus);
        oscillator.start(startTime);
        oscillator.stop(startTime + 0.17);
    }

    playMusicTick(startTime, frequency, volume) {
        const oscillator = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(frequency, startTime);
        gain.gain.setValueAtTime(volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);
        oscillator.connect(gain);
        gain.connect(this.musicBus);
        oscillator.start(startTime);
        oscillator.stop(startTime + 0.06);
    }

    playJump() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(530, now + 0.16);
        gain.gain.setValueAtTime(0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.19);
    }

    playStep() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const pitch = 115 + Math.random() * 35;
        osc.frequency.setValueAtTime(pitch, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.06);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.065);
    }

    playShoot() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1020, now);
        osc.frequency.exponentialRampToValueAtTime(145, now + 0.16);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3400, now);
        filter.frequency.exponentialRampToValueAtTime(460, now + 0.16);

        gain.gain.setValueAtTime(0.55, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.17);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.18);
    }

    playLightning() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const duration = 0.24;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const env = Math.pow(1 - i / bufferSize, 1.75);
            const snap = Math.random() > 0.84 ? 1.0 : 0.35;
            data[i] = (Math.random() * 2 - 1) * env * snap;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const bandpass = this.ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.setValueAtTime(2450, now);
        bandpass.Q.value = 1.6;

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.85, now);
        nGain.gain.exponentialRampToValueAtTime(0.01, now + duration);

        noise.connect(bandpass);
        bandpass.connect(nGain);
        nGain.connect(this.masterGain);
        noise.start(now);

        const arcOsc = this.ctx.createOscillator();
        const arcGain = this.ctx.createGain();
        arcOsc.type = 'sawtooth';
        arcOsc.frequency.setValueAtTime(1680, now);
        arcOsc.frequency.exponentialRampToValueAtTime(210, now + 0.19);
        arcGain.gain.setValueAtTime(0.32, now);
        arcGain.gain.exponentialRampToValueAtTime(0.005, now + 0.2);

        arcOsc.connect(arcGain);
        arcGain.connect(this.masterGain);
        arcOsc.start(now);
        arcOsc.stop(now + 0.21);
    }

    playThrow() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(175, now + 0.26);
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.38, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.27);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.28);
    }

    playBombExplosion() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(160, now);
        subOsc.frequency.exponentialRampToValueAtTime(30, now + 0.45);
        subGain.gain.setValueAtTime(0.95, now);
        subGain.gain.exponentialRampToValueAtTime(0.005, now + 0.48);
        subOsc.connect(subGain);
        subGain.connect(this.masterGain);
        subOsc.start(now);
        subOsc.stop(now + 0.5);

        const duration = 0.42;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1850, now);
        filter.frequency.exponentialRampToValueAtTime(220, now + duration);

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.75, now);
        nGain.gain.exponentialRampToValueAtTime(0.01, now + duration);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.masterGain);
        noise.start(now);
    }

    playHit(isTargetKill = false) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        const bufferSize = Math.floor(this.ctx.sampleRate * 0.15);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(isTargetKill ? 1220 : 760, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(isTargetKill ? 0.65 : 0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        noise.start(now);

        if (isTargetKill) {
            const chime = this.ctx.createOscillator();
            const cGain = this.ctx.createGain();
            chime.type = 'square';
            chime.frequency.setValueAtTime(440, now);
            chime.frequency.setValueAtTime(660, now + 0.06);
            cGain.gain.setValueAtTime(0.25, now);
            cGain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
            chime.connect(cGain);
            cGain.connect(this.masterGain);
            chime.start(now);
            chime.stop(now + 0.19);
        }
    }

    playStarCollect() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const notes = [587.33, 739.99, 880, 1174.66];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            const t = now + i * 0.055;
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.35, t);
            gain.gain.exponentialRampToValueAtTime(0.008, t + 0.22);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(t);
            osc.stop(t + 0.23);
        });
    }

    playWarningBeep() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(920, now);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.09);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    playDamage() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.28);
        gain.gain.setValueAtTime(0.65, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.32);
    }

    playLose() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        [196, 155.56, 116.54].forEach((frequency, index) => {
            const start = now + index * 0.16;
            const oscillator = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            oscillator.type = 'triangle';
            oscillator.frequency.setValueAtTime(frequency, start);
            oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.72, start + 0.28);
            gain.gain.setValueAtTime(0.25, start);
            gain.gain.exponentialRampToValueAtTime(0.008, start + 0.32);
            oscillator.connect(gain);
            gain.connect(this.masterGain);
            oscillator.start(start);
            oscillator.stop(start + 0.34);
        });
    }

    playVictory() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const chord = [523.25, 659.25, 783.99, 1046.50, 1318.51];
        chord.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            const t = now + idx * 0.08;
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(0.38, t);
            gain.gain.exponentialRampToValueAtTime(0.008, t + 0.45);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(t);
            osc.stop(t + 0.46);
        });
    }

    playGameVictory() {
        this.playVictory();
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        [0, 0.18, 0.36].forEach((delay, index) => {
            const oscillator = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gain = this.ctx.createGain();
            const start = now + delay;
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(280 + index * 35, start);
            oscillator.frequency.exponentialRampToValueAtTime(520 + index * 45, start + 0.48);
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(820, start);
            filter.Q.value = 0.8;
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.linearRampToValueAtTime(0.055, start + 0.12);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
            oscillator.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain);
            oscillator.start(start);
            oscillator.stop(start + 0.74);
        });
        const crackleDuration = 0.48;
        const crackleBuffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * crackleDuration), this.ctx.sampleRate);
        const crackleData = crackleBuffer.getChannelData(0);
        for (let i = 0; i < crackleData.length; i++) {
            crackleData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / crackleData.length, 1.4);
        }
        const crackle = this.ctx.createBufferSource();
        const crackleFilter = this.ctx.createBiquadFilter();
        const crackleGain = this.ctx.createGain();
        crackle.buffer = crackleBuffer;
        crackleFilter.type = 'highpass';
        crackleFilter.frequency.setValueAtTime(1250, now);
        crackleGain.gain.setValueAtTime(0.16, now + 0.14);
        crackleGain.gain.exponentialRampToValueAtTime(0.001, now + crackleDuration);
        crackle.connect(crackleFilter);
        crackleFilter.connect(crackleGain);
        crackleGain.connect(this.masterGain);
        crackle.start(now + 0.14);
        crackle.stop(now + crackleDuration);
    }
}

const sound = new SoundEngine();
