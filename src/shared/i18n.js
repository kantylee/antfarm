// 中英文雙語切換引擎（Beetle）— 含 takeRecords() + appliedTextMap 雙重防覆寫保護

const STORAGE_KEY = 'pet-ecosystem-lang';
const origTextMap = new WeakMap();
const origAttrMap = new WeakMap();
const appliedTextMap = new WeakMap();

const EXACT_MAP = {
  '互動甲蟲缸 Beetle · 跨屏生態飼育箱': 'Interactive Beetle Terrarium',
  '3D 養蟲道具箱 · 3D Beetle Toolbox': '3D Beetle Toolbox',
  '單機模式': 'Solo Mode',
  '單機試玩中': 'Solo Mode',
  '內嵌 3D 道具箱已連動': 'Inline 3D Box Linked',
  '寬屏全景': 'Widescreen',
  '迷你畫框': 'Mini Frame',
  '全息鏡像': 'Holo Mirror',
  '🌲 雜木林夜色': '🌲 Oak Forest',
  '🪵 溫室飼育箱': '🪵 Moss Box',
  '🌙 深夜活躍': '🌙 Night Mode',
  '☀️ 晨光白天': '☀️ Daytime',
  '⚔️ 甲蟲相撲': '⚔️ Beetle Sumo',
  '🔦 手電筒：關': '🔦 Torch: Off',
  '🔦 手電筒：開': '🔦 Torch: On',
  '💦 保濕噴霧': '💦 Mist Spray',
  '🍯 黑糖果凍': '🍯 Brown Sugar',
  '🍌 香蕉乳酸凍': '🍌 Banana Jelly',
  '🍎 蘋果樹液凍': '🍎 Apple Jelly',
  '🫐 高蛋白花蜜凍': '🫐 Power Nectar',
  '🪵 橡樹琥珀樹液': '🪵 Oak Sap',
  '🪲 甲蟲圖鑑': '🪲 Beetles',
  '🔇 音效：關': '🔇 Sound: Off',
  '🔊 音效：開': '🔊 Sound: On',
  '🍮 內嵌 3D 道具箱': '🍮 3D Toolbox',
  '📱 手機配對': '📱 Phone QR',
  '全息倒像模式：放上透明壓克力三角錐即可看到懸浮巨甲蟲': 'Holo Mirror Mode: place a clear acrylic pyramid to view floating giant beetles',
  '🪲 12 種世界巨型甲蟲圖鑑': '🪲 12 Giant Beetle Species',
  '自由增減兜蟲、巨扁鍬、巨天牛與花金龜（最多 10 隻）': 'Add or remove Rhino, Giant Stag, Longhorn & Goliath beetles (max 10)',
  '自由增減兜蟲、巨扁鍬、巨天牛與花金龜（新加入從幼蟲起養 2 分鐘，最多 10 隻）': 'Add or remove Rhino, Giant Stag, Longhorn & Goliath beetles (newly added start as 2-min larvae, max 10)',
  '⚔️ 巨獸全明星': '⚔️ Giant All-Stars',
  '🪲 巨扁鍬稱霸': '🪲 Giant Stags',
  '🪵 巨型天牛林': '🪵 Giant Longhorns',
  '👑 兜蟲戰神團': '👑 Rhino Kings',
  '🍮 3D 養蟲道具箱（即時連動）': '🍮 3D Beetle Toolbox (Live)',
  '點箱內投果凍／樹液 · 拖曳撥弄甲蟲角或土丘 · 點 ⚔️ 號召巨甲蟲上木幹相撲！': 'Click to drop jelly/sap · Drag to nudge horns or soil mounds · Click ⚔️ for Sumo!',
  '點箱內投果凍／樹液 · 噴霧滋潤腐植土讓幼蟲羽化更大 · 滿 2 分鐘自動變態破土成蟲！': 'Click to drop jelly/sap · Mist humus to grow larger larvae · Metamorphosis at 2 min!',
  '📱 手機掃碼開啟 3D 養蟲道具箱': '📱 Scan QR for 3D Beetle Toolbox',
  '目前甲蟲缸房號': 'Beetle Room Code',
  '換新房號': 'New Room',
  '複製連結': 'Copy Link',
  '切換 HTTPS / HTTP': 'Switch HTTPS / HTTP',
  '切換 HTTPS': 'Switch HTTPS',
  '切換 HTTP': 'Switch HTTP',
  '新分頁開 3D 道具箱': 'Open 3D Box in Tab',
  '🧭 啟用陀螺儀': '🧭 Enable Gyro',
  '🧭 陀螺儀運作中': '🧭 Gyro Active',
  '輸入甲蟲缸 4 碼房號': 'Enter 4-char Room Code',
  '連線': 'Join',
  '開甲蟲缸 →': 'Open Tank →',
  '在此滑動手指撥弄甲蟲角或逗出土丘': 'Slide here to nudge beetle horns or wake burrows',
  '泰坦天牛被輕撥會嘶鳴警戒，巨扁鍬會張顎舉足！': 'Titan beetles hiss & giant stags flare mandibles!',
  '🔦 目前：手電筒已關閉': '🔦 Torch: Off (Tap to Enable)',
  '🔦 目前：手電筒已開啟': '🔦 Torch: On (Slide to Aim)',
  '滑動控制光束位置，吸引夜行甲蟲與大王花金龜！': 'Slide to aim light cone & attract nocturnal beetles!',
  '按壓噴出腐植土保濕水霧': 'Press for Humus Mist Spray',
  '提升濕度，讓黃金鬼鍬形蟲爆發透亮純金光澤！': 'Boosts humidity so Golden Stags shine bright gold!',
  '歪斜手機或左右拖曳盒身倒果凍（立起自動補滿）': 'Tilt phone or drag jar to pour jellies (upright to refill)',
  '◀ 左倒': '◀ Left',
  '右倒 ▶': 'Right ▶',
  '🍯 黑糖凍': '🍯 Sugar',
  '🍌 香蕉凍': '🍌 Banana',
  '🍎 蘋果凍': '🍎 Apple',
  '🫐 花蜜凍': '🫐 Nectar',
  '🪵 橡樹液': '🪵 Oak Sap',
  '🍮 果凍盒': '🍮 Jelly Jar',
  '🪥 逗蟲刷': '🪥 Brush',
  '🔦 手電筒': '🔦 Torch',
  '💦 保濕霧': '💦 Mister',
  '🪵 敲木開戰': '🪵 Knock / Sumo',
  '敲擊樹幹震醒甲蟲或號召相撲！': 'Knock oak log to wake beetles or start/cheer Sumo!',
  '前蛹準備築蛹室中': 'Prepupa · Preparing pupal cell',
  '三齡巨幼蟲腐植土大口進食中': 'L3 Giant Grub · Feeding in humus',
  '二齡幼蟲穩健成長中': 'L2 Larva · Growing steadily',
  '初齡幼蟲土中萌芽中': 'L1 Larva · Hatching in humus',
  '正在壓實構築橢圓蛹室': 'Compacting oval pupal cell',
  '蛹室羽化變態中（漸顯巨角）': 'Pupating · Horns forming',
  '破蛹掀開土層羽化而出！': 'Eclosing & climbing out!',
  '剛羽化破土！甲殼閃耀固化中': 'Freshly emerged · Hardening shell',
  '樹幹相撲角力中': 'Log Sumo Wrestling',
  '腐植土熟睡中': 'Sleeping in Humus',
  '低頭刨土藏身中': 'Digging into Soil',
  '展翅嗡嗡低飛中': 'Buzzing in Flight',
  '被撬飛翻滾中！': 'Tossed & Tumbling!',
  '大口舔食果凍中': 'Feasting on Jelly',
  '被手電筒吸引聚集': 'Drawn to Torchlight',
  '樹幹霸氣巡邏中': 'Patrolling Oak Log',
  '腐植土表層探索中': 'Exploring Humus Floor',
  '連線中…': 'Connecting…',
  '歪斜手機把果凍倒進甲蟲缸': 'Tilt phone to drop jellies',
  '拖曳或拉滑桿倒果凍': 'Drag or slide to drop jellies',
  '歪手機把果凍倒進去': 'Tilt phone to drop jellies',
  '歪斜或拖曳測試物理': 'Tilt or drag to test physics',
  '○ 尚未配對房號': '○ No Room Paired',
  '請在上方輸入 4 碼房號': 'Enter 4-char room code above',
  '○ 離線試玩': '○ Offline Demo',
  '請確認電腦已開甲蟲缸': 'Make sure beetle tank is open on PC',
  '請確認電腦已開啟同房號甲蟲缸': 'Ensure PC tank uses same room code',
  '黑糖凍': 'Brown Sugar',
  '香蕉凍': 'Banana',
  '蘋果凍': 'Apple',
  '花蜜凍': 'Nectar',
  '橡樹液': 'Oak Sap',
  '巴拉望巨扁鍬': 'Palawan Giant Stag',
  '蘇門答臘巨扁鍬': 'Sumatra Giant Stag',
  '泰坦天牛': 'Titan Beetle',
  '長牙鹿角天牛': 'Sabertooth Longhorn',
  '長戟大兜蟲': 'Hercules Beetle',
  '南洋大兜蟲': 'Caucasus Beetle',
  '獨角仙': 'Rhinoceros Beetle',
  '毛象大兜蟲': 'Elephant Beetle',
  '長頸鹿鋸鍬': 'Giraffe Stag',
  '黃金鬼鍬形蟲': 'Golden Stag',
  '彩虹鍬形蟲': 'Rainbow Stag',
  '大王花金龜': 'Goliath Beetle',
  '平直巨顎': 'Long Jaws',
  '超寬重甲': 'Heavy Armor',
  '世界巨天牛': 'Giant Hiss',
  '鹿角長牙': 'Antler Jaws',
  '雙角王者': 'Twin Horns',
  '三叉戰神': 'Trident',
  '經典Y角': 'Y-Horn',
  '絨金坦克': 'Heavy Tank',
  '極長鋸顎': 'Saw Jaws',
  '濕度透亮': 'Gold Sheen',
  '虹彩漸變': 'Iridescent',
  '展翅嗡飛': 'Buzz Flight',
  '關閉': 'Close',
  '點擊複製手機配對連結': 'Click to copy phone link',
  '號召兩隻巨甲蟲上主橫木友好相撲！': 'Call two giant beetles onto the log for friendly Sumo!',
  '食物存量': 'Jelly level',
  '傾斜角度': 'Tilt angle',
  'Cloudflare Workers 全球即時連線': 'Cloudflare Workers Live Relay',
  'GitHub Pages 純靜態 P2P': 'GitHub Pages Static P2P',
  '本機區網 HTTPS': 'Local LAN HTTPS',
  '本機區網 HTTP': 'Local LAN HTTP',
  '：正式 HTTPS，手機掃碼就能歪盒倒果凍、逗蟲毛刷、照手電筒與噴霧！': ': Trusted HTTPS — scan to pour jellies, brush horns, shine torch & mist!',
  '：正式 HTTPS，不同 Wi-Fi 的朋友也能掃碼一起養巨甲蟲！': ': Trusted HTTPS — friends on any network can scan and play together!',
  '：確保手機與電腦連同一 Wi-Fi；首次開啟點「進階 → 繼續前往」即可用陀螺儀。': ': Connect phone & PC to same Wi-Fi; tap Advanced → Proceed to enable gyro.',
  '：免憑證確認，支援手指拖曳傾斜倒果凍。': ': No cert prompt; supports drag pouring.',
  '💦 保濕噴霧滋潤腐植土！幼蟲營養加成，羽化體型將更大！': '💦 Mist nourished humus! Larvae will emerge larger!',
  '🥚 幼蟲正在化蛹變態中，馬上就要羽化破土開戰囉！': '🥚 Larvae are pupating — Sumo begins right after eclosion!',
  '⚠️ 場上需要至少兩隻非飛行巨甲蟲才能開戰！': '⚠️ Need at least 2 non-flying adult beetles for Sumo!',
  '🪵 輕敲橡樹幹，土裡的甲蟲幼蟲微微蠕動回應！': '🪵 Knocked oak log — larvae wriggle in response!',
};

