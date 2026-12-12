import type { TranslationKey } from '../../i18n';

export type PracticeMode = 'learn' | 'practise' | 'independent';

export type PracticeOption = {
  value: string;
  labelKey: TranslationKey;
};

export type PracticeField =
  | {
      kind: 'text';
      name: string;
      labelKey: TranslationKey;
      placeholderKey?: TranslationKey;
      helpKey?: TranslationKey;
      inputType?: 'text' | 'email' | 'date' | 'number';
    }
  | {
      kind: 'textarea';
      name: string;
      labelKey: TranslationKey;
      placeholderKey?: TranslationKey;
      helpKey?: TranslationKey;
    }
  | {
      kind: 'select' | 'choice';
      name: string;
      labelKey: TranslationKey;
      options: readonly PracticeOption[];
    }
  | {
      kind: 'summary';
      name: string;
      labelKey: TranslationKey;
    };

export type PracticeStep = {
  titleKey: TranslationKey;
  textKey: TranslationKey;
  fields?: readonly PracticeField[];
};

export type PracticeTask = {
  id: string;
  icon: 'train' | 'upi' | 'document' | 'whatsapp' | 'email' | 'form';
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  completionKey: TranslationKey;
  steps: readonly PracticeStep[];
};

/** Human-readable status stored for each task. No entered data is stored. */
export type PracticeStatus = 'in-progress' | 'completed';

export type PracticeProgress = Record<
  string,
  { status: PracticeStatus; updatedAt: string }
>;
