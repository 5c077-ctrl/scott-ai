const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');

const isDev = process.argv.includes('--dev');
const userDataDir = () => app.getPath('userData');
const settingsPath = () => path.join(userDataDir(), 'settings.json');
const historyPath = () => path.join(userDataDir(), 'history.json');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0d1117',
    title: 'Scott AI — Chatbot & Simulation',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.setMenuBarVisibility(false);

  if (isDev) mainWindow.webContents.openDevTools({ mode: 'detach' });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/* ---------------- Settings persistence ---------------- */
function readJSON(file, fallback) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch (e) { /* ignore */ }
  return fallback;
}
function writeJSON(file, data) {
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (e) { return false; }
}

ipcMain.handle('settings:get', () => readJSON(settingsPath(), {
  provider: 'openai',
  apiKey: '',
  model: 'gpt-4o-mini',
  baseHost: 'api.openai.com',
  basePath: '/v1/chat/completions',
}));

ipcMain.handle('settings:set', (_e, settings) => writeJSON(settingsPath(), settings));

ipcMain.handle('history:get', () => readJSON(historyPath(), []));
ipcMain.handle('history:set', (_e, history) => writeJSON(historyPath(), history));

/* ---------------- AI chat completion ----------------
 * Calls an OpenAI-compatible chat completions endpoint.
 * Works with OpenAI, OpenRouter, Groq, local servers, etc.
 * Falls back to a built-in offline assistant if no key set.
 */
ipcMain.handle('ai:chat', async (_e, payload) => {
  const settings = readJSON(settingsPath(), {});
  const apiKey = (settings.apiKey || '').trim();

  if (!apiKey) {
    return { ok: true, offline: true, content: offlineReply(payload.messages) };
  }

  const body = JSON.stringify({
    model: settings.model || 'gpt-4o-mini',
    messages: payload.messages,
    temperature: payload.temperature ?? 0.7,
    stream: false,
  });

  const options = {
    hostname: settings.baseHost || 'api.openai.com',
    path: settings.basePath || '/v1/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://localhost',
      'X-Title': 'Scott AI Sim',
    },
  };

  return new Promise((resolve) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) {
            resolve({ ok: false, error: json.error.message || 'API error' });
          } else {
            const content = json.choices?.[0]?.message?.content || '(no response)';
            resolve({ ok: true, content });
          }
        } catch (err) {
          resolve({ ok: false, error: 'Bad response: ' + data.slice(0, 200) });
        }
      });
    });
    req.on('error', (err) => resolve({ ok: false, error: err.message }));
    req.write(body);
    req.end();
  });
});

/* Simple offline assistant used when no API key is configured. */
function offlineReply(messages) {
  const last = (messages[messages.length - 1]?.content || '').toLowerCase();

  if (/\b(hi|hello|hey|bonjour|salut)\b/.test(last))
    return "Hello! I'm Scott AI running in **offline mode**. Add an API key in Settings (⚙) to unlock full AI answers. Meanwhile, try the simulation commands below!";

  if (last.includes('simul') || last.includes('sim '))
    return "I can drive the simulation panel on the right! Try typing commands like:\n\n- `/sim gravity 0.5`\n- `/sim spawn 50`\n- `/sim wind 2`\n- `/sim reset`\n\nThese control the live physics particle world.";

  if (last.includes('help') || last.includes('aide'))
    return "**Scott AI Help**\n\n• Chat normally and I'll respond.\n• Add an API key (Settings ⚙) for real AI.\n• Control the simulation with `/sim` commands.\n• Use 🗑 to clear chat, and the side panel for history.";

  return "I'm in offline mode without an API key, so my answers are limited. Open **Settings (⚙)** to add an OpenAI/OpenRouter/Groq key for full conversational AI. You can still play with the live simulation on the right — type `/sim help` to see commands!";
}
