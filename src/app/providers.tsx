"use client";

import { I18nProvider } from "@/lib/i18n/provider";
import { AppStoreProvider, ToastProvider } from "@/lib/store";
import { ThemeProvider } from "@/lib/theme";
import { ToastViewport } from "@/components/ui/toast";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <ToastProvider>
          <AppStoreProvider>
            {children}
            <ToastViewport />
          </AppStoreProvider>
        </ToastProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
