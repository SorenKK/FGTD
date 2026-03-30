const { app, BrowserWindow, ipcMain, dialog, Menu, shell, session } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const treeKill = require('tree-kill'); 
const fs = require('fs');

// -----------------------------------------------------------------------------
// 1. SETTINGS & GPU CONFIGURATION
// -----------------------------------------------------------------------------

const userDataPath = app.getPath('userData');
const settingsPath = path.join(userDataPath, 'settings.json');

// Default settings: GPU è TRUE di default
let currentSettings = { enableGpu: true };

// Load settings
try {
  if (fs.existsSync(settingsPath)) {
    currentSettings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
  }
} catch (e) {
  console.error("Error reading settings:", e);
}

// Check environment
const isDev = !app.isPackaged;
console.log("Environment:", isDev ? "Development" : "Production");
console.log("GPU Enabled:", currentSettings.enableGpu);

// DISABLE GPU IF REQUESTED
if (!currentSettings.enableGpu) {
    console.log("⚠️ Disabling Hardware Acceleration (User Setting)...");
    app.disableHardwareAcceleration();
}

// --- VARIABILI GLOBALI ---
let backendProcess = null;
let isBackendRunning = false; 
let isQuitting = false;       

// Linux/Electron config
app.commandLine.appendSwitch('disable-dev-shm-usage');

// -----------------------------------------------------------------------------
// 2. ROBUST KILL FUNCTION (Promise + Timeout)
// -----------------------------------------------------------------------------

function killBackendWithPromise() {
    return new Promise((resolve) => {
        if (!backendProcess || !backendProcess.pid) {
            isBackendRunning = false;
            resolve();
            return;
        }

        console.log(`[Kill] Sending SIGKILL to tree PID: ${backendProcess.pid}...`);
        
        const safetyTimeout = setTimeout(() => {
            console.error("[Kill] Timeout reached! Forcing resolution.");
            backendProcess = null;
            isBackendRunning = false;
            resolve();
        }, 3000);

        treeKill(backendProcess.pid, 'SIGKILL', (err) => {
            clearTimeout(safetyTimeout); 
            if (err) {
                console.error(`[Kill] Error killing backend: ${err.message}`);
            } else {
                console.log("[Kill] Backend tree killed successfully.");
            }
            backendProcess = null;
            isBackendRunning = false;
            resolve();
        });
    });
}

// -----------------------------------------------------------------------------
// 3. MENU CONFIGURATION
// -----------------------------------------------------------------------------

