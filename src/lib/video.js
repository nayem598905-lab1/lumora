export function parseVideo(link) {
  let u;
  try { u = new URL(link.trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^(www|m)\./, '');
  const parts = u.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' || host === 'youtube.com') {
    const id = host === 'youtu.be' ? parts[0]
      : u.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(parts[0]) ? parts[1] : null);
    if (!/^[\w-]{11}$/.test(id || '')) return null;
    return { type: 'frame', src: `https://www.youtube.com/embed/${id}?playsinline=1&rel=0`,
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, tall: parts[0] === 'shorts' };
  }
  if (host === 'vimeo.com') {
    const id = parts.find((p) => /^\d+$/.test(p));
    return id ? { type: 'frame', src: `https://player.vimeo.com/video/${id}` } : null;
  }
  if (host === 'drive.google.com') {
    const id = u.pathname.match(/\/d\/([\w-]+)/)?.[1] || u.searchParams.get('id');
    return id ? { type: 'frame', src: `https://drive.google.com/file/d/${id}/preview` } : null;
  }
  if (host === 'facebook.com' || host === 'fb.watch') {
    return { type: 'frame', src: `https://www.facebook.com/plugins/video.php?show_text=false&href=${encodeURIComponent(u.href)}`,
      tall: parts[0] === 'reel' };
  }
  if (/\.m3u8$/i.test(u.pathname)) return { type: 'hls', src: u.href };
  if (/\.(mp4|webm|ogg|mov|m4v)$/i.test(u.pathname)) return { type: 'file', src: u.href };
  return null;
}

export function videoCard(v) {
  const a = document.createElement('a');
  a.className = 'card';
  a.href = `/watch?v=${v.id}`;
  const pic = document.createElement('div');
  pic.className = 'thumb';
  const thumb = parseVideo(v.url)?.thumb;
  if (thumb) pic.style.backgroundImage = `url("${thumb}")`;
  else pic.textContent = '▶';
  const title = document.createElement('h3');
  title.textContent = v.title;
  a.append(pic, title);
  return a;
}
