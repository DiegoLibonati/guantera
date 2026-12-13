import type { LucideIcon } from "lucide-react";
import type { CurrentMileage, IconSize, ServiceRecord, VehicleSummary } from "@/types/app";

interface DefaultProps {
  className?: string;
  children?: React.ReactNode;
}

export interface IconProps {
  icon: LucideIcon;
  size: IconSize;
  className?: string | undefined;
}

export interface AlertMessageProps {
  text: string;
  role?: "alert" | undefined;
  className?: string | undefined;
}

export interface FieldHintProps {
  id: string;
  text: string | undefined;
  error: boolean;
  live?: boolean | undefined;
}

export interface IconButtonProps {
  id: string;
  icon: LucideIcon;
  label: string;
  variant: "text" | "dangerText" | "secondary";
  ariaDisabled?: boolean | undefined;
  ariaControls?: string | undefined;
  className?: string | undefined;
  onClick?: ((event: React.MouseEvent<HTMLButtonElement>) => void) | undefined;
}

export interface TooltipProps {
  anchorRef: React.RefObject<HTMLElement | null>;
  label: string;
  disabled?: boolean | undefined;
}

export type ActionVariant = "primary" | "secondary" | "text" | "dangerText" | "danger";

export interface ActionProps extends DefaultProps {
  id: string;
  variant: ActionVariant;
  icon?: LucideIcon | undefined;
  iconPosition?: "start" | "end" | undefined;
  type?: "button" | "submit" | undefined;
  ariaLabel?: string | undefined;
  ariaDisabled?: boolean | undefined;
  ariaDescribedBy?: string | undefined;
  ariaControls?: string | undefined;
  pending?: boolean | undefined;
  pendingLabel?: React.ReactNode;
  buttonRef?: React.Ref<HTMLButtonElement> | undefined;
  onClick?: React.MouseEventHandler<HTMLButtonElement> | undefined;
}

export interface GuanteraProviderProps {
  children: React.ReactNode;
}

export interface NoticeProviderProps {
  children: React.ReactNode;
}

export interface AuthCardProps {
  title?: string | undefined;
  icon?: LucideIcon | undefined;
  text?: string | undefined;
  loading?: boolean | undefined;
  headingRef?: React.Ref<HTMLHeadingElement> | undefined;
  children?: React.ReactNode;
}

export interface WindowProps {
  title: string;
  initialFocusRef: React.RefObject<HTMLElement | null>;
  returnFocusIds: readonly string[];
  onClose: () => void;
  pending?: boolean | undefined;
  children: React.ReactNode;
}

export interface ConfirmDialogProps {
  id: string;
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: (release: () => Promise<void>) => void;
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
  prefix?: string | undefined;
  suffix?: string | undefined;
  icon?: LucideIcon | undefined;
  type?: "text" | undefined;
  inputMode?: "numeric" | "decimal" | "email" | undefined;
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

export interface DateFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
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

export interface AccountMenuProps {
  email: string;
  onLogout: () => void;
}

export interface MenuProps {
  listId: string;
  labelledBy: string;
  open: boolean;
  panelRef: React.RefObject<HTMLDivElement | null>;
  className?: string | undefined;
  side?: "below" | "above" | undefined;
  shift?: number | undefined;
  header?: React.ReactNode;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void;
  children: React.ReactNode;
}

export interface AvatarProps {
  size: "header" | "profile";
}

export interface PlateProps {
  plate: string;
  size: "md" | "lg";
}

export interface StateCardProps {
  icon: LucideIcon;
  title: string;
  text: string;
  action?: React.ReactNode;
  headingLevel?: 1 | 2 | undefined;
  headingRef?: React.Ref<HTMLHeadingElement> | undefined;
}

export interface VehicleScreenSkeletonProps {
  plate: string | null;
}

export interface SkeletonListProps {
  variant: "vehicle" | "service";
}

export interface VehicleCardProps {
  vehicle: VehicleSummary;
}

export interface MileageCardProps {
  mileage: CurrentMileage | null;
}

export interface VehicleMenuProps {
  plate: string;
  onEditPlate: () => void;
  onDeleteVehicle: (opener: HTMLButtonElement) => void;
}

export interface VehicleActionsProps {
  plate: string;
  hasRecords: boolean;
  downloading: boolean;
  onAddRecord: () => void;
  onUpdateMileage: () => void;
  onDownload: () => void;
  onEditPlate: () => void;
  onDeleteVehicle: (opener: HTMLButtonElement) => void;
}

export interface ServiceRecordFiltersProps {
  query: string;
  onQueryChange: (query: string) => void;
  year: string;
  years: readonly number[];
  onYearChange: (year: string) => void;
  filtering: boolean;
  shown: number;
  total: number;
  onClear: () => void;
  searchRef?: React.Ref<HTMLInputElement> | undefined;
}

export interface ServiceRecordItemProps {
  record: ServiceRecord;
  onEdit: () => void;
  onDelete: (opener: HTMLButtonElement) => void;
}

export interface ServiceRecordFormPageProps {
  mode: "new" | "edit";
}

export interface PaginatorProps {
  page: number;
  pageCount: number;
  busy: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export interface PagedListProps {
  page: number;
  pageCount: number;
  busy: boolean;
  onPageChange: (page: number) => void;
  contentRef?: React.RefObject<HTMLDivElement | null> | undefined;
  children: React.ReactNode;
}
