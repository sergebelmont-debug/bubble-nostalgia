import { t } from '../i18n';

/**
 * PARTAGE DU RÉSULTAT (Facebook : publication ou story)
 * -----------------------------------------------------
 * Le jeu dessine lui-même une image aux couleurs de Bubble Nostalgia :
 *   - carrée 1080 × 1080 pour une publication ;
 *   - verticale 1080 × 1920 pour une story.
 * Elle montre la photo, le résultat et l'adresse du jeu, pour que les amis
 * du joueur le découvrent.
 *
 * Sur téléphone : l'image passe par le menu de partage du système, où le
 * joueur choisit Facebook (fil d'actualité) ou Facebook Stories.
 * Sur ordinateur (pas de partage de fichier) : l'image est téléchargée et,
 * pour une publication, la fenêtre de partage de Facebook s'ouvre avec le
 * lien du jeu (Facebook n'accepte pas de texte pré-rempli : l'aperçu du lien
 * vient des balises og:… de index.html).
 *
 * Aucune donnée n'est envoyée par le jeu : c'est le joueur qui publie.
 */
export const GAME_URL = 'https://sergebelmont.com/bubble-nostalgia/';
/** Lien partagé : ?src=partage compte, dans les statistiques, les visiteurs venus d’un partage de joueur. */
const SHARE_URL = `${GAME_URL}?src=partage`;
const URL_LABEL = 'sergebelmont.com/bubble-nostalgia';

export type ShareFormat = 'post' | 'story';

export interface ShareContent {
  /** Photo affichée (adresse locale du jeu). */
  photo: string;
  /** Grande ligne du résultat (« Niveau 5 réussi », « 3ᵉ au classement »). */
  headline: string;
  /** Étoiles obtenues (0 = pas d'étoiles affichées). */
  stars: number;
  /** Ligne secondaire (points…). */
  detail: string;
  /** Texte d'accompagnement proposé aux applications qui l'acceptent. */
  message: string;
}

const SIZES: Record<ShareFormat, { w: number; h: number }> = {
  post: { w: 1080, h: 1080 },
  story: { w: 1080, h: 1920 },
};

const SCRIPT = '"Great Vibes", "Cormorant Garamond", cursive';
const FONT = '"Fredoka Variable", "Nunito Variable", system-ui, sans-serif';
const GOLD = '#ffd66b';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

async function fontsReady(): Promise<void> {
  if (!document.fonts) return;
  await Promise.all([
    document.fonts.load(`80px ${SCRIPT}`),
    document.fonts.load(`700 60px ${FONT}`),
    document.fonts.load(`600 40px ${FONT}`),
  ]).catch(() => undefined);
}

