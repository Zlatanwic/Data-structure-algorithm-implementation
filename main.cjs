// main.js
const { app, BrowserWindow } = require('electron');
const path = require('path');

// 判断当前环境是否为开发环境
const isDev = !app.isPackaged;

function createWindow() {
  // 创建浏览器窗口
  const win = new BrowserWindow({
    width: 1200, // 初始窗口宽度
    height: 800, // 初始窗口高度
    webPreferences: {
      // 预加载脚本，是渲染进程和主进程之间的安全桥梁
      // preload: path.join(__dirname, 'preload.js'),
      
      // 注意：为了安全，建议保持以下两个选项的默认值
      contextIsolation: true, // 上下文隔离
      nodeIntegration: false, // 是否集成 Node.js
    },
  });
  // win.webContents.openDevTools(); // <--- 强制打开开发者工具
  if (isDev) {
    // 在开发环境下，加载 Vite 的开发服务器URL
    // 你的 Vite 项目默认端口是 5173，如果修改过，请同步更改
    win.loadURL('http://localhost:5175');
    // 自动打开开发者工具
    win.webContents.openDevTools();
  } else {
    // 在生产环境下，加载打包后 Vue 应用的 index.html 文件
    win.loadFile(path.join(__dirname, 'dist/index.html'));
  }
}

// 当 Electron 初始化完成后，创建应用窗口
app.whenReady().then(createWindow);

// 当所有窗口关闭时退出应用（在 macOS 上除外）
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// 在 macOS 上，当点击 dock 图标并且没有其他窗口打开时，重新创建一个窗口
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});