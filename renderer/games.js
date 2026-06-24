(function () {
    const GameApp = {
        canvas: null,
        ctx: null,
        active: 'chess',
        running: true,
        lastTime: 0,
        raf: null,
        score: 0,
        helpEl: null,

        chess: {
            board: [],
            turn: 'white',
            selected: null,
            legalMoves: [],
            status: 'White to move',
        },

        football: {
            ball: { x: 0, y: 0, vx: 0, vy: 0, r: 12 },
            player: { x: 0, y: 0, w: 20, h: 70 },
            goalkeeper: { x: 0, y: 0, w: 18, h: 70 },
            shot: false,
            score: 0,
            status: 'Tap or click to shoot',
        },

        catchGame: {
            catcher: { x: 0, y: 0, w: 70, h: 16 },
            drop: { x: 0, y: -20, r: 10 },
            score: 0,
            speed: 2,
            status: 'Move with your mouse',
        },

        init(canvas) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.helpEl = document.getElementById('game-help');
            this._resize();
            window.addEventListener('resize', () => this._resize());
            canvas.addEventListener('click', (event) => this._handleClick(event));
            canvas.addEventListener('mousemove', (event) => this._handleMouseMove(event));
            this.setGame('chess');
            this._loop();
        },

        _resize() {
            const rect = this.canvas.getBoundingClientRect();
            this.canvas.width = Math.max(250, rect.width);
            this.canvas.height = Math.max(240, rect.height);
            this._resetState();
        },

        setGame(game) {
            this.active = game;
            this._resetState();
            this._updateHelp();
        },

        toggle() {
            this.running = !this.running;
            const startBtn = document.getElementById('game-start');
            if (startBtn) startBtn.textContent = this.running ? '▶ Run' : '⏸ Pause';
            return this.running;
        },

        _resetState() {
            this.score = 0;
            if (this.active === 'chess') {
                this.chess.board = this._createChessBoard();
                this.chess.turn = 'white';
                this.chess.selected = null;
                this.chess.legalMoves = [];
                this.chess.status = 'White to move';
            } else if (this.active === 'football') {
                this.football.ball.x = this.canvas.width * 0.2;
                this.football.ball.y = this.canvas.height * 0.5;
                this.football.ball.vx = 0;
                this.football.ball.vy = 0;
                this.football.player.x = this.canvas.width * 0.12;
                this.football.player.y = this.canvas.height * 0.5 - this.football.player.h / 2;
                this.football.goalkeeper.x = this.canvas.width * 0.85;
                this.football.goalkeeper.y = this.canvas.height * 0.5 - this.football.goalkeeper.h / 2;
                this.football.shot = false;
                this.football.status = 'Click or tap to shoot';
            } else {
                this.catchGame.catcher.x = this.canvas.width / 2 - this.catchGame.catcher.w / 2;
                this.catchGame.catcher.y = this.canvas.height - 28;
                this.catchGame.drop.x = Math.random() * (this.canvas.width - 30) + 15;
                this.catchGame.drop.y = -20;
                this.catchGame.drop.r = 10;
                this.catchGame.score = 0;
                this.catchGame.speed = 2;
                this.catchGame.status = 'Move with your mouse';
            }
        },

        _loop(time) {
            if (this.raf) cancelAnimationFrame(this.raf);
            const frame = (ts) => {
                const delta = (ts - (this.lastTime || ts)) / 16.67;
                this.lastTime = ts;
                if (this.running) this._step(delta);
                this.raf = requestAnimationFrame(frame);
            };
            this.raf = requestAnimationFrame(frame);
        },

        _step(delta) {
            this._clear();
            if (this.active === 'chess') {
                this._drawChess();
            } else if (this.active === 'football') {
                this._stepFootball(delta);
            } else {
                this._stepCatch(delta);
            }
        },

        _clear() {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = '#07090f';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        },

        _handleClick(event) {
            const rect = this.canvas.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            if (this.active === 'chess') {
                this._handleChessClick(x, y);
            } else if (this.active === 'football') {
                this._shootFootball(x, y);
            }
        },

        _handleMouseMove(event) {
            const rect = this.canvas.getBoundingClientRect();
            const x = event.clientX - rect.left;
            if (this.active !== 'chess' && this.active !== 'football' && this.canvas) {
                this.catchGame.catcher.x = Math.max(10, Math.min(this.canvas.width - this.catchGame.catcher.w - 10, x - this.catchGame.catcher.w / 2));
            }
        },

        _createChessBoard() {
            return [
                ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
                ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
                [null, null, null, null, null, null, null, null],
                [null, null, null, null, null, null, null, null],
                [null, null, null, null, null, null, null, null],
                [null, null, null, null, null, null, null, null],
                ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
                ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
            ];
        },

        _handleChessClick(x, y) {
            const size = this.canvas.width / 8;
            const col = Math.floor(x / size);
            const row = Math.floor(y / size);
            if (row < 0 || row > 7 || col < 0 || col > 7) return;
            const piece = this.chess.board[row][col];
            if (this.chess.selected) {
                const target = { row, col };
                if (this.chess.legalMoves.some((move) => move.row === target.row && move.col === target.col)) {
                    this._movePiece(this.chess.selected.row, this.chess.selected.col, target.row, target.col);
                    this.chess.selected = null;
                    this.chess.legalMoves = [];
                    if (this.chess.turn === 'white') {
                        this.chess.turn = 'black';
                        this.chess.status = 'Black to move';
                        this._playBlackMove();
                    } else {
                        this.chess.turn = 'white';
                        this.chess.status = 'White to move';
                    }
                    this._updateScore();
                    return;
                }
                this.chess.selected = null;
                this.chess.legalMoves = [];
            }
            if (!piece) return;
            const isWhite = piece === piece.toUpperCase();
            if ((this.chess.turn === 'white' && !isWhite) || (this.chess.turn === 'black' && isWhite)) return;
            this.chess.selected = { row, col };
            this.chess.legalMoves = this._getLegalMoves(row, col);
            this.chess.status = `${this.chess.turn === 'white' ? 'White' : 'Black'} selected a piece`;
        },

        _getLegalMoves(row, col) {
            const piece = this.chess.board[row][col];
            if (!piece) return [];
            const isWhite = piece === piece.toUpperCase();
            const moves = [];
            const dir = isWhite ? -1 : 1;
            const type = piece.toLowerCase();
            switch (type) {
                case 'p':
                    if (row + dir >= 0 && row + dir < 8) {
                        if (!this.chess.board[row + dir][col]) {
                            moves.push({ row: row + dir, col });
                            if ((isWhite && row === 6) || (!isWhite && row === 1)) {
                                if (!this.chess.board[row + dir * 2][col]) {
                                    moves.push({ row: row + dir * 2, col });
                                }
                            }
                        }
                        for (const dc of [-1, 1]) {
                            const nr = row + dir;
                            const nc = col + dc;
                            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
                                const target = this.chess.board[nr][nc];
                                if (target && (isWhite ? target === target.toLowerCase() : target === target.toUpperCase())) {
                                    moves.push({ row: nr, col: nc });
                                }
                            }
                        }
                    }
                    break;
                case 'n':
                    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
                        const nr = row + dr;
                        const nc = col + dc;
                        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
                            const target = this.chess.board[nr][nc];
                            if (!target || (isWhite ? target === target.toLowerCase() : target === target.toUpperCase())) moves.push({ row: nr, col: nc });
                        }
                    }
                    break;
                case 'r':
                    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                        for (let i = 1; i < 8; i++) {
                            const nr = row + dr * i;
                            const nc = col + dc * i;
                            if (nr < 0 || nr > 7 || nc < 0 || nc > 7) break;
                            const target = this.chess.board[nr][nc];
                            if (!target) moves.push({ row: nr, col: nc });
                            else {
                                if (isWhite ? target === target.toLowerCase() : target === target.toUpperCase()) moves.push({ row: nr, col: nc });
                                break;
                            }
                        }
                    }
                    break;
                case 'b':
                    for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
                        for (let i = 1; i < 8; i++) {
                            const nr = row + dr * i;
                            const nc = col + dc * i;
                            if (nr < 0 || nr > 7 || nc < 0 || nc > 7) break;
                            const target = this.chess.board[nr][nc];
                            if (!target) moves.push({ row: nr, col: nc });
                            else {
                                if (isWhite ? target === target.toLowerCase() : target === target.toUpperCase()) moves.push({ row: nr, col: nc });
                                break;
                            }
                        }
                    }
                    break;
                case 'q':
                    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
                        for (let i = 1; i < 8; i++) {
                            const nr = row + dr * i;
                            const nc = col + dc * i;
                            if (nr < 0 || nr > 7 || nc < 0 || nc > 7) break;
                            const target = this.chess.board[nr][nc];
                            if (!target) moves.push({ row: nr, col: nc });
                            else {
                                if (isWhite ? target === target.toLowerCase() : target === target.toUpperCase()) moves.push({ row: nr, col: nc });
                                break;
                            }
                        }
                    }
                    break;
                case 'k':
                    for (const [dr, dc] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) {
                        const nr = row + dr;
                        const nc = col + dc;
                        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
                            const target = this.chess.board[nr][nc];
                            if (!target || (isWhite ? target === target.toLowerCase() : target === target.toUpperCase())) moves.push({ row: nr, col: nc });
                        }
                    }
                    break;
            }
            return moves;
        },

        _movePiece(fromRow, fromCol, toRow, toCol) {
            const piece = this.chess.board[fromRow][fromCol];
            this.chess.board[toRow][toCol] = piece;
            this.chess.board[fromRow][fromCol] = null;
        },

        _playBlackMove() {
            const moves = [];
            for (let row = 0; row < 8; row++) {
                for (let col = 0; col < 8; col++) {
                    const piece = this.chess.board[row][col];
                    if (piece && piece === piece.toLowerCase()) {
                        const legalMoves = this._getLegalMoves(row, col);
                        legalMoves.forEach((move) => moves.push({ from: { row, col }, to: move }));
                    }
                }
            }
            if (!moves.length) {
                this.chess.status = 'No legal black moves — white wins';
                return;
            }
            const move = moves[(Math.random() * moves.length) | 0];
            this._movePiece(move.from.row, move.from.col, move.to.row, move.to.col);
            this.chess.turn = 'white';
            this.chess.status = 'White to move';
        },

        _drawChess() {
            const size = this.canvas.width / 8;
            for (let row = 0; row < 8; row++) {
                for (let col = 0; col < 8; col++) {
                    const x = col * size;
                    const y = row * size;
                    this.ctx.fillStyle = (row + col) % 2 === 0 ? '#f2e9d2' : '#7a5d3b';
                    this.ctx.fillRect(x, y, size, size);
                    const piece = this.chess.board[row][col];
                    if (piece) {
                        const isSelected = this.chess.selected && this.chess.selected.row === row && this.chess.selected.col === col;
                        this.ctx.font = `${Math.max(18, size * 0.7)}px sans-serif`;
                        this.ctx.textAlign = 'center';
                        this.ctx.textBaseline = 'middle';
                        this.ctx.fillStyle = isSelected ? '#ff5c70' : (piece === piece.toUpperCase() ? '#162033' : '#f8f8f2');
                        const glyph = {
                            r: '♜', n: '♞', b: '♝', q: '♛', k: '♚', p: '♟',
                            R: '♜', N: '♞', B: '♝', Q: '♛', K: '♚', P: '♟',
                        }[piece] || '';
                        this.ctx.fillText(glyph, x + size / 2, y + size / 2);
                    }
                    if (this.chess.legalMoves.some((move) => move.row === row && move.col === col)) {
                        this.ctx.beginPath();
                        this.ctx.arc(x + size / 2, y + size / 2, size * 0.12, 0, Math.PI * 2);
                        this.ctx.fillStyle = 'rgba(63,182,255,0.45)';
                        this.ctx.fill();
                    }
                }
            }
            this.ctx.fillStyle = '#e6edf3';
            this.ctx.font = '14px sans-serif';
            this.ctx.fillText(this.chess.status, 12, this.canvas.height - 10);
        },

        _updateScore() {
            const scoreEl = document.getElementById('game-score');
            if (scoreEl) scoreEl.textContent = `Score: ${this.score}`;
        },

        _shootFootball(x, y) {
            this.football.ball.x = this.canvas.width * 0.2;
            this.football.ball.y = this.canvas.height * 0.5;
            const dx = x - this.football.ball.x;
            const dy = y - this.football.ball.y;
            const speed = 7;
            this.football.ball.vx = (dx / Math.max(1, Math.hypot(dx, dy))) * speed;
            this.football.ball.vy = (dy / Math.max(1, Math.hypot(dx, dy))) * speed;
            this.football.shot = true;
            this.football.status = 'Shot away!';
        },

        _stepFootball(delta) {
            const field = this.football;
            const ball = field.ball;
            const gk = field.goalkeeper;
            if (field.shot) {
                ball.x += ball.vx * delta;
                ball.y += ball.vy * delta;
                gk.y += Math.sign(this.canvas.height * 0.5 - gk.y - gk.h / 2) * 1.5 * delta;
                if (ball.x > this.canvas.width * 0.8 && Math.abs(ball.y - (gk.y + gk.h / 2)) < gk.h / 2) {
                    field.status = 'Saved!';
                    field.shot = false;
                    ball.x = this.canvas.width * 0.2;
                    ball.y = this.canvas.height * 0.5;
                    ball.vx = 0;
                    ball.vy = 0;
                } else if (ball.x > this.canvas.width - 20) {
                    field.score += 1;
                    field.status = 'Goal!';
                    field.shot = false;
                    ball.x = this.canvas.width * 0.2;
                    ball.y = this.canvas.height * 0.5;
                    ball.vx = 0;
                    ball.vy = 0;
                }
            }
            this._drawFootball();
        },

        _drawFootball() {
            const field = this.football;
            this.ctx.fillStyle = '#1f7a3d';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.strokeStyle = '#f6f6f6';
            this.ctx.strokeRect(24, 24, this.canvas.width - 48, this.canvas.height - 48);
            this.ctx.fillStyle = '#f6f6f6';
            this.ctx.fillRect(24, this.canvas.height * 0.35, 20, this.canvas.height * 0.3);
            this.ctx.fillRect(this.canvas.width - 44, this.canvas.height * 0.35, 20, this.canvas.height * 0.3);
            this.ctx.fillStyle = '#0a0d13';
            this.ctx.fillRect(field.player.x, field.player.y, field.player.w, field.player.h);
            this.ctx.fillRect(field.goalkeeper.x, field.goalkeeper.y, field.goalkeeper.w, field.goalkeeper.h);
            this.ctx.beginPath();
            this.ctx.arc(field.ball.x, field.ball.y, field.ball.r, 0, Math.PI * 2);
            this.ctx.fillStyle = '#ffffff';
            this.ctx.fill();
            this.ctx.fillStyle = '#e6edf3';
            this.ctx.font = '14px sans-serif';
            this.ctx.fillText(`${field.status} • Score ${field.score}`, 12, this.canvas.height - 12);
        },

        _stepCatch(delta) {
            const game = this.catchGame;
            game.drop.y += game.speed * delta;
            if (game.drop.y > this.canvas.height + 20) {
                game.drop.y = -18;
                game.drop.x = Math.random() * (this.canvas.width - 40) + 20;
            }
            if (game.drop.y + game.drop.r > game.catcher.y && game.drop.x > game.catcher.x && game.drop.x < game.catcher.x + game.catcher.w) {
                game.score += 1;
                game.speed += 0.08;
                game.drop.y = -18;
                game.drop.x = Math.random() * (this.canvas.width - 40) + 20;
            }
            this.ctx.fillStyle = '#111827';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = '#7c5cff';
            this.ctx.fillRect(game.catcher.x, game.catcher.y, game.catcher.w, game.catcher.h);
            this.ctx.beginPath();
            this.ctx.arc(game.drop.x, game.drop.y, game.drop.r, 0, Math.PI * 2);
            this.ctx.fillStyle = '#ffb84d';
            this.ctx.fill();
            this.ctx.fillStyle = '#e6edf3';
            this.ctx.font = '14px sans-serif';
            this.ctx.fillText(`${game.status} • Score ${game.score}`, 12, this.canvas.height - 12);
            const scoreEl = document.getElementById('game-score');
            if (scoreEl) scoreEl.textContent = `Score: ${game.score}`;
        },

        _updateHelp() {
            if (!this.helpEl) return;
            const help = {
                chess: 'Click a piece, then click a highlighted square to move. Black plays a simple offline move after you play.',
                football: 'Click or tap the field to shoot the ball toward the goal. Try to beat the keeper.',
                catch: 'Move your cursor to catch the falling tokens.',
            }[this.active] || 'Pick a game';
            this.helpEl.textContent = help;
        },
    };

    window.GameApp = GameApp;
})();