/** Recouvre tout le cadre avec l'image (recadrée au centre). */
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number): void {
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s;
  const dh = img.height * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/** Fond flou : la photo réduite puis agrandie (fonctionne sur tous les navigateurs). */
function blurredBackground(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number): void {
  const small = document.createElement('canvas');
  small.width = Math.round(w / 40);
  small.height = Math.round(h / 40);
  const sctx = small.getContext('2d')!;
  cover(sctx, img, small.width, small.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(20, 10, 50, 0.55)');
  g.addColorStop(0.5, 'rgba(28, 14, 70, 0.45)');
  g.addColorStop(1, 'rgba(12, 6, 36, 0.85)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Texte centré, réduit si besoin pour tenir dans la largeur donnée. */
function centered(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, font: string, maxW: number): void {
  let s = size;
  ctx.font = font.replace('{s}', String(s));
  while (ctx.measureText(text).width > maxW && s > 20) {
    s -= 2;
    ctx.font = font.replace('{s}', String(s));
  }
  ctx.fillText(text, x, y);
}

/** Dessine l'image de partage et la renvoie en JPEG. */
export async function renderShareImage(c: ShareContent, format: ShareFormat): Promise<Blob> {
  const { w, h } = SIZES[format];
  const [img] = await Promise.all([loadImage(c.photo), fontsReady()]);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  blurredBackground(ctx, img, w, h);

  const story = format === 'story';
  // Les stories gardent une marge en haut et en bas (barres de Facebook).
  const top = story ? 230 : 40;
  const photoSize = story ? 800 : 540;
  const cx = w / 2;
  const maxW = w - 140;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;

  // Nom de l'artiste et du jeu.
  ctx.fillStyle = GOLD;
  centered(ctx, 'Serge Belmont', cx, top + (story ? 110 : 90), story ? 104 : 86, `{s}px ${SCRIPT}`, maxW);
  ctx.fillStyle = '#ffffff';
  centered(ctx, 'Bubble Nostalgia', cx, top + (story ? 200 : 160), story ? 76 : 60, `700 {s}px ${FONT}`, maxW);

  // La photographie, cadrée et arrondie.
  const py = top + (story ? 250 : 190);
  const px = (w - photoSize) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, px - 8, py - 8, photoSize + 16, photoSize + 16, 36);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, px, py, photoSize, photoSize, 30);
  ctx.clip();
  // Partie carrée centrale de la photo (les photos des niveaux sont déjà carrées).
  const side = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, px, py, photoSize, photoSize);
  ctx.restore();

  // Résultat.
  let y = py + photoSize + (story ? 120 : 82);
  ctx.fillStyle = '#ffffff';
  centered(ctx, c.headline, cx, y, story ? 72 : 56, `700 {s}px ${FONT}`, maxW);
  y += story ? 92 : 66;
  ctx.fillStyle = GOLD;
  if (c.stars > 0) {
    // Étoiles en grand (pleines et vides), puis les points, sur une même ligne.
    const starFont = `${story ? 76 : 58}px ${FONT}`;
    const textFont = `600 ${story ? 54 : 42}px ${FONT}`;
    const starsText = '★'.repeat(c.stars);
    const emptyText = '★'.repeat(3 - c.stars);
    const gap = story ? 36 : 28;
    ctx.font = starFont;
    const ws = ctx.measureText(starsText).width;
    const we = ctx.measureText(emptyText).width;
    ctx.font = textFont;
    const wd = c.detail ? ctx.measureText(c.detail).width : 0;
    let x = cx - (ws + we + (c.detail ? gap + wd : 0)) / 2;
    ctx.textAlign = 'left';
    ctx.font = starFont;
    ctx.fillText(starsText, x, y + 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillText(emptyText, x + ws, y + 6);
    x += ws + we + gap;
    ctx.fillStyle = GOLD;
    ctx.font = textFont;
    if (c.detail) ctx.fillText(c.detail, x, y);
    ctx.textAlign = 'center';
  } else if (c.detail) {
    centered(ctx, c.detail, cx, y, story ? 54 : 42, `600 {s}px ${FONT}`, maxW);
  }

  // Invitation à jouer, avec l'adresse du jeu.
  y += story ? 90 : 46;
  const pillH = story ? 150 : 104;
  const pillW = Math.min(maxW, story ? 860 : 820);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  roundRect(ctx, cx - pillW / 2, y, pillW, pillH, pillH / 2);
  const g = ctx.createLinearGradient(0, y, 0, y + pillH);
  g.addColorStop(0, '#ffe28f');
  g.addColorStop(1, '#f0a530');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = '#3a1d00';
  centered(ctx, t('share.imgCta'), cx, y + pillH * (story ? 0.44 : 0.45), story ? 44 : 32, `700 {s}px ${FONT}`, pillW - 80);
  centered(ctx, URL_LABEL, cx, y + pillH * (story ? 0.8 : 0.82), story ? 42 : 32, `600 {s}px ${FONT}`, pillW - 80);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/jpeg', 0.9),
  );
}

/** Le téléphone sait-il partager une image vers une autre application ? */
function canShareFile(file: File): boolean {
  try {
    return typeof navigator.share === 'function' && Boolean(navigator.canShare?.({ files: [file] }));
  } catch {
    return false;
  }
}

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export type ShareOutcome = 'shared' | 'cancelled' | 'downloaded' | 'failed';

/**
 * Partage une image déjà prête. À appeler directement depuis le toucher du
 * joueur (les navigateurs refusent le partage sans geste récent).
 */
export async function shareImage(blob: Blob, format: ShareFormat, message: string): Promise<ShareOutcome> {
  const name = `bubble-nostalgia-${format}.jpg`;
  const file = new File([blob], name, { type: 'image/jpeg' });
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file], text: `${message} ${SHARE_URL}` });
      return 'shared';
    } catch (e) {
      return e instanceof DOMException && e.name === 'AbortError' ? 'cancelled' : 'failed';
    }
  }
  download(blob, name);
  if (format === 'post') {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}`, '_blank', 'noopener');
  }
  return 'downloaded';
}

// ───────────────────────────── Fenêtre « Partager » ─────────────────────────────

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

let current: { content: ShareContent; blobs: Partial<Record<ShareFormat, Blob>>; urls: string[]; id: number } | null = null;
let openId = 0;

function closeSheet(): void {
  current?.urls.forEach((u) => URL.revokeObjectURL(u));
  current = null;
  $('overlay-share').classList.add('hidden');
}

/** Ouvre la fenêtre de partage et prépare les deux images (publication et story). */
export function openShareSheet(content: ShareContent): void {
  closeSheet();
  const id = ++openId;
  current = { content, blobs: {}, urls: [], id };
  const msg = $('share-msg');
  msg.textContent = t('share.preparing');
  for (const format of ['post', 'story'] as ShareFormat[]) {
    const btn = $<HTMLButtonElement>(`btn-share-${format}`);
    const img = $<HTMLImageElement>(`share-img-${format}`);
    btn.disabled = true;
    img.removeAttribute('src');
    renderShareImage(content, format).then(
      (blob) => {
        if (current?.id !== id) return;
        current.blobs[format] = blob;
        const url = URL.createObjectURL(blob);
        current.urls.push(url);
        img.src = url;
        btn.disabled = false;
        if (current.blobs.post && current.blobs.story) msg.textContent = '';
      },
      () => {
        if (current?.id === id) msg.textContent = t('share.failed');
      },
    );
  }
  $('overlay-share').classList.remove('hidden');
}

/** Branche les boutons de la fenêtre de partage (une seule fois au démarrage). */
export function initShareSheet(onClick: () => void): void {
  $('btn-share-close').addEventListener('click', () => {
    onClick();
    closeSheet();
  });
  $('overlay-share').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeSheet();
  });
  for (const format of ['post', 'story'] as ShareFormat[]) {
    $(`btn-share-${format}`).addEventListener('click', () => {
      const blob = current?.blobs[format];
      if (!current || !blob) return;
      onClick();
      const msg = $('share-msg');
      msg.textContent = '';
      void shareImage(blob, format, current.content.message).then((outcome) => {
        if (outcome === 'downloaded') {
          msg.textContent = t(format === 'post' ? 'share.downloaded' : 'share.storyDesktop');
        }
        if (outcome === 'failed') msg.textContent = t('share.failed');
      });
    });
  }
}
