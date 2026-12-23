import { isBusyPhase, type TransactionPhase } from "./use-transaction.js";

export interface DialogCloseOptions {
  phase: TransactionPhase;
  /** Closes the dialog and clears its state. */
  onClose: () => void;
  /** Runs after closing a finished transaction, to refresh the page behind. */
  onSuccess?: () => void;
}

/**
 * How every transaction dialog closes. While the transaction runs (`busy`) it stays open and shows
 * no close button; otherwise its buttons, the close button, Escape and a click outside all do the
 * same thing.
 */
export function useDialogClose({ phase, onClose, onSuccess }: DialogCloseOptions) {
  const busy = isBusyPhase(phase);
  const close = () => {
    if (busy) return;
    onClose();
    if (phase === "success") onSuccess?.();
  };
  return {
    busy,
    close,
    onOpenChange: (open: boolean) => {
      if (!open) close();
    },
  };
}
