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

function paintFallback(pic, title) {
  pic.replaceChildren();
  pic.style.backgroundImage = 'linear-gradient(135deg,#242044,#111827)';
  const label = document.createElement('span');
  label.textContent = title || 'ভিডিও';
  label.style.cssText = 'display:flex;align-items:center;justify-content:center;text-align:center;width:100%;height:100%;padding:12px;color:#fff;font-weight:600;overflow-wrap:anywhere';
  pic.append(label);
}

function setThumbnail(pic, url, title) {
  const img = document.createElement('img');
  img.alt = '';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
  img.onerror = () => paintFallback(pic, title);
  img.src = url;
  pic.replaceChildren(img);
}

function captureVideoFrame(pic, url, title) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.crossOrigin = 'anonymous';
  video.onloadedmetadata = () => {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return paintFallback(pic, title);
    try { video.currentTime = Math.min(1, video.duration / 2); }
    catch { paintFallback(pic, title); }
  };
  video.onseeked = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = Math.round(480 * (video.videoHeight / video.videoWidth || 9 / 16));
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      setThumbnail(pic, canvas.toDataURL('image/jpeg', 0.78), title);
    } catch { paintFallback(pic, title); }
    video.removeAttribute('src');
    video.load();
  };
  video.onerror = () => paintFallback(pic, title);
  video.src = url;
}

export function videoCard(v) {
  const a = document.createElement('a');
  a.className = 'card';
  a.href = `/watch?v=${v.id}`;
  const pic = document.createElement('div');
  pic.className = 'thumb';
  pic.style.cssText = 'position:relative;overflow:hidden;background:#171525;display:flex;align-items:center;justify-content:center;aspect-ratio:16/9';
  const info = parseVideo(v.url);
  const thumb = info?.thumb || (info?.type === 'frame' && info.src.includes('drive.google.com/file/d/')
    ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(info.src.split('/d/')[1].split('/')[0])}&sz=w640`
    : info?.type === 'frame' && info.src.includes('player.vimeo.com/video/')
      ? `https://vumbnail.com/${info.src.split('/video/')[1].split(/[?&]/)[0]}.jpg`
      : null);
  if (thumb) setThumbnail(pic, thumb, v.title);
  else if (info?.type === 'file') captureVideoFrame(pic, info.src, v.title);
  else paintFallback(pic, v.title);
  a.setAttribute('aria-label', v.title);
  a.style.position = 'relative';
  a.append(pic);

  const play = document.createElement('span');
  play.setAttribute('aria-hidden', 'true');
  play.textContent = '▶';
  play.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;padding-left:4px;box-sizing:border-box;background:rgba(0,0,0,.68);border:2px solid rgba(255,255,255,.9);color:#fff;font-size:23px;line-height:1;pointer-events:none;box-shadow:0 2px 12px rgba(0,0,0,.35)';
  a.append(play);

  // Each video card gets its own ad placement underneath it.
  const item = document.createElement('div');
  item.className = 'video-item';
  item.style.cssText = 'display:flex;flex-direction:column;gap:8px;min-width:0';
  item.append(a);

  const ad = document.createElement('div');
  ad.className = 'video-ad';
  ad.setAttribute('aria-label', 'বিজ্ঞাপন');
  ad.style.cssText = 'width:100%;min-height:60px;display:flex;justify-content:center;align-items:center;overflow:hidden;background:rgba(255,255,255,.035);border:1px solid rgba(148,163,184,.12);border-radius:10px;padding:4px';
  item.append(ad);

  // Isolate each ad in its own iframe so the ad network's global
  // atOptions variable cannot be overwritten by another video card.
  const adFrame = document.createElement('iframe');
  adFrame.title = 'বিজ্ঞাপন';
  adFrame.width = '468';
  adFrame.height = '60';
  adFrame.loading = 'lazy';
  adFrame.referrerPolicy = 'no-referrer-when-downgrade';
  adFrame.style.cssText = 'display:block;width:100%;max-width:468px;height:60px;border:0;overflow:hidden';
  adFrame.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;overflow:hidden"><script>window.atOptions={key:'9c2e57bda36f237f78c5587c18685a6d',format:'iframe',height:60,width:468,params:{}};<\/script><script data-cfasync="false" src="https://brijmohan.org/22/9c2e57bda36f237f78c5587c18685a6d"><\/script></body></html>`;
  ad.append(adFrame);

  return item;
}
