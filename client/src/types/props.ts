import type { ServiceRecord } from "@/types/app";

interface DefaultProps {
  className?: string;
  children?: React.ReactNode;
}

export interface ActionProps extends DefaultProps {
  id: string;
  type?: "button" | "submit" | undefined;
  ariaLabel?: string | undefined;
  ariaDisabled?: boolean | undefined;
  ariaDescribedBy?: string | undefined;
  pending?: boolean | undefined;
  pendingLabel?: string | undefined;
  onClick?: React.MouseEventHandler<HTMLButtonElement> | undefined;
}

export interface GuanteraProviderProps {
  children: React.ReactNode;
}

export interface ConfirmDialogProps {
  id: string;
  open: boolean;
  question: string;
  onConfirm: () => void;
  onCancel: () => void;
  pending?: boolean | undefined;
}

export interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string | undefined;
  error?: string | undefined;
  type?: "text" | "email" | undefined;
  inputMode?: "numeric" | "decimal" | undefined;
  autoCapitalize?: string | undefined;
  autoCorrect?: string | undefined;
  spellCheck?: boolean | undefined;
  autoComplete?: string | undefined;
  inputRef?: React.Ref<HTMLInputElement> | undefined;
}

export interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  hint?: string | undefined;
  error?: string | undefined;
  inputRef?: React.Ref<HTMLInputElement> | undefined;
}

export interface WorkDoneFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  textareaRef?: React.Ref<HTMLTextAreaElement> | undefined;
}

export interface ServiceRecordItemProps {
  record: ServiceRecord;
  onEdit: () => void;
  onDelete: (opener: HTMLButtonElement) => void;
}

export interface ServiceRecordFormPageProps {
  mode: "new" | "edit";
}
