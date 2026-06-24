/* ============================================================
 * Simulation engine — a live physics particle world.
 * Exposes window.Sim with methods the chatbot can call via /sim.
 * ============================================================ */
(function () {
  const Sim = {
    canvas: null,
    ctx: null,
    particles: [],
    gravity: 0.4,
    wind: 0,
    bounce: 0.7,
    running: true,
    raf: null,
    palette: ['#7c5cff', '#3fb6ff', '#3fb950', '#ffb84d', '#ff5c70', '#ff7ce0'],

    init(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this._resize();
      window.addEventListener('resize', () => this._resize());

      // click to add a burst
      canvas.addEventListener('click', (e) => {
        const r = canvas.getBoundingClientRect();
        const x = (e.clientX - r.left) * (canvas.width / r.width);
        const y = (e.clientY - r.top) * (canvas.height / r.height);
        this.burst(x, y, 14);
      });

      this.spawn(30);
      this._loop();
    },

    _resize() {
      const r = this.canvas.getBoundingClientRect();
      this.canvas.width = Math.max(10, r.width);
      this.canvas.height = Math.max(10, r.height);
    },

    _newParticle(x, y) {
      return {
        x: x ?? Math.random() * this.canvas.width,
        y: y ?? Math.random() * this.canvas.height * 0.4,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 2,
        r: 2 + Math.random() * 5,
        color: this.palette[(Math.random() * this.palette.length) | 0],
        life: 1,
      };
    },

    spawn(n = 20) {
      for (let i = 0; i < n; i++) this.particles.push(this._newParticle());
      this._cap();
      this._updateInfo();
    },

    burst(x, y, n = 12) {
      for (let i = 0; i < n; i++) {
        const p = this._newParticle(x, y);
        const a = Math.random() * Math.PI * 2;
        const s = 2 + Math.random() * 6;
        p.vx = Math.cos(a) * s;
        p.vy = Math.sin(a) * s;
        this.particles.push(p);
      }
      this._cap();
      this._updateInfo();
    },

    _cap() {
      const MAX = 600;
      if (this.particles.length > MAX) this.particles.splice(0, this.particles.length - MAX);
    },

    reset() {
      this.particles = [];
      this.spawn(30);
      this._updateInfo();
    },

    setGravity(v) { this.gravity = clamp(v, -1, 2); this._syncControls(); },
    setWind(v) { this.wind = clamp(v, -3, 3); this._syncControls(); },
    setBounce(v) { this.bounce = clamp(v, 0, 1); },

    toggle() {
      this.running = !this.running;
      const btn = document.getElementById('sim-toggle');
      if (btn) btn.textContent = this.running ? '⏸ Pause' : '▶ Play';
      if (this.running) this._loop();
      return this.running;
    },

    _step() {
      const { ctx, canvas } = this;
      ctx.fillStyle = 'rgba(7,9,15,0.28)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (const p of this.particles) {
        p.vy += this.gravity * 0.15;
        p.vx += this.wind * 0.03;
        p.x += p.vx;
        p.y += p.vy;

        // walls
        if (p.x < p.r) { p.x = p.r; p.vx *= -this.bounce; }
        if (p.x > canvas.width - p.r) { p.x = canvas.width - p.r; p.vx *= -this.bounce; }
        if (p.y > canvas.height - p.r) {
          p.y = canvas.height - p.r; p.vy *= -this.bounce; p.vx *= 0.98;
        }
        if (p.y < p.r) { p.y = p.r; p.vy *= -this.bounce; }

        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    },

    _loop() {
      if (this.raf) cancelAnimationFrame(this.raf);
      const frame = () => {
        this._step();
        if (this.running) this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    },

    _updateInfo() {
      const el = document.getElementById('sim-info');
      if (el) el.textContent = `particles: ${this.particles.length} • gravity: ${this.gravity.toFixed(2)} • wind: ${this.wind.toFixed(1)}`;
    },

    _syncControls() {
      const g = document.getElementById('ctrl-gravity');
      const w = document.getElementById('ctrl-wind');
      if (g) g.value = this.gravity;
      if (w) w.value = this.wind;
      this._updateInfo();
    },

    /* Parse a /sim command. Returns a reply string. */
    command(line) {
      const parts = line.trim().split(/\s+/);
      const cmd = (parts[1] || 'help').toLowerCase();
      const num = parseFloat(parts[2]);

      switch (cmd) {
        case 'spawn':
          this.spawn(Number.isFinite(num) ? Math.min(200, Math.max(1, num | 0)) : 20);
          return `🌌 Spawned particles. Total: ${this.particles.length}.`;
        case 'gravity': case 'g':
          if (!Number.isFinite(num)) return 'Usage: /sim gravity <value -1..2>';
          this.setGravity(num);
          return `⬇ Gravity set to ${this.gravity.toFixed(2)}.`;
        case 'wind': case 'w':
          if (!Number.isFinite(num)) return 'Usage: /sim wind <value -3..3>';
          this.setWind(num);
          return `🌬 Wind set to ${this.wind.toFixed(1)}.`;
        case 'bounce':
          if (!Number.isFinite(num)) return 'Usage: /sim bounce <0..1>';
          this.setBounce(num);
          return `🏀 Bounce set to ${this.bounce.toFixed(2)}.`;
        case 'burst':
          this.burst(this.canvas.width / 2, this.canvas.height / 2, 30);
          return '💥 Burst released from center!';
        case 'reset':
          this.reset();
          return '↺ Simulation reset.';
        case 'pause': case 'stop':
          if (this.running) this.toggle();
          return '⏸ Simulation paused.';
        case 'play': case 'start':
          if (!this.running) this.toggle();
          return '▶ Simulation running.';
        case 'help': default:
          return [
            '**Simulation commands**',
            '`/sim spawn <n>` — add n particles',
            '`/sim gravity <-1..2>` — set gravity',
            '`/sim wind <-3..3>` — set wind',
            '`/sim bounce <0..1>` — set bounciness',
            '`/sim burst` — explosion from center',
            '`/sim reset` — restart',
            '`/sim pause` / `/sim play` — toggle',
            '',
            '_Tip: click anywhere on the canvas to create a burst._',
          ].join('\n');
      }
    },
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  window.Sim = Sim;
})();
