interface ChromeTab {
  id?: number;
  url?: string;
  active?: boolean;
}

interface ChromeWindow {
  id?: number;
}

declare const chrome: {
  tabs: {
    query(queryInfo: Record<string, unknown>): Promise<ChromeTab[]>;
    sendMessage(tabId: number, message: unknown, ...rest: unknown[]): Promise<unknown>;
  };
  windows: {
    getAll(): Promise<ChromeWindow[]>;
  };
  action: {
    getBadgeText(details: { tabId?: number }): Promise<string>;
    setBadgeText(details: { text: string; tabId?: number }): Promise<void>;
  };
  runtime: {
    reload(): void;
    getManifest(): {
      commands?: Record<
        string,
        { suggested_key?: { default?: string }; description?: string }
      >;
    };
  };
};