const PHRASE_RULES = [
  [/^房號\s+(.+)$/, 'Room $1'],
  [/^● 已連線\s+房號\s+(.+)$/, '● Connected Room $1'],
  [/^● 已連線\s+(.+)$/, '● Connected $1'],
  [/^○ 尋找\s+房號\s+(.+)…$/, '○ Finding Room $1…'],
  [/^○ 連線房號\s+(.+)…$/, '○ Joining Room $1…'],
  [/已連線 (\d+) 台手機 \((.+)\)/, 'Connected $1 Phone ($2)'],
  [/待命 (.+) · 房號 (.+)/, 'Ready $1 · Room $2'],
  [/CF 全球即時/, 'CF Live'],
  [/區網/, 'LAN'],
  [/成蟲 (\d+) · 幼蟲 (\d+) · 化蛹 (\d+) · 鑽土 (\d+) · 果凍 (\d+) · 相撲 (\d+)/, 'Adults $1 · Larvae $2 · Pupae $3 · Burrowed $4 · Jelly $5 · Sumo $6'],
  [/甲蟲 (\d+) · 鑽土 (\d+) · 果凍 (\d+) · 進食 (\d+) · 相撲 (\d+)/, 'Beetles $1 · Burrowed $2 · Jelly $3 · Eaten $4 · Sumo $5'],
  [/甲蟲 (\d+) · 果凍 (\d+) · 進食 (\d+) · 相撲 (\d+)/, 'Beetles $1 · Jelly $2 · Eaten $3 · Sumo $4'],
  [/^🐛 (.+) · 前蛹準備期$/, '🐛 $1 · Prepupa'],
  [/^🐛 (.+) · 一齡幼蟲$/, '🐛 $1 · L1 Larva'],
  [/^🐛 (.+) · 二齡幼蟲$/, '🐛 $1 · L2 Larva'],
  [/^🐛 (.+) · 三齡幼蟲$/, '🐛 $1 · L3 Larva'],
  [/^🥚 (.+) · 築蛹室中$/, '🥚 $1 · Building Cell'],
  [/^🥚 (.+) · 化蛹階段$/, '🥚 $1 · Pupating'],
  [/^🥚 (.+) · 羽化破土中$/, '🥚 $1 · Eclosing'],
  [/^⏳ 距離變態 (.+)$/, '⏳ Morph in $1'],
  [/^⚖️ 體重 (.+) g$/, '⚖️ Weight $1 g'],
  [/^🦋 變態進度 (\d+)%$/, '🦋 Morph $1%'],
  [/^💧 保濕加成 \+(.+) mm$/, '💧 Mist Bonus +$1 mm'],
  [/🥚 (.+?) 滿 2 分鐘，開始在土中築蛹室變態！/, '🥚 $1 reached 2 min — building pupal cell!'],
  [/🥚 (.+?) 開始在土中築蛹室變態！/, '🥚 $1 is building its pupal cell!'],
  [/✨ (.+?) 羽化破土成蟲（(.+?) mm）🏆 大型個體！/, '✨ $1 emerged as adult ($2 mm) 🏆 Giant!'],
  [/✨ (.+?) 羽化破土成蟲（(.+?) mm）！/, '✨ $1 emerged as adult ($2 mm)!'],
  [/✨ (.+?) 羽化破土成蟲！/, '✨ $1 emerged as adult!'],
  [/🐛 放入了一隻 (.+?) 幼蟲（2 分鐘後變態羽化）！/, '🐛 Added $1 larva (morphs in 2 min)!'],
  [/🐛 甲蟲幼蟲還在土裡成長中，約 (\S+) 後開始變態羽化！/, '🐛 Larvae growing underground — metamorphosis in $1!'],
  [/已切換食物：/, 'Food: '],
  [/放入了一隻 (.+)！/, 'Added $1!'],
  [/勝出舉足炫耀！/, ' wins & raises legs!'],
  [/👑 霸主/, '👑 Champ'],
  [/🏆 大型個體/g, '🏆 Giant Record'],
  [/⚔️ (\d+) 勝/, '⚔️ $1 Wins'],
  [/超愛(.+)！/, ' loves $1!'],
  [/敲響樹幹！喚醒甲蟲或助威相撲！/, 'Knocked log! Waking beetles or cheering Sumo!'],
  [/敲木助威！場上巨甲蟲鬥志飆升！/, 'Log Knock Cheer! Sumo beetles surge with power!'],
  [/敲響老橡樹幹！號召巨甲蟲上樹相撲！/, 'Knocked oak log! Calling giant beetles for Sumo!'],
  [/敲響老橡樹幹，震醒底層腐植土裡的甲蟲！/, 'Knocked oak log — waking burrowed beetles!'],
  [/已切換：雜木林夜色/, 'Theme: Oak Forest Night'],
  [/已切換：溫室飼育箱/, 'Theme: Breeder Moss Box'],
  [/深夜降臨！甲蟲破土而出開始活躍巡邏/, 'Night falls! Beetles emerge to patrol'],
  [/白天到囉～部分甲蟲會鑽進腐植土裡休息/, 'Daytime! Some beetles burrow into humus'],
  [/誘蟲手電筒開啟！移動滑鼠可引導夜行甲蟲聚集/, 'Torch On! Move cursor to attract nocturnal beetles'],
  [/保濕噴霧滋潤腐植土！黃金鬼鍬形蟲金光更透亮/, 'Misting humus! Golden Stags shine brighter'],
  [/破土而出！/, ' emerged from soil!'],
  [/破土鑽出來活動！/, ' emerged from humus!'],
  [/鑽進腐植土裡休息了/, ' burrowed into humus'],
  [/被毛刷逗出腐植土了！/, ' was coaxed out of the soil!'],
  [/已切換到新房間：/, 'Switched to room: '],
  [/已複製手機連結！/, 'Phone link copied!'],
  [/已複製房號 (\S+) 手機連結！/, 'Room $1 link copied!'],
  [/巴拉望巨扁鍬/g, 'Palawan Giant Stag'],
  [/蘇門答臘巨扁鍬/g, 'Sumatra Giant Stag'],
  [/泰坦天牛/g, 'Titan Beetle'],
  [/長牙鹿角天牛/g, 'Sabertooth Longhorn'],
  [/長戟大兜蟲/g, 'Hercules Beetle'],
  [/南洋大兜蟲/g, 'Caucasus Beetle'],
  [/獨角仙/g, 'Rhinoceros Beetle'],
  [/毛象大兜蟲/g, 'Elephant Beetle'],
  [/長頸鹿鋸鍬/g, 'Giraffe Stag'],
  [/黃金鬼鍬形蟲/g, 'Golden Stag'],
  [/彩虹鍬形蟲/g, 'Rainbow Stag'],
  [/大王花金龜/g, 'Goliath Beetle'],
  [/黑糖果凍/g, 'Brown Sugar'],
  [/香蕉乳酸凍/g, 'Banana Jelly'],
  [/蘋果樹液凍/g, 'Apple Jelly'],
  [/高蛋白花蜜凍/g, 'Power Nectar'],
  [/橡樹琥珀樹液/g, 'Oak Sap'],
];

