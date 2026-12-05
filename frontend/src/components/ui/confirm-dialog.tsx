import { useEffect, useId, useRef } from 'react';
import { Button } from './button';

interface Props {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: Props) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      const returnValue = dialog.returnValue;
      dialog.returnValue = '';
      if (returnValue === 'confirm') {
        onConfirm();
        return;
      }
    }
    onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="m-auto w-full max-w-md rounded-xl border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] p-6 text-[var(--tp-text)] shadow-2xl"
    >
      <h1 id={titleId} className="text-lg font-semibold text-[var(--tp-text)]">
        {title}
      </h1>
      <p className="mt-2 text-sm text-[var(--tp-subtext)]">{description}</p>
      <form method="dialog" className="mt-6 flex justify-end gap-3">
        <Button type="submit" value="cancel" variant="secondary" autoFocus>
          {cancelLabel}
        </Button>
        <Button type="submit" value="confirm" variant="destructive">
          {confirmLabel}
        </Button>
      </form>
    </dialog>
  );
};

export default ConfirmDialog;

