import React from "react";
import {
  Brain,
  FolderCheck,
  FolderOpen,
  Globe,
  HardDrive,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AppLanguage } from "@/types/schema";
import { LANGUAGE_OPTIONS, Translations } from "@/lib/i18n";
import { isTauriRuntime } from "@/services/vaultService";
import { cn } from "@/lib/utils";
import { Button, Card } from "@/components/ui/primitives";

interface VaultSetupScreenProps {
  onSelectVault: (seedStarter: boolean) => Promise<void>;
  loading: boolean;
  error: string | null;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  t: Translations;
}

export const VaultSetupScreen: React.FC<VaultSetupScreenProps> = ({
  onSelectVault,
  loading,
  error,
  language,
  onChangeLanguage,
  t,
}) => {
  const [seedStarter, setSeedStarter] = React.useState(true);
  const tauri = isTauriRuntime();

  return (
    <div className="min-h-screen w-full bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex justify-end">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-primary" />
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeLanguage(opt.code)}
                className={cn(
                  "rounded px-2 py-0.5 text-xs font-semibold transition-colors",
                  language === opt.code
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.short}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
            <Brain className="h-7 w-7" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{t.setupWelcome}</h1>
          <p className="mx-auto max-w-lg text-sm text-muted-foreground">
            {t.setupSubtitle}
          </p>
        </div>

        <Card className="p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <h2 className="text-base font-semibold">
              {t.setupSelectHeading} (<code className="text-primary">StudyVault_Root/</code>)
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t.setupSelectDesc}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-secondary/40 p-4 font-mono text-xs text-muted-foreground space-y-1">
            <div className="text-foreground font-semibold">StudyVault_Root/</div>
            <div className="pl-4">├── .system/</div>
            <div className="pl-4">├── CHN/ (notes · tests · decks · _assets)</div>
            <div className="pl-4">├── ENG/ ...</div>
            <div className="pl-4">└── DSR/ ...</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FeaturePill
              icon={<HardDrive className="h-4 w-4 text-primary" />}
              title={t.setupFeat1Title}
              desc={t.setupFeat1Desc}
            />
            <FeaturePill
              icon={<Sparkles className="h-4 w-4 text-primary" />}
              title={t.setupFeat2Title}
              desc={t.setupFeat2Desc}
            />
            <FeaturePill
              icon={<Layers className="h-4 w-4 text-primary" />}
              title={t.setupFeat3Title}
              desc={t.setupFeat3Desc}
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={seedStarter}
              onChange={(e) => setSeedStarter(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
            />
            <div>
              <span className="text-xs font-medium text-foreground">
                {t.setupSeedLabel}
              </span>
              <p className="text-[11px] text-muted-foreground">{t.setupSeedDesc}</p>
            </div>
          </label>

          {error && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              {tauri ? t.setupTauriReady : t.setupBrowserMode}
            </div>
            <Button
              size="lg"
              onClick={() => void onSelectVault(seedStarter)}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              {loading ? (
                t.setupOpening
              ) : (
                <>
                  {tauri ? (
                    <FolderOpen className="h-4 w-4" />
                  ) : (
                    <FolderCheck className="h-4 w-4" />
                  )}
                  {tauri ? t.setupSelectBtn : t.setupOpenPreviewBtn}
                </>
              )}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

const FeaturePill: React.FC<{
  icon: React.ReactNode;
  title: string;
  desc: string;
}> = ({ icon, title, desc }) => (
  <div className="rounded-lg border border-border bg-background/60 p-3">
    <div className="flex items-center gap-2 font-medium text-xs">
      {icon}
      <span>{title}</span>
    </div>
    <p className="mt-1 text-[11px] text-muted-foreground">{desc}</p>
  </div>
);
