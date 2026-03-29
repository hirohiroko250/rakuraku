/**
 * Puppeteer ブラウザ起動の共通設定
 */

const puppeteer = require('puppeteer');

const wait = ms => new Promise(r => setTimeout(r, ms));

/**
 * ブラウザを起動する
 * @param {object} options
 * @param {boolean} [options.headless=true] - ヘッドレスモード
 * @param {boolean} [options.maximize=false] - ウィンドウ最大化
 * @returns {Promise<import('puppeteer').Browser>}
 */
async function launchBrowser(options = {}) {
  const { headless = true, maximize = false } = options;
  const args = [];
  if (maximize) {
    args.push('--start-maximized', '--new-window');
  }

  return puppeteer.launch({
    headless,
    defaultViewport: maximize ? null : undefined,
    args,
  });
}

module.exports = { launchBrowser, wait };