function createAppMenu() {
  const template = [
    {
      label: 'File',
      submenu: [ 
        { 
            label: 'Open Data Folder',
            click: async () => { await shell.openPath(userDataPath); }
        },
        { type: 'separator' },
        { role: 'quit' } 
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' }, 
        { role: 'forceReload' }, 
        { role: 'toggleDevTools' },
        { type: 'separator' }, 
        {
            label: 'Factory Reset (Clear Cache)',
            click: async () => {
                const choice = dialog.showMessageBoxSync({
                    type: 'warning',
                    buttons: ['Yes, Clear & Restart', 'Cancel'],
                    title: 'Confirm Reset',
                    message: 'This will clear the application cache.',
                    detail: 'The application needs to restart to apply this change, If the application does not restart automatically,or if an empty window should open, please reopen it manually to apply the changes.'
                });
                
                if (choice === 0) {
                    console.log("Clearing cache...");
                    await session.defaultSession.clearCache();
                    
                    console.log("Killing backend before reset...");
                    isQuitting = true; 
                    await killBackendWithPromise(); 

                    // --- MODIFICA SIMULAZIONE PROD ---
                    // Riavvia SEMPRE automaticamente, anche in dev
                    console.log("Relaunching app...");
                    app.relaunch();
                    app.exit(0);
                }
            }
        },
        { type: 'separator' }, 
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, 
        { type: 'separator' }, { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [ { role: 'minimize' }, { role: 'close' } ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: async () => {
            await dialog.showMessageBox({
              title: 'About',
              message: 'App v1.0',
              detail: 'Electron + Python Backend (AppImage Mode)'
            });
          }
        },
        {
            label: 'Report an Issue',
            click: async () => {
                await shell.openExternal('https://github.com/SorenKK/FGTD'); 
            }
        },
        { type: 'separator' },
        {
          label: 'Troubleshooting / Rendering Issues', 
          click: async () => {
            await dialog.showMessageBox({
              type: 'info',
              title: 'Troubleshooting',
              message: 'Having display problems?',
              detail: 'If you experience white screens, flickering, or loading errors, try disabling "Hardware Acceleration" in the "GPU?" menu above.'
            });
          }
        }
      ]
    },
    {
      label: 'GPU?',
      submenu: [
        {
            label: 'NOTE: Change this setting only if you',
            enabled: false 
        },
        {
            label: 'experience rendering errors or blank screens.',
            enabled: false
        },
        { type: 'separator' },
        {
          label: 'Enable Hardware Acceleration',
          type: 'checkbox',
          checked: currentSettings.enableGpu,
          click: () => toggleGpuSetting()
        },
        { type: 'separator' },
        {
            label: currentSettings.enableGpu ? 'Status: Active' : 'Status: Disabled (Safe Mode)',
            enabled: false
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// --- FUNZIONE TOGGLE GPU (FORZATA PER SIMULARE PRODUZIONE) ---
async function toggleGpuSetting() {
  const newState = !currentSettings.enableGpu;
  const stateText = newState ? "ENABLED" : "DISABLED";

  const choice = dialog.showMessageBoxSync({
    type: 'question',
    buttons: ['Restart Now', 'Cancel'],
    defaultId: 0,
    title: 'Restart Required',
    message: `You have set GPU Acceleration to: ${stateText}`,
    detail: 'The application needs to restart to apply this change, If the application does not restart automatically,or if an empty window should open, please reopen it manually to apply the hardware acceleration changes.'
  });

  if (choice === 0) {
    // 1. Salva Impostazioni
    currentSettings.enableGpu = newState;
    try {
      fs.writeFileSync(settingsPath, JSON.stringify(currentSettings, null, 2));
    } catch (e) {
      console.error("Error saving settings:", e);
    }
    
    // 2. Uccidi Backend
    console.log("Preparing to restart...");
    isQuitting = true; 
    await killBackendWithPromise();

    // 3. Riavvio Incondizionato (Simulazione Produzione)
    // Rimuoviamo il controllo "if (isDev)" per vedere l'effetto reale
    console.log("Relaunching app now (Production Simulation).");
    app.relaunch();
    app.exit(0); 
  } else {
    createAppMenu(); 
  }
}

// -----------------------------------------------------------------------------
// IPC HANDLERS
// -----------------------------------------------------------------------------

ipcMain.handle('choose-save-location', async () => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Save Excel File',
    defaultPath: 'filtered_table.xlsx',
    filters: [{ name: 'Excel Files', extensions: ['xlsx'] }],
  });
  return canceled ? null : filePath;
});

// -----------------------------------------------------------------------------
// FUNZIONE START BACKEND
// -----------------------------------------------------------------------------

function startBackend() {
  console.log('--- Starting Backend (APPIMAGE MODE) ---');
  if (isBackendRunning) {
    console.log('Backend already online.');
    return;
  }

  // Se è dev, cerca l'AppImage nella cartella backend locale.
  // Se è prod, cerca in resourcesPath
  const basePath = isDev
    ? path.join(__dirname, "backend", "Backend-x86_64.AppImage")
    : path.join(process.resourcesPath, "backend", "Backend-x86_64.AppImage");

  console.log('Backend path:', basePath);

  try {
      if (!fs.existsSync(basePath)) {
          throw new Error(`AppImage not found at: ${basePath}`);
      }
      try {
          fs.chmodSync(basePath, '755'); 
          console.log("Permissions set to 755 for backend.");
      } catch (permErr) {
          console.error("Warning: Could not set permissions on backend:", permErr,"Check whether Backend-x86_64.AppImage has execute permissions enabled.");
      }

      backendProcess = spawn(basePath, [], {
        stdio: 'inherit',
        detached: false,
        windowsHide: true,
        shell: false 
      });

      backendProcess.on('error', (error) => {
        console.error(`Error during backend launch: ${error.message}`);
        dialog.showErrorBox("Backend Error", "Failed to start AppImage backend.\n" + error.message);
      });

      backendProcess.on('exit', (code, signal) => {
        console.log(`Backend terminated with code ${code} and signal ${signal}`);
        isBackendRunning = false;
        backendProcess = null;
      });

      isBackendRunning = true;
      console.log('Backend started with PID:', backendProcess.pid);
  } catch (e) {
      console.error("CRITICAL: Failed to spawn backend process:", e);
      dialog.showErrorBox("Backend Launch Error", e.message);
  }
}

// -----------------------------------------------------------------------------
// WINDOW & LIFECYCLE
// -----------------------------------------------------------------------------

function createWindow() {
  const win = new BrowserWindow({
    width: 1024,
    height: 768,
    icon: path.join(__dirname, 'assets', 'favicon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:3000');
  } else {
    const indexPath = path.join(__dirname, 'frontend', 'build', 'index.html');
    win.loadFile(indexPath).catch(err => console.error(err));
  }
}

app.whenReady().then(() => {
  createAppMenu();
  startBackend(); 
  createWindow();
});

// FINAL CLEANUP HANDLER
app.on('before-quit', async (event) => {
    if (isQuitting) return;

    if (backendProcess) {
        console.log('App closing: Cleaning up backend...');
        event.preventDefault(); 
        isQuitting = true;      
        
        await killBackendWithPromise();
        
        console.log('Cleanup finished. Exiting Electron.');
        app.exit(0); 
    }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});