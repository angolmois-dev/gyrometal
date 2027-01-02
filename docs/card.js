// 配布ページの動く部分。カードの絵は、アプリの描画で左右40度まで25段に傾けて描いたもの
{
  const LAST = 24;
  const card = document.getElementById('card');
  const slider = document.getElementById('tilt');
  const hint = document.getElementById('hint');
  const brush = card.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames = [];
  let shown = -1, position = 8, target = 8, isAuto = !calm, isVisible = true, start = null, hasSensor = false;

  const load = i => new Promise(done => {
    const image = new Image();
    image.onload = () => { frames[i] = image; done(); };
    image.onerror = done;
    image.src = `img/tilt/${String(i).padStart(2, '0')}.webp`;
  });

  /** 今の傾きの絵を出す。まだ届いていない絵は飛ばす。 */
  const show = () => {
    const i = Math.round(position);
    card.style.transform = `rotateY(${(0.5 - position / LAST) * 36}deg)`;
    if (i === shown || !frames[i]) return;
    brush.clearRect(0, 0, card.width, card.height);
    brush.drawImage(frames[i], 0, 0, card.width, card.height);
    shown = i;
  };

  const step = now => {
    if (isVisible) {
      if (isAuto) {
        start ??= now;
        target = LAST / 2 - 0.42 * LAST * Math.cos((now - start) / 1500);
      }
      position += (target - position) * (calm ? 1 : 0.14);
      if (isAuto) slider.value = position;
      show();
    }
    requestAnimationFrame(step);
  };

  const tiltTo = value => {
    isAuto = false;
    target = Math.min(LAST, Math.max(0, value));
  };

  slider.addEventListener('input', () => tiltTo(Number(slider.value)));
  const follow = event => {
    const box = card.parentElement.getBoundingClientRect();
    tiltTo((event.clientX - box.left) / box.width * LAST);
    slider.value = target;
  };
  card.addEventListener('pointerdown', event => { card.setPointerCapture(event.pointerId); follow(event); });
  card.addEventListener('pointermove', event => { if (event.pointerType === 'mouse' || event.buttons) follow(event); });

  // 端末を傾けたとき。横への傾きは、アプリの LightDirection.sideways と同じ式で出す。右の端が上がる向きが正
  addEventListener('deviceorientation', event => {
    if (event.gamma === null || event.beta === null) return;
    const [pitch, roll] = [event.beta, event.gamma].map(degrees => degrees * Math.PI / 180);
    const flatness = Math.abs(Math.cos(pitch));
    const sideways = -Math.sin(roll) * Math.cos(pitch) / Math.max(flatness, 0.35);
    if (!hasSensor) hint.textContent = 'スマートフォンを傾けると、カードも傾きます';
    hasSensor = true;
    tiltTo(LAST / 2 + Math.asin(sideways) * 180 / Math.PI / 40 * LAST / 2);
    slider.value = target;
  });
  // 初めの設定で傾きのセンサーを止めているブラウザがある
  if (/Android/.test(navigator.userAgent)) {
    setTimeout(() => {
      if (!hasSensor) hint.textContent = 'このブラウザからは傾きを読めないので、カードをなぞって傾けてください';
    }, 2500);
  }

  new IntersectionObserver(entries => { isVisible = entries.at(-1).isIntersecting; }).observe(card);

  const names = [
    ['AURA', 'オーラ'], ['LUMINOUS', '蓄光'], ['FOGGY_GLASS', 'くもりガラス'],
    ['NEON_LINE', 'ネオンの線'], ['LINE_FOIL_GOLD', '線の箔・金'], ['LINE_FOIL_RAINBOW', '線の箔・虹'],
    ['ENGRAVED_FOIL', '彫り箔'], ['IRIDESCENT', '玉虫色'], ['FLOATING_FIGURES', '浮かぶ図柄'],
    ['VORONOI', 'ステンドグラス'], ['PRISM_PYRAMID', 'プリズム'], ['SEIGAIHA', '青海波'], ['STAINED_GLASS', 'ステンドグラス・光'],
    ['KINTSUGI', '金継ぎ'], ['RADIAL_GLOW', 'レインボー放射'], ['CRACKED_ICE', 'クラックアイス'], ['OPAL', 'オパール'],
    ['UNDERWATER', '水底'], ['KALEIDOSCOPE', '万華鏡'], ['PALE_PRISM_ROSE', '淡・ローズ'], ['HEART_CUTE', 'キュートハート'],
    ['AURORA_RAYS', 'うねる後光'], ['SHOOTING_STARS', '流れ星'],
  ];
  document.getElementById('patterns').innerHTML = names
    .map(([id, name]) => `<li><img src="img/pattern/${id.toLowerCase()}.webp" width="300" height="419" alt="" loading="lazy">${name}</li>`)
    .join('');

  // 「おまかせ」の見本。絵は、アプリの抽選が選んだ見た目を、アプリの描画で描いたもの。u は普段、r は激レア
  const usual = ['u1', 'u12', 'u34', 'u28', 'u8', 'u40', 'u4', 'u16', 'u36', 'u30', 'u48', 'u24'];
  const rare = ['r10', 'r6', 'r7'];
  const RARE_EVERY = 6;
  const pick = document.getElementById('pick');
  const result = document.getElementById('result');
  const drawn = i => {
    const isRare = i % RARE_EVERY === RARE_EVERY - 1;
    const rares = Math.floor((i + 1) / RARE_EVERY);
    const name = isRare ? rare[(rares - 1) % rare.length] : usual[(i - rares) % usual.length];
    return {isRare, src: `img/random/${name}.webp`};
  };
  let presses = 0, isBusy = false;
  const prepare = () => {
    const image = new Image();
    image.src = drawn(presses).src;
    return image;
  };
  let next = null;
  // 近くまで読み進めてから、次の1枚を取りに行く
  new IntersectionObserver((entries, observer) => {
    if (!entries.at(-1).isIntersecting) return;
    next ??= prepare();
    observer.disconnect();
  }, {rootMargin: '300px'}).observe(pick);
  document.getElementById('random').addEventListener('click', async () => {
    if (isBusy) return;
    isBusy = true;
    const {isRare, src} = drawn(presses);
    try {
      await (next ?? prepare()).decode();
      pick.firstElementChild.src = src;
      presses++;
      result.textContent = isRare ? '激レアが出ました' : '選び直しました。もう一度押すと、また変わります。';
      result.classList.toggle('rare', isRare);
      if (!calm) {
        pick.className = `pick ${isRare ? 'rare' : 'usual'}`;
        await Promise.all(pick.lastElementChild.getAnimations().map(light => light.finished));
        pick.className = 'pick';
      }
    } catch {
      result.textContent = '見本の絵を読み込めませんでした。もう一度押してください。';
    } finally {
      next = prepare();
      isBusy = false;
    }
  });

  load(8).then(() => {
    show();
    Promise.all(Array.from({length: LAST + 1}, (_, i) => i).filter(i => i !== 8).map(load)).then(() => requestAnimationFrame(step));
  });
}