let currentLang = detectInitialLang();
let isApplying = false;
let observer = null;

function detectInitialLang() {
  try {
    const p = new URLSearchParams(window.location.search).get('lang');
    if (p === 'en' || p === 'zh') {
      localStorage.setItem(STORAGE_KEY, p);
      return p;
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {}
  return 'zh';
}

export function getLang() {
  return currentLang;
}

export function translateText(raw) {
  if (currentLang === 'zh' || !raw) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  if (EXACT_MAP[trimmed]) return raw.replace(trimmed, EXACT_MAP[trimmed]);
  let out = raw;
  for (const [re, rep] of PHRASE_RULES) {
    out = out.replace(re, rep);
  }
  return out;
}

function isInsideSkipped(node) {
  let el = node.nodeType === 1 ? node : node.parentElement;
  while (el) {
    if (el.dataset?.noI18n === '1' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return true;
    el = el.parentElement;
  }
  return false;
}

function applyNode(node) {
  if (isInsideSkipped(node)) return;
  if (node.nodeType === 3) {
    const val = node.nodeValue;
    if (!val || !val.trim()) return;
    if (!origTextMap.has(node)) origTextMap.set(node, val);
    const base = origTextMap.get(node);
    const target = currentLang === 'en' ? translateText(base) : base;
    if (node.nodeValue !== target) {
      node.nodeValue = target;
      appliedTextMap.set(node, target);
    }
  } else if (node.nodeType === 1) {
    for (const attr of ['placeholder', 'title']) {
      if (node.hasAttribute(attr)) {
        let store = origAttrMap.get(node);
        if (!store) { store = {}; origAttrMap.set(node, store); }
        if (!(attr in store)) store[attr] = node.getAttribute(attr);
        const base = store[attr];
        const target = currentLang === 'en' ? translateText(base) : base;
        if (node.getAttribute(attr) !== target) node.setAttribute(attr, target);
      }
    }
    for (const child of node.childNodes) applyNode(child);
  }
}

let origDocTitle = '';
function applyAll() {
  isApplying = true;
  try {
    if (!origDocTitle) origDocTitle = document.title;
    document.title = currentLang === 'en' ? translateText(origDocTitle) : origDocTitle;
    document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-Hant';
    if (document.body) applyNode(document.body);
    const btn = document.getElementById('btn-lang');
    if (btn) btn.textContent = currentLang === 'zh' ? '🌐 EN' : '🌐 中文';
  } finally {
    if (observer) observer.takeRecords();
    isApplying = false;
  }
}

export function setLang(lang, broadcast = true) {
  const next = lang === 'en' ? 'en' : 'zh';
  currentLang = next;
  try { localStorage.setItem(STORAGE_KEY, next); } catch {}
  applyAll();
  window.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang: next } }));
  if (broadcast) {
    document.querySelectorAll('iframe').forEach((f) => {
      try { f.contentWindow?.postMessage({ type: 'set-lang', lang: next }, '*'); } catch {}
    });
  }
}

