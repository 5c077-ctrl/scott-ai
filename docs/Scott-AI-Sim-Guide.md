# Scott AI Sim — User Guide and Development Documentation

## 1. Introduction

Scott AI Sim is a desktop-style chatbot application built with Electron, HTML, CSS, and JavaScript. It combines three main experiences in one interface:

- a chatbot experience with offline and online AI assistance
- a live particle simulation panel
- offline mini-games including chess, football, and catch

The application is designed to feel like a lightweight personal assistant dashboard with simple but polished interactions.

## 2. What the app includes

### 2.1 Chatbot experience
The chatbot supports:

- normal conversation
- offline replies when no API key is provided
- commands that control the simulation through the chat interface
- chat history persistence
- settings for connecting to an OpenAI-compatible API

### 2.2 Simulation panel
The simulation panel displays a moving particle world with:

- gravity control
- wind control
- particle spawning
- reset and pause controls
- click-to-create particle bursts

### 2.3 Offline games
The game section includes:

- Chess: a simple offline chess board where you can move pieces and the app responds with a basic computer move
- Football: click to shoot the ball toward the goal
- Catch: control a catcher to grab falling objects

## 3. System requirements

### Minimum requirements
- Windows 10 or newer
- Node.js 18 or newer
- npm 9 or newer
- a modern browser for preview mode

### Recommended requirements
- 4 GB RAM or more
- internet connection only if you want to connect to an external AI API provider

## 4. How to install and run

### 4.1 Install dependencies
Open PowerShell in the project folder and run:

```bash
npm install
```

### 4.2 Start the app locally
Run:

```bash
npm start
```

This launches the Electron desktop window.

### 4.3 Run a browser preview
If Electron packaging is not working in your environment, you can still preview the app in a browser by opening:

```text
http://127.0.0.1:8000/renderer/index.html
```

The project also includes a helper file named launch.bat for opening the preview quickly.

## 5. How to use the app

### 5.1 Chatting
1. Type a message in the input box.
2. Press Enter to send it.
3. The app will respond in offline mode if no API key is configured.
4. You can also use commands starting with /sim to control the simulation.

### 5.2 Simulation commands
Examples:

- /sim spawn 40
- /sim gravity 0.6
- /sim wind 1.2
- /sim reset
- /sim pause
- /sim play

### 5.3 Settings
Open the Settings button in the sidebar to add:

- API provider
- API key
- model name
- host and path for custom OpenAI-compatible endpoints

If no API key is filled, the app stays in offline mode.

### 5.4 Games
1. Open the Games tab in the right panel.
2. Select Chess, Football, or Catch.
3. Press Start to begin the game.
4. Follow the on-screen instructions for controls.

## 6. Project structure

The main project files are:

- main.js — Electron application entry point and IPC handlers
- preload.js — secure bridge between the renderer and Electron main process
- renderer/index.html — main app layout
- renderer/styles.css — styling for the interface
- renderer/simulation.js — particle simulation logic
- renderer/games.js — offline game logic
- renderer/renderer.js — chat, history, settings, and app behavior
- package.json — dependencies and scripts
- setup.bat — helper script for installation and packaging
- launch.bat — helper script for browser preview

## 7. How the app was built

### 7.1 Frontend structure
The UI is built with:

- HTML for layout
- CSS for a dark modern dashboard style
- JavaScript for rendering and interactions

### 7.2 Desktop shell
The desktop shell is powered by Electron. The main process creates a BrowserWindow and loads the renderer UI. Electron also handles:

- window management
- local storage-like persistence in the app environment
- optional API communication to external AI providers

### 7.3 Chat backend logic
The app uses Electron IPC handlers to expose these functions:

- settings retrieval and storage
- chat history retrieval and storage
- AI request execution to an OpenAI-compatible endpoint
- fallback offline responses when no credentials are available

### 7.4 Simulation engine
The simulation uses a canvas-based loop that updates particle motion each frame. It supports:

- gravity and wind effects
- collisions with boundaries
- click-based particle bursts
- pause and reset actions

### 7.5 Game engine
The games are also canvas-based and run locally within the app without needing a server. They were designed to be lightweight and simple rather than full-featured production games.

## 8. Build and packaging process

The project is configured to use Electron Builder for packaging. The packaging configuration is defined in package.json.

### Packaging steps
1. Install dependencies with npm install.
2. Run the build command:

```bash
npm run dist
```

3. The build output is intended to be placed in the dist folder.

### Packaging target
The current configuration targets a Windows installer format using NSIS.

## 9. Notes about offline mode

The offline mode is intentionally simple. It uses built-in responses for common messages and commands, so the app can still be tested and used even without an API key.

This makes the app practical for:

- demos
- local experimentation
- lightweight offline interaction
- educational or prototype use

## 10. Troubleshooting

### App does not start
- Make sure Node.js and npm are installed.
- Run npm install again.
- Confirm that all project files are present.

### Electron build fails
- Make sure your Windows environment can download Electron binaries.
- Try running the install again.
- If necessary, use a network or mirror that allows the Electron binary to be fetched.

### Chat does not respond as expected
- Check whether the app is in offline mode.
- Add an API key in the Settings dialog if you want live AI responses.

## 11. Future improvements

Possible enhancements include:

- a true local LLM option
- richer chess rules and AI
- richer football gameplay
- voice input and output
- improved conversation memory
- export and import of chat history

## 12. Summary

Scott AI Sim is a compact desktop-style assistant that brings together chat, simulation, and mini-games in one app. It is easy to run locally, simple to extend, and suitable for demonstrations, prototyping, or personal experimentation.
