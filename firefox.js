const { dialog } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

module.exports = url => {
  if (!/^https?:\/\//i.test(url)) return;
  const exe = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .map(d => path.join(d, 'Mozilla Firefox', 'firefox.exe'))
    .find(p => fs.existsSync(p));
  if (!exe) {
    dialog.showErrorBox('Firefox introuvable', 'Installez Firefox, puis réessayez.');
    return;
  }
  spawn(exe, ['-new-tab', url], { detached: true, stdio: 'ignore' }).unref();
};