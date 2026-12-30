// 受け取ったリンクをアプリへ渡す。設定は住所の「#」の後ろにあり、どこへも送らない
{
  const PACKAGE = 'dev.angolmois.gyrometal';
  const show = () => {
    const code = location.hash.slice(1);
    // アプリが読める文字だけを通す。番号は、後で形式が増えても渡せるように決めない
    const isReady = /^GMP\d{1,4}\.[A-Za-z0-9_\-+/=]+$/.test(code);
    document.getElementById('ready').hidden = !isReady;
    document.getElementById('broken').hidden = isReady;
    if (!isReady) return;
    const page = location.origin + location.pathname;
    const install = encodeURIComponent(new URL('./#install', page).href);
    document.getElementById('open').href =
      `intent://${location.host}/gyrometal/p#${code}#Intent;scheme=https;package=${PACKAGE};S.browser_fallback_url=${install};end`;
  };
  document.getElementById('copy').addEventListener('click', async () => {
    const copied = document.getElementById('copied');
    try {
      await navigator.clipboard.writeText(location.href);
      copied.textContent = 'コピーしました';
    } catch {
      copied.textContent = 'コピーできませんでした。ブラウザのアドレスバーからコピーしてください';
    }
  });
  addEventListener('hashchange', show);
  show();
}
