/**
 * 窗外自然天气粒子 & 室内暖光微尘画布渲染 (SceneAtmosphere)
 * - 晴昼午后：蓬松棉花云缓缓漂浮 + 阳光丁达尔微尘漂浮
 * - 微雨黄昏：斜织细雨 + 落在关闭玻璃窗格上的晶莹滑落水珠（推开窗缝处无玻璃水珠！）
 * - 萤火星夜：温柔呼吸闪烁的星辰 + 草丛间飞舞的暖黄萤火虫
 */
(function () {
  class SceneAtmosphere {
    constructor() {
      this.outdoorCanvas = document.getElementById('outdoorCanvas');
      this.indoorCanvas = document.getElementById('indoorDustCanvas');
      this.outCtx = this.outdoorCanvas.getContext('2d');
      this.inCtx = this.indoorCanvas.getContext('2d');

      this.weather = 'sunny';     // 'sunny' | 'rain' | 'night'
      this.windowState = 'cracked'; // 'closed' | 'cracked' | 'open'
      this.lampState = 'warm';    // 'off' | 'warm' | 'bright'

      this.clouds = [];
      this.raindrops = [];
      this.glassBeads = [];
      this.stars = [];
      this.fireflies = [];
      this.dustMotes = [];

      this._initParticles();
      this._lastTime = performance.now();
      this._tick = this._tick.bind(this);
      requestAnimationFrame(this._tick);
    }

    setState({ weather, windowState, lampState }) {
      if (weather) this.weather = weather;
      if (windowState) this.windowState = windowState;
      if (lampState) this.lampState = lampState;
    }

    _initParticles() {
      const ow = this.outdoorCanvas.width;
      const oh = this.outdoorCanvas.height;

      // 1. 晴日棉花云
      for (let i = 0; i < 5; i++) {
        this.clouds.push({
          x: (ow / 5) * i + Math.random() * 90,
          y: 38 + Math.random() * 145,
          scale: 0.65 + Math.random() * 0.65,
          speed: 6 + Math.random() * 7,
          alpha: 0.55 + Math.random() * 0.3
        });
      }

      // 2. 微雨雨丝
      for (let i = 0; i < 85; i++) {
        this.raindrops.push({
          x: Math.random() * (ow + 120),
          y: Math.random() * oh,
          len: 13 + Math.random() * 16,
          speed: 380 + Math.random() * 220,
          alpha: 0.2 + Math.random() * 0.32
        });
      }

      // 3. 窗玻璃滑落水珠
      for (let i = 0; i < 28; i++) {
        this.glassBeads.push(this._makeGlassBead(ow, oh));
      }

      // 4. 夜空繁星
      for (let i = 0; i < 58; i++) {
        this.stars.push({
          x: Math.random() * ow,
          y: Math.random() * (oh * 0.64),
          r: 0.8 + Math.random() * 1.7,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 1.2 + Math.random() * 2.2
        });
      }

      // 5. 夏夜萤火虫
      for (let i = 0; i < 20; i++) {
        this.fireflies.push({
          x: Math.random() * ow,
          y: oh * 0.42 + Math.random() * (oh * 0.54),
          vx: (Math.random() - 0.5) * 22,
          vy: (Math.random() - 0.5) * 16,
          r: 2.2 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2
        });
      }

      // 6. 室内漂浮暖光微尘
      const iw = this.indoorCanvas.width;
      const ih = this.indoorCanvas.height;
      for (let i = 0; i < 42; i++) {
        this.dustMotes.push({
          x: 150 + Math.random() * (iw - 300),
          y: 120 + Math.random() * (ih - 200),
          r: 1.1 + Math.random() * 2.1,
          vx: -4 + Math.random() * 10,
          vy: -8 + Math.random() * 5,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    _makeGlassBead(ow, oh) {
      return {
        x: Math.random() * ow,
        y: Math.random() * oh,
        r: 1.6 + Math.random() * 2.3,
        vy: 8 + Math.random() * 22,
        wobble: Math.random() * Math.PI * 2
      };
    }

    // 判断某个横坐标当前是否有窗户玻璃覆盖（右窗推开后，右侧开口处不凝结玻璃水珠）
    _isCoveredByGlass(x, ow) {
      const midLeft = ow * 0.49;
      const midRight = ow * 0.512;
      if (x > midLeft && x < midRight) return false; // 中央木窗棂不画水珠
      if (x <= midLeft) return true; // 左扇固定玻璃

      // 右扇玻璃随开窗左移
      let openRatio = 0;
      if (this.windowState === 'cracked') openRatio = 0.072;
      else if (this.windowState === 'open') openRatio = 0.228;

      const glassRightEdge = ow * (1 - openRatio);
      return x < glassRightEdge;
    }

    _drawCloud(ctx, x, y, scale, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = `rgba(255, 251, 242, ${alpha})`;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.arc(26, -8, 34, 0, Math.PI * 2);
      ctx.arc(58, -2, 27, 0, Math.PI * 2);
      ctx.arc(28, 10, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _tick(now) {
      const dt = Math.min(0.05, (now - this._lastTime) / 1000);
      this._lastTime = now;
      const t = now * 0.001;

      this._renderOutdoor(dt, t);
      this._renderIndoorDust(dt, t);

      requestAnimationFrame(this._tick);
    }

    _renderOutdoor(dt, t) {
      const ctx = this.outCtx;
      const w = this.outdoorCanvas.width;
      const h = this.outdoorCanvas.height;
      ctx.clearRect(0, 0, w, h);

      if (this.weather === 'sunny') {
        const windBoost = this.windowState === 'open' ? 1.45 : this.windowState === 'cracked' ? 1.15 : 1;
        for (const c of this.clouds) {
          c.x += c.speed * windBoost * dt;
          if (c.x - 60 > w) c.x = -120;
          this._drawCloud(ctx, c.x, c.y, c.scale, c.alpha);
        }
      } else if (this.weather === 'rain') {
        // 斜细雨丝
        ctx.strokeStyle = 'rgba(226, 238, 250, 0.36)';
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const r of this.raindrops) {
          r.x -= r.speed * 0.18 * dt;
          r.y += r.speed * dt;
          if (r.y > h) {
            r.y = -20;
            r.x = Math.random() * (w + 110);
          }
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - r.len * 0.18, r.y + r.len);
        }
        ctx.stroke();

        // 玻璃上的晶莹滑落水珠
        for (const b of this.glassBeads) {
          b.y += b.vy * dt;
          b.x += Math.sin(t * 2 + b.wobble) * 0.18;
          if (b.y > h) {
            b.y = Math.random() * 20;
            b.x = Math.random() * w;
          }
          if (!this._isCoveredByGlass(b.x, w)) continue;

          ctx.fillStyle = 'rgba(240, 248, 255, 0.52)';
          ctx.beginPath();
          ctx.ellipse(b.x, b.y, b.r * 0.78, b.r * 1.25, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(b.x - b.r * 0.22, b.y - b.r * 0.3, b.r * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (this.weather === 'night') {
        // 呼吸闪烁星群
        for (const s of this.stars) {
          const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase));
          ctx.fillStyle = `rgba(255, 248, 220, ${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 森林边缘漫舞的暖黄萤火虫
        for (const f of this.fireflies) {
          f.x += (f.vx + Math.sin(t * 1.3 + f.phase) * 12) * dt;
          f.y += (f.vy + Math.cos(t * 1.1 + f.phase) * 10) * dt;

          if (f.x < 10) f.x = w - 10;
          if (f.x > w - 10) f.x = 10;
          if (f.y < h * 0.34) f.vy = Math.abs(f.vy);
          if (f.y > h - 14) f.vy = -Math.abs(f.vy);

          const glow = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.6 + f.phase));
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 4.2);
          grad.addColorStop(0, `rgba(250, 245, 145, ${glow})`);
          grad.addColorStop(0.45, `rgba(212, 235, 110, ${glow * 0.42})`);
          grad.addColorStop(1, 'rgba(212, 235, 110, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    _renderIndoorDust(dt, t) {
      const ctx = this.inCtx;
      const w = this.indoorCanvas.width;
      const h = this.indoorCanvas.height;
      ctx.clearRect(0, 0, w, h);

      const showSunDust = this.weather === 'sunny';
      const showLampDust = this.lampState !== 'off';
      if (!showSunDust && !showLampDust) return;

      for (const m of this.dustMotes) {
        m.x += (m.vx + Math.sin(t * 0.7 + m.phase) * 5) * dt;
        m.y += m.vy * dt;
        if (m.y < 90) {
          m.y = h - 120;
          m.x = 160 + Math.random() * (w - 320);
        }
        if (m.x < 80) m.x = w - 120;
        if (m.x > w - 80) m.x = 120;

        // 台灯暖光圈内或晴日斜射光内的微尘才发亮
        const nearLamp = Math.hypot(m.x - 300, m.y - 590) < (this.lampState === 'bright' ? 340 : 250);
        const inSunbeam = showSunDust && m.x > 330 && m.x < 1200;

        if (!nearLamp && !inSunbeam) continue;

        const pulse = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.8 + m.phase));
        ctx.fillStyle = `rgba(255, 236, 185, ${pulse})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  window.SceneAtmosphere = SceneAtmosphere;
})();
