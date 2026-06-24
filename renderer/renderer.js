(function () {
    const fallbackApi = {
        async chat(payload) {
            return { ok: true, offline: true, content: offlineReply(payload.messages) };
        },
        async getSettings() {
            const raw = localStorage.getItem('scott-settings');
            return raw ? JSON.parse(raw) : { provider: 'openai', apiKey: '', model: 'gpt-4o-mini', baseHost: 'api.openai.com', basePath: '/v1/chat/completions' };
        },
        async setSettings(settings) {
            localStorage.setItem('scott-settings', JSON.stringify(settings));
            return true;
        },
        async getHistory() {
            const raw = localStorage.getItem('scott-history');
            return raw ? JSON.parse(raw) : [];
        },
        async setHistory(history) {
            localStorage.setItem('scott-history', JSON.stringify(history));
            return true;
        },
    };

    const api = window.api || fallbackApi;

    const state = {
        history: [],
        activeChatId: null,
        activeChat: null,
        settings: null,
        sending: false,
    };

    const els = {
        messages: document.getElementById('messages'),
        input: document.getElementById('input'),
        send: document.getElementById('send'),
        historyList: document.getElementById('history-list'),
        connStatus: document.getElementById('conn-status'),
        settingsModal: document.getElementById('settings-modal'),
        setProvider: document.getElementById('set-provider'),
        setKey: document.getElementById('set-key'),
        setModel: document.getElementById('set-model'),
        setHost: document.getElementById('set-host'),
        setPath: document.getElementById('set-path'),
        newChatBtn: document.getElementById('new-chat'),
        openSettingsBtn: document.getElementById('open-settings'),
        saveSettingsBtn: document.getElementById('set-save'),
        cancelSettingsBtn: document.getElementById('set-cancel'),
    };

    function init() {
        attachEvents();
        initSimulation();
        initTabs();
        loadApp();
    }

    function attachEvents() {
        els.send.addEventListener('click', sendCurrentMessage);
        els.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendCurrentMessage();
            }
        });

        els.newChatBtn.addEventListener('click', createNewChat);
        els.openSettingsBtn.addEventListener('click', openSettings);
        els.saveSettingsBtn.addEventListener('click', saveSettings);
        els.cancelSettingsBtn.addEventListener('click', closeSettings);
        els.settingsModal.addEventListener('click', (e) => {
            if (e.target.id === 'settings-modal') closeSettings();
        });

        document.querySelectorAll('.chip').forEach((chip) => {
            chip.addEventListener('click', () => {
                els.input.value = chip.dataset.fill || '';
                els.input.focus();
            });
        });

        document.querySelectorAll('.tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
                tab.classList.add('active');
                document.getElementById(`tab-${tab.dataset.tab}`)?.classList.add('active');
            });
        });

        document.querySelectorAll('.game-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.game-btn').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                window.GameApp?.setGame(btn.dataset.game || 'chess');
            });
        });

        document.getElementById('game-start')?.addEventListener('click', () => window.GameApp?.toggle());
    }

    function initSimulation() {
        const canvas = document.getElementById('sim-canvas');
        if (window.Sim && canvas) {
            window.Sim.init(canvas);
            document.getElementById('sim-spawn')?.addEventListener('click', () => window.Sim.spawn(20));
            document.getElementById('sim-reset')?.addEventListener('click', () => window.Sim.reset());
            document.getElementById('sim-toggle')?.addEventListener('click', () => window.Sim.toggle());
            const gravity = document.getElementById('ctrl-gravity');
            const wind = document.getElementById('ctrl-wind');
            gravity?.addEventListener('input', (e) => window.Sim.setGravity(Number(e.target.value)));
            wind?.addEventListener('input', (e) => window.Sim.setWind(Number(e.target.value)));
        }
    }

    function initTabs() {
        const firstTab = document.querySelector('.tab');
        firstTab?.classList.add('active');
        const firstContent = document.querySelector('.tab-content');
        firstContent?.classList.add('active');
        window.GameApp?.init(document.getElementById('game-canvas'));
    }

    async function loadApp() {
        state.settings = await api.getSettings();
        updateConnectionStatus();
        populateSettingsForm();

        const history = await api.getHistory();
        state.history = Array.isArray(history) ? history : [];
        if (state.history.length) {
            selectChat(state.history[state.history.length - 1].id);
        } else {
            createNewChat();
        }
        renderHistory();
    }

    function createNewChat() {
        const chat = {
            id: crypto.randomUUID(),
            title: 'New chat',
            messages: [],
        };
        state.history.push(chat);
        state.activeChatId = chat.id;
        state.activeChat = chat;
        renderHistory();
        renderMessages();
        saveHistory();
    }

    function selectChat(chatId) {
        const chat = state.history.find((item) => item.id === chatId);
        if (!chat) return;
        state.activeChatId = chat.id;
        state.activeChat = chat;
        renderHistory();
        renderMessages();
    }

    function renderHistory() {
        els.historyList.innerHTML = '';
        state.history.forEach((chat) => {
            const item = document.createElement('button');
            item.className = `history-item${chat.id === state.activeChatId ? ' active' : ''}`;
            item.textContent = chat.title || 'New chat';
            item.addEventListener('click', () => selectChat(chat.id));
            els.historyList.appendChild(item);
        });
    }

    function renderMessages() {
        els.messages.innerHTML = '';

        if (!state.activeChat || !state.activeChat.messages.length) {
            const welcome = document.createElement('div');
            welcome.className = 'welcome';
            welcome.innerHTML = `
        <div class="welcome-logo">✦</div>
        <h1>Welcome to Scott AI</h1>
        <p>Ask anything, run a live physics simulation, or play a short offline game.</p>
        <div class="suggestions">
          <button class="chip" data-fill="Explain gravity simply">💡 Explain gravity</button>
          <button class="chip" data-fill="/sim spawn 60">🌌 Spawn particles</button>
          <button class="chip" data-fill="/sim gravity 0.6">⬇ Set gravity</button>
          <button class="chip" data-fill="Play a chess game with me">♟ Play chess</button>
        </div>`;
            els.messages.appendChild(welcome);
            attachChipListeners();
            return;
        }

        state.activeChat.messages.forEach((message) => appendMessageToDom(message.role, message.content, false));
        els.messages.scrollTop = els.messages.scrollHeight;
    }

    function appendMessageToDom(role, content, scroll = true) {
        const wrapper = document.createElement('div');
        wrapper.className = `msg ${role}`;
        wrapper.innerHTML = `
      <div class="avatar">${role === 'user' ? 'U' : '✦'}</div>
      <div class="bubble"></div>`;
        wrapper.querySelector('.bubble').textContent = content;
        els.messages.appendChild(wrapper);
        if (scroll) els.messages.scrollTop = els.messages.scrollHeight;
    }

    function attachChipListeners() {
        els.messages.querySelectorAll('.chip').forEach((chip) => {
            chip.addEventListener('click', () => {
                els.input.value = chip.dataset.fill || '';
                els.input.focus();
            });
        });
    }

    async function sendCurrentMessage() {
        const text = els.input.value.trim();
        if (!text || state.sending) return;

        if (!state.activeChat) createNewChat();

        els.input.value = '';
        const userMessage = { role: 'user', content: text };
        state.activeChat.messages.push(userMessage);
        updateChatTitle(userMessage.content);
        renderMessages();
        saveHistory();

        state.sending = true;
        els.send.disabled = true;

        let reply = '';
        if (text.startsWith('/sim')) {
            reply = window.Sim?.command(text) || 'Simulation is unavailable.';
        } else {
            const response = await api.chat({ messages: state.activeChat.messages });
            if (response.ok) {
                reply = response.content;
            } else {
                reply = `I hit an issue: ${response.error || 'Please try again.'}`;
            }
        }

        state.activeChat.messages.push({ role: 'bot', content: reply });
        renderMessages();
        saveHistory();

        state.sending = false;
        els.send.disabled = false;
        els.input.focus();
    }

    function updateChatTitle(content) {
        if (state.activeChat.messages.length === 1) {
            const title = content.replace(/\s+/g, ' ').trim();
            state.activeChat.title = title.length > 30 ? `${title.slice(0, 27)}…` : title;
            renderHistory();
        }
    }

    async function saveSettings() {
        const settings = {
            provider: els.setProvider.value,
            apiKey: els.setKey.value.trim(),
            model: els.setModel.value.trim() || 'gpt-4o-mini',
            baseHost: els.setHost.value.trim() || 'api.openai.com',
            basePath: els.setPath.value.trim() || '/v1/chat/completions',
        };
        await api.setSettings(settings);
        state.settings = settings;
        updateConnectionStatus();
        closeSettings();
    }

    function openSettings() {
        populateSettingsForm();
        els.settingsModal.classList.remove('hidden');
    }

    function closeSettings() {
        els.settingsModal.classList.add('hidden');
    }

    function populateSettingsForm() {
        const settings = state.settings || {};
        els.setProvider.value = settings.provider || 'openai';
        els.setKey.value = settings.apiKey || '';
        els.setModel.value = settings.model || 'gpt-4o-mini';
        els.setHost.value = settings.baseHost || 'api.openai.com';
        els.setPath.value = settings.basePath || '/v1/chat/completions';
    }

    function updateConnectionStatus() {
        const isOnline = Boolean(state.settings?.apiKey);
        els.connStatus.textContent = isOnline ? 'online' : 'offline';
        els.connStatus.className = `status ${isOnline ? 'online' : 'offline'}`;
    }

    async function saveHistory() {
        if (!state.history.length) return;
        await api.setHistory(state.history);
    }

    function offlineReply(messages) {
        const last = (messages[messages.length - 1]?.content || '').toLowerCase();
        if (/\b(hi|hello|hey|bonjour|salut)\b/.test(last)) {
            return "Hello! I’m Scott AI in offline mode. Try the simulation panel or start a chess or football game.";
        }
        if (last.includes('simul') || last.includes('sim ')) {
            return "Try /sim spawn 40, /sim gravity 0.6, or /sim reset.";
        }
        if (last.includes('chess')) {
            return "Great choice. Open the Games panel and select Chess to play a lightweight offline match.";
        }
        if (last.includes('football')) {
            return "Open the Games panel and choose Football for a quick offline football challenge.";
        }
        return "I’m running in offline mode with simple built-in responses. Open Settings for a real API key, or explore the simulation and games.";
    }

    window.addEventListener('DOMContentLoaded', init);
})();