export function toggleLang() {
  setLang(currentLang === 'zh' ? 'en' : 'zh');
}

export function initI18n() {
  const btn = document.getElementById('btn-lang');
  if (btn) {
    btn.dataset.noI18n = '1';
    btn.addEventListener('click', () => toggleLang());
  }

  applyAll();

  if (!observer && document.body) {
    observer = new MutationObserver((mutations) => {
      if (isApplying) return;
      isApplying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData') {
            if (!isInsideSkipped(m.target)) {
              const cur = m.target.nodeValue;
              if (appliedTextMap.get(m.target) === cur) continue;
              origTextMap.set(m.target, cur);
              if (currentLang === 'en') applyNode(m.target);
            }
          } else if (m.type === 'childList') {
            for (const n of m.addedNodes) {
              if (!isInsideSkipped(n)) {
                if (n.nodeType === 3) {
                  if (appliedTextMap.get(n) !== n.nodeValue) origTextMap.set(n, n.nodeValue);
                }
                if (currentLang === 'en') applyNode(n);
              }
            }
          }
        }
      } finally {
        observer.takeRecords();
        isApplying = false;
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  window.addEventListener('message', (ev) => {
    if (ev.data?.type === 'set-lang' && (ev.data.lang === 'en' || ev.data.lang === 'zh')) {
      if (ev.data.lang !== currentLang) setLang(ev.data.lang, false);
    }
  });

  window.addEventListener('storage', (ev) => {
    if (ev.key === STORAGE_KEY && (ev.newValue === 'en' || ev.newValue === 'zh')) {
      if (ev.newValue !== currentLang) setLang(ev.newValue, false);
    }
  });
}
