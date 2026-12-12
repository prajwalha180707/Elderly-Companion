export type PracticeOption = {
  value: string;
  labelKey: string;
};

export type PracticeField = {
  name: string;
  labelKey: string;
  placeholderKey?: string;
  options?: readonly PracticeOption[];
};

export type PracticeStep = {
  titleKey: string;
  textKey: string;
  fields: readonly PracticeField[];
};

export type PracticeTask = {
  id: string;
  icon: string;
  titleKey: string;
  descriptionKey: string;
  completionKey: string;
  steps: readonly PracticeStep[];
};

const CONFIRM_STEP: PracticeStep = {
  titleKey: 'practice.confirmStepTitle',
  textKey: 'practice.confirmStepText',
  fields: [
    {
      name: 'confirm',
      labelKey: 'practice.confirmLabel',
      options: [{ value: 'yes', labelKey: 'practice.confirmOption' }],
    },
  ],
};

const reviewStep: PracticeStep = {
  titleKey: 'practice.reviewStepTitle',
  textKey: 'practice.reviewStepText',
  fields: [],
};

function enterStep(fields: readonly PracticeField[]): PracticeStep {
  return {
    titleKey: 'practice.enterStepTitle',
    textKey: 'practice.enterStepText',
    fields,
  };
}

/**
 * Fictional practice tasks. No task connects to a bank, railway, government
 * portal or messaging service, and no typed value is ever stored.
 */
export const PRACTICE_TASKS: readonly PracticeTask[] = [
  {
    id: 'railway',
    icon: '🚆',
    titleKey: 'practice.railway.title',
    descriptionKey: 'practice.railway.description',
    completionKey: 'practice.railway.done',
    steps: [
      enterStep([
        {
          name: 'from',
          labelKey: 'practice.fields.from',
          placeholderKey: 'practice.fields.phFrom',
        },
        {
          name: 'to',
          labelKey: 'practice.fields.to',
          placeholderKey: 'practice.fields.phTo',
        },
      ]),
      reviewStep,
      CONFIRM_STEP,
    ],
  },
  {
    id: 'upi',
    icon: '💳',
    titleKey: 'practice.upi.title',
    descriptionKey: 'practice.upi.description',
    completionKey: 'practice.upi.done',
    steps: [
      enterStep([
        {
          name: 'contact',
          labelKey: 'practice.fields.contact',
          options: [
            { value: 'meera', labelKey: 'practice.options.meera' },
            { value: 'ravi', labelKey: 'practice.options.ravi' },
            { value: 'shop', labelKey: 'practice.options.shop' },
          ],
        },
        {
          name: 'amount',
          labelKey: 'practice.fields.amount',
          placeholderKey: 'practice.fields.phAmount',
        },
      ]),
      reviewStep,
      CONFIRM_STEP,
    ],
  },
  {
    id: 'document',
    icon: '📄',
    titleKey: 'practice.document.title',
    descriptionKey: 'practice.document.description',
    completionKey: 'practice.document.done',
    steps: [
      enterStep([
        {
          name: 'document',
          labelKey: 'practice.fields.document',
          options: [
            { value: 'id', labelKey: 'practice.options.idCard' },
            { value: 'marksheet', labelKey: 'practice.options.marksheet' },
            { value: 'bill', labelKey: 'practice.options.bill' },
          ],
        },
        {
          name: 'category',
          labelKey: 'practice.fields.category',
          options: [
            { value: 'identity', labelKey: 'practice.options.identity' },
            { value: 'education', labelKey: 'practice.options.education' },
            { value: 'address', labelKey: 'practice.options.address' },
          ],
        },
      ]),
      reviewStep,
      CONFIRM_STEP,
    ],
  },
  {
    id: 'whatsapp',
    icon: '💬',
    titleKey: 'practice.whatsapp.title',
    descriptionKey: 'practice.whatsapp.description',
    completionKey: 'practice.whatsapp.done',
    steps: [
      enterStep([
        {
          name: 'contact',
          labelKey: 'practice.fields.contact',
          options: [
            { value: 'meera', labelKey: 'practice.options.meera' },
            { value: 'ravi', labelKey: 'practice.options.ravi' },
            { value: 'lata', labelKey: 'practice.options.lata' },
          ],
        },
        {
          name: 'message',
          labelKey: 'practice.fields.message',
          placeholderKey: 'practice.fields.phMessage',
        },
      ]),
      reviewStep,
      CONFIRM_STEP,
    ],
  },
  {
    id: 'email',
    icon: '📧',
    titleKey: 'practice.email.title',
    descriptionKey: 'practice.email.description',
    completionKey: 'practice.email.done',
    steps: [
      enterStep([
        {
          name: 'recipient',
          labelKey: 'practice.fields.recipient',
          placeholderKey: 'practice.fields.phRecipient',
        },
        {
          name: 'subject',
          labelKey: 'practice.fields.subject',
          placeholderKey: 'practice.fields.phSubject',
        },
      ]),
      reviewStep,
      CONFIRM_STEP,
    ],
  },
  {
    id: 'government-form',
    icon: '📋',
    titleKey: 'practice.form.title',
    descriptionKey: 'practice.form.description',
    completionKey: 'practice.form.done',
    steps: [
      enterStep([
        {
          name: 'fullName',
          labelKey: 'practice.fields.name',
          placeholderKey: 'practice.fields.phName',
        },
        {
          name: 'category',
          labelKey: 'practice.fields.category',
          options: [
            { value: 'certificate', labelKey: 'practice.options.certificate' },
            { value: 'pension', labelKey: 'practice.options.pension' },
            { value: 'health', labelKey: 'practice.options.health' },
          ],
        },
      ]),
      reviewStep,
      CONFIRM_STEP,
    ],
  },
];

export function findPracticeTask(id: string): PracticeTask | undefined {
  return PRACTICE_TASKS.find((task) => task.id === id);
}
