import { execFileSync } from 'node:child_process';

// Match only the temporary profile this probe created. Both supported Windows
// browsers use the same ProcessName filter; the unique path is the safety net.
export function browserCleanupScript(profile) {
  const quoted = profile.replace(/'/g, "''");
  return `Get-CimInstance Win32_Process | Where-Object { ($_.Name -eq 'msedge.exe' -or $_.Name -eq 'chrome.exe') -and $_.CommandLine -like '*${quoted}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`;
}

// Returns true when at least one cleanup method ran. The taskkill fallback
// covers a blocked or unavailable PowerShell, even though Edge may relaunch.
export function stopBrowserProfile(profile, {
  platform = process.platform,
  browser = null,
  run = execFileSync
} = {}) {
  if (platform === 'win32') {
    try {
      run('powershell.exe', ['-NoProfile', '-Command', browserCleanupScript(profile)], {
        stdio: 'ignore',
        windowsHide: true
      });
      return true;
    } catch {}
    if (browser?.pid) {
      try {
        run('taskkill', ['/pid', String(browser.pid), '/T', '/F'], { stdio: 'ignore' });
        return true;
      } catch {}
    }
    return false;
  }
  try {
    browser?.kill?.('SIGKILL');
    return true;
  } catch {
    return false;
  }
}
