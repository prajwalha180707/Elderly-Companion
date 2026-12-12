import type { PracticeTask } from './types';

/**
 * Fictional practice tasks. Every value, name and destination is a sample and
 * none of these tasks connects to a real service, bank, railway or government
 * system.
 */
export const PRACTICE_TASKS: readonly PracticeTask[] = [
  {
    id: 'railway',
    icon: 'train',
    titleKey: 'practice.railway.title',
    descriptionKey: 'practice.railway.description',
    completionKey: 'practice.railway.done',
    steps: [
      {
        titleKey: 'practice.railway.step1.title',
        textKey: 'practice.railway.step1.text',
        fields: [
          {
            kind: 'text',
            name: 'from',
            labelKey: 'practice.railway.from',
            placeholderKey: 'practice.railway.phFrom',
          },
          {
            kind: 'text',
            name: 'to',
            labelKey: 'practice.railway.to',
            placeholderKey: 'practice.railway.phTo',
          },
          { kind: 'text', name: 'date', labelKey: 'practice.fieldDate', inputType: 'date' },
        ],
      },
      {
        titleKey: 'practice.railway.step2.title',
        textKey: 'practice.railway.step2.text',
        fields: [
          {
            kind: 'choice',
            name: 'train',
            labelKey: 'practice.railway.trainLabel',
            options: [
              { value: 'mysuru', labelKey: 'practice.railway.train1' },
              { value: 'kaveri', labelKey: 'practice.railway.train2' },
              { value: 'shatabdi', labelKey: 'practice.railway.train3' },
            ],
          },
        ],
      },
      {
        titleKey: 'practice.railway.step3.title',
        textKey: 'practice.railway.step3.text',
        fields: [
          {
            kind: 'text',
            name: 'passenger',
            labelKey: 'practice.fieldName',
            placeholderKey: 'practice.phName',
          },
          {
            kind: 'text',
            name: 'age',
            labelKey: 'practice.fieldAge',
            placeholderKey: 'practice.phAge',
            inputType: 'number',
          },
        ],
      },
      {
        titleKey: 'practice.railway.step4.title',
        textKey: 'practice.railway.step4.text',
        fields: [
          {
            kind: 'summary',
            name: 'review',
            labelKey: 'practice.reviewLabel',
          },
          {
            kind: 'choice',
            name: 'confirm',
            labelKey: 'practice.confirmLabel',
            options: [{ value: 'yes', labelKey: 'practice.confirm' }],
          },
        ],
      },
    ],
  },
  {
    id: 'upi',
    icon: 'upi',
    titleKey: 'practice.upi.title',
    descriptionKey: 'practice.upi.description',
    completionKey: 'practice.upi.done',
    steps: [
      {
        titleKey: 'practice.upi.step1.title',
        textKey: 'practice.upi.step1.text',
        fields: [
          {
            kind: 'choice',
            name: 'contact',
            labelKey: 'practice.upi.contactLabel',
            options: [
              { value: 'meera', labelKey: 'practice.upi.contact1' },
              { value: 'ravi', labelKey: 'practice.upi.contact2' },
              { value: 'shop', labelKey: 'practice.upi.contact3' },
            ],
          },
        ],
      },
      {
        titleKey: 'practice.upi.step2.title',
        textKey: 'practice.upi.step2.text',
        fields: [
          {
            kind: 'text',
            name: 'amount',
            labelKey: 'practice.fieldAmount',
            placeholderKey: 'practice.phAmount',
            inputType: 'number',
            helpKey: 'practice.upi.amountHelp',
          },
        ],
      },
      {
        titleKey: 'practice.upi.step3.title',
        textKey: 'practice.upi.step3.text',
        fields: [
          { kind: 'summary', name: 'review', labelKey: 'practice.reviewLabel' },
          {
            kind: 'choice',
            name: 'confirm',
            labelKey: 'practice.confirmLabel',
            options: [{ value: 'yes', labelKey: 'practice.confirm' }],
          },
        ],
      },
    ],
  },
  {
    id: 'document',
    icon: 'document',
    titleKey: 'practice.document.title',
    descriptionKey: 'practice.document.description',
    completionKey: 'practice.document.done',
    steps: [
      {
        titleKey: 'practice.document.step1.title',
        textKey: 'practice.document.step1.text',
        fields: [
          {
            kind: 'choice',
            name: 'document',
            labelKey: 'practice.document.docLabel',
            options: [
              { value: 'identity', labelKey: 'practice.document.doc1' },
              { value: 'marksheet', labelKey: 'practice.document.doc2' },
              { value: 'bill', labelKey: 'practice.document.doc3' },
            ],
          },
        ],
      },
      {
        titleKey: 'practice.document.step2.title',
        textKey: 'practice.document.step2.text',
        fields: [
          {
            kind: 'select',
            name: 'category',
            labelKey: 'practice.fieldCategory',
            options: [
              { value: 'identity', labelKey: 'practice.document.category1' },
              { value: 'education', labelKey: 'practice.document.category2' },
              { value: 'address', labelKey: 'practice.document.category3' },
            ],
          },
        ],
      },
      {
        titleKey: 'practice.document.step3.title',
        textKey: 'practice.document.step3.text',
        fields: [
          {
            kind: 'choice',
            name: 'fileCheck',
            labelKey: 'practice.document.fileLabel',
            options: [{ value: 'ok', labelKey: 'practice.document.fileCheck' }],
          },
        ],
      },
      {
        titleKey: 'practice.document.step4.title',
        textKey: 'practice.document.step4.text',
        fields: [
          { kind: 'summary', name: 'review', labelKey: 'practice.reviewLabel' },
          {
            kind: 'choice',
            name: 'confirm',
            labelKey: 'practice.confirmLabel',
            options: [{ value: 'yes', labelKey: 'practice.confirm' }],
          },
        ],
      },
    ],
  },
  {
    id: 'whatsapp',
    icon: 'whatsapp',
    titleKey: 'practice.whatsapp.title',
    descriptionKey: 'practice.whatsapp.description',
    completionKey: 'practice.whatsapp.done',
    steps: [
      {
        titleKey: 'practice.whatsapp.step1.title',
        textKey: 'practice.whatsapp.step1.text',
        fields: [
          {
            kind: 'choice',
            name: 'contact',
            labelKey: 'practice.whatsapp.contactLabel',
            options: [
              { value: 'meera', labelKey: 'practice.whatsapp.contact1' },
              { value: 'ravi', labelKey: 'practice.whatsapp.contact2' },
              { value: 'lata', labelKey: 'practice.whatsapp.contact3' },
            ],
          },
        ],
      },
      {
        titleKey: 'practice.whatsapp.step2.title',
        textKey: 'practice.whatsapp.step2.text',
        fields: [
          {
            kind: 'textarea',
            name: 'message',
            labelKey: 'practice.fieldMessage',
            placeholderKey: 'practice.phMessage',
          },
        ],
      },
      {
        titleKey: 'practice.whatsapp.step3.title',
        textKey: 'practice.whatsapp.step3.text',
        fields: [
          { kind: 'summary', name: 'review', labelKey: 'practice.reviewLabel' },
          {
            kind: 'choice',
            name: 'confirm',
            labelKey: 'practice.confirmLabel',
            options: [{ value: 'yes', labelKey: 'practice.confirm' }],
          },
        ],
      },
      {
        titleKey: 'practice.whatsapp.step4.title',
        textKey: 'practice.whatsapp.step4.text',
        fields: [
          {
            kind: 'choice',
            name: 'picture',
            labelKey: 'practice.whatsapp.pictureLabel',
            options: [{ value: 'family', labelKey: 'practice.whatsapp.picture' }],
          },
        ],
      },
    ],
  },
  {
    id: 'email',
    icon: 'email',
    titleKey: 'practice.email.title',
    descriptionKey: 'practice.email.description',
    completionKey: 'practice.email.done',
    steps: [
      {
        titleKey: 'practice.email.step1.title',
        textKey: 'practice.email.step1.text',
        fields: [
          {
            kind: 'text',
            name: 'recipient',
            labelKey: 'practice.fieldRecipient',
            placeholderKey: 'practice.phRecipient',
            inputType: 'email',
          },
          {
            kind: 'text',
            name: 'subject',
            labelKey: 'practice.fieldSubject',
            placeholderKey: 'practice.phSubject',
          },
        ],
      },
      {
        titleKey: 'practice.email.step2.title',
        textKey: 'practice.email.step2.text',
        fields: [
          {
            kind: 'textarea',
            name: 'message',
            labelKey: 'practice.fieldMessage',
            placeholderKey: 'practice.phMessage',
          },
        ],
      },
      {
        titleKey: 'practice.email.step3.title',
        textKey: 'practice.email.step3.text',
        fields: [
          {
            kind: 'choice',
            name: 'attachment',
            labelKey: 'practice.email.fileLabel',
            options: [{ value: 'letter', labelKey: 'practice.email.file' }],
          },
        ],
      },
      {
        titleKey: 'practice.email.step4.title',
        textKey: 'practice.email.step4.text',
        fields: [
          { kind: 'summary', name: 'review', labelKey: 'practice.reviewLabel' },
          {
            kind: 'choice',
            name: 'confirm',
            labelKey: 'practice.confirmLabel',
            options: [{ value: 'yes', labelKey: 'practice.confirm' }],
          },
        ],
      },
    ],
  },
  {
    id: 'government-form',
    icon: 'form',
    titleKey: 'practice.form.title',
    descriptionKey: 'practice.form.description',
    completionKey: 'practice.form.done',
    steps: [
      {
        titleKey: 'practice.form.step1.title',
        textKey: 'practice.form.step1.text',
        fields: [
          {
            kind: 'text',
            name: 'fullName',
            labelKey: 'practice.fieldName',
            placeholderKey: 'practice.phName',
          },
          { kind: 'text', name: 'dateOfBirth', labelKey: 'practice.fieldDate', inputType: 'date' },
        ],
      },
      {
        titleKey: 'practice.form.step2.title',
        textKey: 'practice.form.step2.text',
        fields: [
          {
            kind: 'select',
            name: 'category',
            labelKey: 'practice.fieldCategory',
            options: [
              { value: 'certificate', labelKey: 'practice.form.category1' },
              { value: 'pension', labelKey: 'practice.form.category2' },
              { value: 'health', labelKey: 'practice.form.category3' },
            ],
          },
        ],
      },
      {
        titleKey: 'practice.form.step3.title',
        textKey: 'practice.form.step3.text',
        fields: [
          {
            kind: 'textarea',
            name: 'address',
            labelKey: 'practice.fieldAddress',
            placeholderKey: 'practice.phAddress',
          },
        ],
      },
      {
        titleKey: 'practice.form.step4.title',
        textKey: 'practice.form.step4.text',
        fields: [
          { kind: 'summary', name: 'review', labelKey: 'practice.reviewLabel' },
          {
            kind: 'choice',
            name: 'confirm',
            labelKey: 'practice.confirmLabel',
            options: [{ value: 'yes', labelKey: 'practice.confirm' }],
          },
        ],
      },
    ],
  },
];

export function findPracticeTask(id: string): PracticeTask | undefined {
  return PRACTICE_TASKS.find((task) => task.id === id);
}
