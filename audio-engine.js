/**
 * 纯代码治愈系音景与实物触感音效引擎 (CozyAudioEngine)
 * 零外部音频文件依赖，基于 Web Audio API 实时合成：
 * 1. 窗外自然声（随木窗「关窗隔音闷响 / 微开一缝 / 半开清透」实时改变低通滤波频率与音量！）
 * 2. 窗台橘猫呼吸式呼噜声 + 摸头小奶音
 * 3. 木芯香薰蜡烛温暖底噪与细碎木柴噼啪声
 * 4. 复古木质收音机三套生成式治愈频道（木吉他与风琴 / 雨后八音盒 / 深夜黑胶电钢琴）
 * 5. 全套实物操作拟音（拉绳咔哒、推木窗摩擦、玻璃风铃、火柴点燃与吹灭、注水泡茶、纸笔沙沙）
 */
(function () {
  class CozyAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.reverbSend = null;
      this.noiseBuffer = null;

      // 当前场景声音状态
      this.weather = 'sunny';       // 'sunny' | 'rain' | 'night'
      this.windowState = 'cracked'; // 'closed' | 'cracked' | 'open'
      this.catPurring = false;
      this.candleLit = false;
      this.radioChannel = 0;        // 0: OFF, 1: 午后木吉他, 2: 雨后八音盒, 3: 深夜电钢琴
      this.radioVolLevel = 1;       // 0: 轻柔, 1: 适中, 2: 饱满

      // 持续层节点引用
      this.outdoorNodes = null;
      this.catNodes = null;
      this.candleNodes = null;
      this.vinylCrackleGain = null;

      // 定时生成循环器
      this._musicTimer = null;
      this._birdCricketTimer = null;
      this._crackleTimer = null;
      this._chordStep = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();

        // 主总线：柔和压缩 + 温暖高频滚降
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 24;
        compressor.ratio.value = 4;

        const warmFilter = this.ctx.createBiquadFilter();
        warmFilter.type = 'lowpass';
        warmFilter.frequency.value = 9200;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.85;

        // 温暖木屋空间回声发送总线
        this.reverbSend = this.ctx.createDelay(1.0);
        this.reverbSend.delayTime.value = 0.23;
        const reverbFeedback = this.ctx.createGain();
        reverbFeedback.gain.value = 0.28;
        const reverbTone = this.ctx.createBiquadFilter();
        reverbTone.type = 'lowpass';
        reverbTone.frequency.value = 2100;

        this.reverbSend.connect(reverbTone);
        reverbTone.connect(reverbFeedback);
        reverbFeedback.connect(this.reverbSend);
        reverbTone.connect(this.masterGain);

        this.masterGain.connect(warmFilter);
        warmFilter.connect(compressor);
        compressor.connect(this.ctx.destination);

        this.noiseBuffer = this._createPinkNoiseBuffer(4);
        this._setupContinuousLayers();
        this._startTimers();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return true;
    }

    // 生成平顺温暖的粉红噪声音频缓冲
    _createPinkNoiseBuffer(seconds) {
      const length = this.ctx.sampleRate * seconds;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.042;
        b6 = white * 0.115926;
      }
      return buffer;
    }

    _setupContinuousLayers() {
      const now = this.ctx.currentTime;

      // 1. 窗外自然环境层（风声/雨声共用粉红噪声源 + 玻璃开合滤波器）
      const outSrc = this.ctx.createBufferSource();
      outSrc.buffer = this.noiseBuffer;
      outSrc.loop = true;

      const weatherBand = this.ctx.createBiquadFilter();
      weatherBand.type = 'bandpass';
      weatherBand.frequency.value = 520;
      weatherBand.Q.value = 0.55;

      const windowLowpass = this.ctx.createBiquadFilter();
      windowLowpass.type = 'lowpass';
      windowLowpass.frequency.value = 1800;

      const outGain = this.ctx.createGain();
      outGain.gain.setValueAtTime(0.08, now);

      outSrc.connect(weatherBand);
      weatherBand.connect(windowLowpass);
      windowLowpass.connect(outGain);
      outGain.connect(this.masterGain);
      outSrc.start();

      this.outdoorNodes = { weatherBand, windowLowpass, outGain };

      // 2. 猫咪呼吸式呼噜声层
      const purrOsc1 = this.ctx.createOscillator();
      purrOsc1.type = 'triangle';
      purrOsc1.frequency.value = 27.5;

      const purrOsc2 = this.ctx.createOscillator();
      purrOsc2.type = 'sine';
      purrOsc2.frequency.value = 55;

      // 模拟一呼一吸的慢速包络调制 (0.24 Hz)
      const breatheLfo = this.ctx.createOscillator();
      breatheLfo.type = 'sine';
      breatheLfo.frequency.value = 0.24;

      const lfoDepth = this.ctx.createGain();
      lfoDepth.gain.value = 0.045;

      const purrSubMix = this.ctx.createGain();
      purrSubMix.gain.value = 0.055;
      breatheLfo.connect(lfoDepth);
      lfoDepth.connect(purrSubMix.gain);

      const purrFilter = this.ctx.createBiquadFilter();
      purrFilter.type = 'lowpass';
      purrFilter.frequency.value = 155;

      const purrMaster = this.ctx.createGain();
      purrMaster.gain.value = 0;

      purrOsc1.connect(purrFilter);
      purrOsc2.connect(purrFilter);
      purrFilter.connect(purrSubMix);
      purrSubMix.connect(purrMaster);
      purrMaster.connect(this.masterGain);

      purrOsc1.start();
      purrOsc2.start();
      breatheLfo.start();
      this.catNodes = { purrMaster };

      // 3. 木芯蜡烛暖底噪层
      const hearthSrc = this.ctx.createBufferSource();
      hearthSrc.buffer = this.noiseBuffer;
      hearthSrc.loop = true;

      const hearthFilter = this.ctx.createBiquadFilter();
      hearthFilter.type = 'lowpass';
      hearthFilter.frequency.value = 260;

      const hearthGain = this.ctx.createGain();
      hearthGain.gain.value = 0;

      hearthSrc.connect(hearthFilter);
      hearthFilter.connect(hearthGain);
      hearthGain.connect(this.masterGain);
      hearthSrc.start();
      this.candleNodes = { hearthGain };

      // 4. 黑胶轻微底噪（仅电台第3频道微微开启）
      const vinylSrc = this.ctx.createBufferSource();
      vinylSrc.buffer = this.noiseBuffer;
      vinylSrc.loop = true;
      const vinylFilter = this.ctx.createBiquadFilter();
      vinylFilter.type = 'bandpass';
      vinylFilter.frequency.value = 1900;
      vinylFilter.Q.value = 1.2;
      this.vinylCrackleGain = this.ctx.createGain();
      this.vinylCrackleGain.gain.value = 0;
      vinylSrc.connect(vinylFilter);
      vinylFilter.connect(this.vinylCrackleGain);
      this.vinylCrackleGain.connect(this.masterGain);
      vinylSrc.start();

      this._applyOutdoorSound();
    }

    _applyOutdoorSound() {
      if (!this.ctx || !this.outdoorNodes) return;
      const now = this.ctx.currentTime;
      const { weatherBand, windowLowpass, outGain } = this.outdoorNodes;

      // 玻璃窗隔音效果：关窗时只剩低沉温柔的窗外闷声；推开窗后高频细节清晰透入
      let cutoff = 1850;
      let winMul = 0.52;
      if (this.windowState === 'closed') {
        cutoff = 420;
        winMul = 0.17;
      } else if (this.windowState === 'open') {
        cutoff = 5200;
        winMul = 0.95;
      }

      let baseVol = 0.11;
      let bandFreq = 460;
      let bandQ = 0.6;

      if (this.weather === 'sunny') {
        baseVol = 0.09;   // 晴日轻柔微风拂叶
        bandFreq = 420;
        bandQ = 0.7;
      } else if (this.weather === 'rain') {
        baseVol = 0.34;   // 淅沥治愈雨声
        bandFreq = 980;
        bandQ = 0.42;
      } else if (this.weather === 'night') {
        baseVol = 0.085;  // 静谧晚风
        bandFreq = 360;
        bandQ = 0.8;
      }

      weatherBand.frequency.setTargetAtTime(bandFreq, now, 0.45);
      weatherBand.Q.setTargetAtTime(bandQ, now, 0.45);
      windowLowpass.frequency.setTargetAtTime(cutoff, now, 0.35);
      outGain.gain.setTargetAtTime(baseVol * winMul, now, 0.4);
    }

    updateSceneAudio({ weather, windowState, catPurring, candleLit, radioChannel, radioVolLevel }) {
      if (weather !== undefined) this.weather = weather;
      if (windowState !== undefined) this.windowState = windowState;
      if (catPurring !== undefined) this.catPurring = catPurring;
      if (candleLit !== undefined) this.candleLit = candleLit;
      if (radioChannel !== undefined) this.radioChannel = radioChannel;
      if (radioVolLevel !== undefined) this.radioVolLevel = radioVolLevel;

      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      this._applyOutdoorSound();

      if (this.catNodes) {
        this.catNodes.purrMaster.gain.setTargetAtTime(this.catPurring ? 1.0 : 0, now, 0.35);
      }

      if (this.candleNodes) {
        this.candleNodes.hearthGain.gain.setTargetAtTime(this.candleLit ? 0.18 : 0, now, 0.35);
      }

      if (this.vinylCrackleGain) {
        const vinylOn = this.radioChannel === 3 ? 0.022 * this._getRadioMultiplier() : 0;
        this.vinylCrackleGain.gain.setTargetAtTime(vinylOn, now, 0.3);
      }
    }

    _getRadioMultiplier() {
      return [0.52, 0.92, 1.35][this.radioVolLevel] || 0.92;
    }

    _startTimers() {
      // 1. 晴日鸟鸣 / 星夜虫鸣随机点缀
      this._birdCricketTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const winScale = this.windowState === 'closed' ? 0.22 : this.windowState === 'cracked' ? 0.6 : 1.0;

        if (this.weather === 'sunny' && Math.random() < 0.52) {
          this._playBirdTweet(winScale);
        } else if (this.weather === 'night' && Math.random() < 0.68) {
          this._playSoftCricket(winScale);
        }
      }, 2900);

      // 2. 木芯蜡烛微小的木柴噼啪声 & 黑胶偶发豆声
      this._crackleTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        if (this.candleLit && Math.random() < 0.65) {
          this._playWoodPop(0.06 + Math.random() * 0.06);
        }
        if (this.radioChannel === 3 && Math.random() < 0.35) {
          this._playWoodPop(0.022 * this._getRadioMultiplier());
        }
      }, 420);

      // 3. 复古电台生成式治愈音乐步进器
      this._musicTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running' || this.radioChannel === 0) return;
        this._stepGenerativeRadio();
      }, 2600);
    }

    // 晴日远处清脆双音小鸟鸣叫
    _playBirdTweet(scale) {
      const now = this.ctx.currentTime;
      const base = 1760 + Math.random() * 520;
      [0, 0.14].forEach((offset, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const f = base * (idx === 0 ? 1 : 1.18);
        osc.frequency.setValueAtTime(f, now + offset);
        osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + offset + 0.06);
        osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + offset + 0.12);

        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.026 * scale, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.13);

        osc.connect(gain);
        gain.connect(this.reverbSend);
        gain.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
      });
    }

    // 星夜草丛轻柔虫鸣
    _playSoftCricket(scale) {
      const now = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t0 = now + i * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 3920;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.012 * scale, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.048);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t0);
        osc.stop(t0 + 0.055);
      }
    }

    // 木芯蜡烛细碎温暖噼啪声
    _playWoodPop(amp) {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400 + Math.random() * 1900;
      filter.Q.value = 3.5;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, Math.random() * 2, 0.03);
    }

    // 生成式治愈电台：三套温暖和弦与随机五声旋律装饰
    _stepGenerativeRadio() {
      const mul = this._getRadioMultiplier();
      const step = this._chordStep % 4;
      this._chordStep++;

      if (this.radioChannel === 1) {
        // CH.1 午后木吉他与暖风琴 (Fmaj7 - Cmaj7 - Dm9 - Bbmaj7)
        const chords = [
          [174.61, 220.00, 261.63, 329.63, 392.00],
          [130.81, 196.00, 246.94, 293.66, 329.63],
          [146.83, 220.00, 261.63, 329.63, 392.00],
          [116.54, 174.61, 220.00, 261.63, 349.23]
        ];
        const notes = chords[step];
        // 柔和分解拨弦
        notes.forEach((freq, i) => {
          this._playGuitarPluck(freq, i * 0.28 + Math.random() * 0.04, 0.052 * mul);
        });
        if (Math.random() < 0.7) {
          const topNote = notes[3 + Math.floor(Math.random() * 2)] * 2;
          this._playGuitarPluck(topNote, 1.65, 0.036 * mul);
        }
      } else if (this.radioChannel === 2) {
        // CH.2 雨后八音盒 Celesta (吉卜力感清澈五声旋律)
        const boxes = [
          [261.63, 329.63, 392.00, 493.88],
          [220.00, 293.66, 329.63, 440.00],
          [174.61, 261.63, 329.63, 392.00],
          [196.00, 293.66, 392.00, 440.00]
        ];
        const chord = boxes[step];
        const melodyPool = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
        this._playCelestaNote(chord[0] * 2, 0, 0.042 * mul);
        this._playCelestaNote(chord[2] * 2, 0.45, 0.038 * mul);
        this._playCelestaNote(melodyPool[Math.floor(Math.random() * melodyPool.length)], 1.05, 0.046 * mul);
        if (Math.random() < 0.65) {
          this._playCelestaNote(melodyPool[Math.floor(Math.random() * melodyPool.length)], 1.78, 0.038 * mul);
        }
      } else if (this.radioChannel === 3) {
        // CH.3 深夜黑胶电钢琴 Rhodes (慵懒爵士暖和弦)
        const rhodes = [
          [164.81, 246.94, 293.66, 369.99], // Em9
          [146.83, 220.00, 277.18, 329.63], // Dmaj9
          [130.81, 196.00, 246.94, 293.66], // Cmaj9
          [123.47, 185.00, 220.00, 293.66]  // Bm7
        ];
        const chord = rhodes[step];
        chord.forEach((freq, idx) => {
          this._playRhodesTone(freq, idx * 0.045, 2.35, 0.045 * mul);
        });
        if (Math.random() < 0.55) {
          const grace = chord[2] * 2;
          this._playRhodesTone(grace, 1.35, 1.0, 0.028 * mul);
        }
      }
    }

    _playGuitarPluck(freq, delaySec, peakGain) {
      const t = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * 4.5, t);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.4, t + 1.4);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peakGain, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.reverbSend);

      osc.start(t);
      osc.stop(t + 1.95);
    }

    _playCelestaNote(freq, delaySec, peakGain) {
      const t = this.ctx.currentTime + delaySec;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.value = freq;
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2;

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.22, t);
      overtoneGain.gain.exponentialRampToValueAtTime(0.01, t + 0.35);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peakGain, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.75);

      osc1.connect(gain);
      osc2.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.reverbSend);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 1.85);
      osc2.stop(t + 1.85);
    }

    _playRhodesTone(freq, delaySec, duration, peakGain) {
      const t = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const tine = this.ctx.createOscillator();
      const tineGain = this.ctx.createGain();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.value = freq;
      tine.type = 'triangle';
      tine.frequency.value = freq * 2;

      tineGain.gain.setValueAtTime(0.14, t);
      tineGain.gain.exponentialRampToValueAtTime(0.005, t + 0.25);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peakGain, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(gain);
      tine.connect(tineGain);
      tineGain.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.reverbSend);

      osc.start(t);
      tine.start(t);
      osc.stop(t + duration + 0.08);
      tine.stop(t + duration + 0.08);
    }

    /* ==================== 实物交互拟音 (Tactile Foley SFX) ==================== */

    // 1. 拉绳台灯机械“咔哒”声
    playLampClick() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      [0, 0.055].forEach((dt, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 920 : 1280, now + dt);
        osc.frequency.exponentialRampToValueAtTime(260, now + dt + 0.032);
        gain.gain.setValueAtTime(0.14, now + dt);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.035);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + dt);
        osc.stop(now + dt + 0.04);
      });
    }

    // 2. 木格窗推拉滑动声
    playWindowSlide(isClosing) {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isClosing ? 520 : 340, now);
      filter.frequency.linearRampToValueAtTime(isClosing ? 280 : 620, now + 0.26);
      filter.Q.value = 2.0;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, 0.2, 0.3);
    }

    // 3. 晴雨玻璃风铃清脆叮咚声
    playWindChime() {
      if (!this.ensureContext()) return;
      const notes = [1046.5, 1318.5, 1568.0, 1975.5];
      notes.forEach((f, i) => {
        this._playCelestaNote(f, i * 0.075, 0.055);
      });
    }

    // 4. 摸小猫时的温柔呼噜颤音 "mrrp~"
    playCatTrill() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(430, now + 0.26);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    // 5. 收音机旋钮咔哒声
    playKnobClick(pitch = 720) {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.028);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    // 6. 点燃或吹灭木芯蜡烛声
    playCandleToggle(lit) {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(lit ? 1600 : 650, now);
      filter.frequency.exponentialRampToValueAtTime(lit ? 620 : 280, now + 0.24);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, 0.5, 0.28);
    }

    // 7. 泡茶注水与陶杯轻碰声 / 完成时清越茶铃声
    playTeaStart() {
      if (!this.ensureContext()) return;
      // 清润陶杯轻碰 + 温暖茶音
      this._playCelestaNote(587.33, 0, 0.06);
      this._playCelestaNote(880.00, 0.11, 0.05);
    }

    playTeaCompleteBell() {
      if (!this.ensureContext()) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        this._playCelestaNote(freq, i * 0.18, 0.075);
      });
    }

    // 8. 手帐本纸笔沙沙声
    playPencilRustle() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2400;
      filter.Q.value = 1.6;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, 1.0, 0.1);
    }
  }

  window.CozyAudioEngine = CozyAudioEngine;
})();
