"use client";

import { I18nProvider } from "@/lib/i18n/provider";
import { AppStoreProvider, ToastProvider } from "@/lib/store";
import { Theme } from "frosted-ui";
import { ThemeProvider, useTheme } from "@/lib/theme";
import { ToastViewport } from "@/components/ui/toast";

function FrostedRoot({ children }: { children: React.ReactNode }) {
  const { resolved } = useTheme();
  return (
    <Theme appearance={resolved} accentColor="amber" grayColor="gray" hasBackground={false} className="contents">
      {children}
    </Theme>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <FrostedRoot>
        <I18nProvider>
          <ToastProvider>
            <AppStoreProvider>
              {children}
              <ToastViewport />
            </AppStoreProvider>
          </ToastProvider>
        </I18nProvider>
      </FrostedRoot>
    </ThemeProvider>
  );
}
