import { choiceClass } from "../utils/field-styles.js";
import { useT } from "../i18n/provider.js";
import { msg } from "../i18n/translate.js";

const OPTION_LABELS: Record<string, string> = {
  Allowed: msg("Allowed"),
  "Not Allowed": msg("Not Allowed"),
  "Share-Alike": msg("Share-Alike"),
  "Training Only": msg("Training Only"),
  Required: msg("Required"),
  "Not Required": msg("Not Required"),
  Yes: msg("Yes"),
  No: msg("No"),
  Free: msg("Free"),
  Paid: msg("Paid"),
  Everyone: msg("Everyone"),
  "Wallet list": msg("Wallet list"),
  "At launch": msg("At launch"),
  "Pick a date": msg("Pick a date"),
  "No end": msg("No end"),
  "No limit": msg("No limit"),
  "Set a limit": msg("Set a limit"),
  Edition: msg("Limited Edition NFT"),
  Collection: msg("Collection"),
};

export function ToggleGroup({
  value, options, onChange, disabled,
}: { value: string; options: readonly string[]; onChange: (v: string) => void; disabled?: boolean }) {
  const t = useT();
  return (
    <div className="flex w-full gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          disabled={disabled}
          aria-pressed={value === opt}
          onClick={() => onChange(opt)}
          className={choiceClass(value === opt, "flex-1")}
        >
          {t(OPTION_LABELS[opt] ?? opt)}
        </button>
      ))}
    </div>
  );
}

export function Section({ title, icon, action, children }: {
  title: string; icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-base font-semibold">
        {icon}
        {title}
        {action && <span className="ml-auto text-xs font-normal text-muted-foreground">{action}</span>}
      </div>
      {children}
    </div>
  );
}
