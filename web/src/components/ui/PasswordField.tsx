import { useState } from 'react';
import { useTranslation } from '../../hooks/useTranslation';
import { TextField, type TextFieldProps } from './TextField';

export type PasswordFieldProps = Omit<TextFieldProps, 'type'>;

/**
 * Password input with an explicit show/hide button. The button keeps a visible
 * text label and `aria-pressed` so its state is clear to everyone.
 */
export function PasswordField(props: PasswordFieldProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <TextField {...props} type={visible ? 'text' : 'password'} />
      <div>
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          className="min-h-12 rounded-lg border-2 border-line bg-surface px-4 text-base font-semibold text-ink hover:bg-canvas"
        >
          {visible ? t('auth.hidePassword') : t('auth.showPassword')}
        </button>
      </div>
    </div>
  );
}
