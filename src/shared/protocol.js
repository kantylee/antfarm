// AntFarm 發光蟻巢 跨裝置通訊協議與房號工具

export const MSG_TYPE = {
  FEED: 'feed',       // 投入 5 款餌料 ({ count, angleDeg, xNorm, foodType })
  TRAIL: 'trail',     // 手繪費洛蒙引導光軌 ({ xNorm, yNorm, active, kind })
  LAMP: 'lamp',       // 地下聚光觀察暖燈 ({ on, xNorm, yNorm })
  MIST: 'mist',       // 地底菌圃與土層保濕噴霧 ({ xNorm, strength })
  KNOCK: 'knock',     // 敲擊玻璃／搖手機：釋放警戒波或觸發雙巢偵察對峙 ({ strength })
  HARVEST: 'harvest', // 缸內回饋：工蟻搬回餌料 ({ species, food, isFavorite })
  SKIRMISH: 'skirmish', // 缸內回饋：兵蟻擊退外來偵察蟻 ({ defender, result })
  HATCH: 'hatch',     // 缸內回饋：育嬰室新蟻破繭羽化 ({ caste, species })
};

const ROOM_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function sanitizeRoomCode(raw) {
  if (!raw) return '';
  return String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function generateRoomCode(len = 4) {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return out;
}

export function getOrCreateRoomCode(role) {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = sanitizeRoomCode(params.get('room'));
  if (fromUrl) {
    try { sessionStorage.setItem('antfarm-room', fromUrl); } catch {}
    return fromUrl;
  }

  if (role === 'tank') {
    let saved = '';
    try { saved = sanitizeRoomCode(sessionStorage.getItem('antfarm-room')); } catch {}
    const code = saved || generateRoomCode(4);
    try {
      sessionStorage.setItem('antfarm-room', code);
      const url = new URL(window.location.href);
      url.searchParams.set('room', code);
      window.history.replaceState({}, '', url.toString());
    } catch {}
    return code;
  }

  return '';
}

export function tankPeerId(room) {
  return `antfarm-v1-${sanitizeRoomCode(room)}`;
}
