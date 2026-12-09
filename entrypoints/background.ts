interface OpenTabMessage {
  type: 'OPEN_TAB';
  url: string;
  active?: boolean;
}

function isOpenTabMessage(message: unknown): message is OpenTabMessage {
  return (
    typeof message === 'object' &&
    message !== null &&
    (message as OpenTabMessage).type === 'OPEN_TAB' &&
    typeof (message as OpenTabMessage).url === 'string'
  );
}

function isHttpOrHttps(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message, sender) => {
    if (!isOpenTabMessage(message) || !isHttpOrHttps(message.url)) {
      return;
    }

    const index = sender.tab?.index !== undefined ? sender.tab.index + 1 : undefined;
    return browser.tabs.create({
      url: message.url,
      active: Boolean(message.active),
      ...(index !== undefined ? { index } : {}),
    });
  });
});
