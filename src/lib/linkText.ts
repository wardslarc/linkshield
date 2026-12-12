const MAX_LINK_TEXT_LENGTH = 120;
const FALLBACK_IMAGE_LABEL = 'Image or button';

function truncate(text: string, maxLength = MAX_LINK_TEXT_LENGTH): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength - 1)}…`;
}

/**
 * Formats a link's visible label for display in the warning dialog.
 * Trims and collapses whitespace, caps at 120 characters with an ellipsis,
 * and falls back to image alt text or "Image or button" for image-only links.
 */
export function formatLinkLabel(
  rawText: string | null | undefined,
  imageAlt?: string | null,
): string {
  const normalizedText = (rawText ?? '').replace(/\s+/g, ' ').trim();
  if (normalizedText) {
    return truncate(normalizedText);
  }

  const normalizedAlt = (imageAlt ?? '').replace(/\s+/g, ' ').trim();
  if (normalizedAlt) {
    return truncate(normalizedAlt);
  }

  return FALLBACK_IMAGE_LABEL;
}

export function getLinkDisplayText(anchor: HTMLAnchorElement): string {
  const imgWithAlt = anchor.querySelector('img[alt]');
  const alt = imgWithAlt?.getAttribute('alt') ?? null;
  return formatLinkLabel(anchor.textContent, alt);
}

export function getLinkFullText(anchor: HTMLAnchorElement): string {
  const normalizedText = (anchor.textContent ?? '').replace(/\s+/g, ' ').trim();
  if (normalizedText) {
    return normalizedText;
  }
  const imgWithAlt = anchor.querySelector('img[alt]');
  return (imgWithAlt?.getAttribute('alt') ?? '').replace(/\s+/g, ' ').trim();
}
