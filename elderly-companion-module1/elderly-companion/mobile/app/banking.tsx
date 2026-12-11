import React, { useState } from 'react';
import { Alert, Linking, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { Screen } from '../src/components/Screen';
import { useTheme } from '../src/theme/useTheme';

const BANKS = [
  { id: 'sbi', url: 'https://sbi.bank.in/' },
  { id: 'hdfc', url: 'https://www.hdfc.bank.in/' },
  { id: 'icici', url: 'https://www.icici.bank.in/' },
  { id: 'axis', url: 'https://www.axis.bank.in/' },
  { id: 'pnb', url: 'https://pnb.bank.in/' },
  { id: 'bob', url: 'https://bankofbaroda.bank.in/' },
  { id: 'canara', url: 'https://www.canarabank.bank.in/' },
  { id: 'union', url: 'https://www.unionbankofindia.bank.in/en/home' },
] as const;

type BankId = (typeof BANKS)[number]['id'];
type UpiPractice = {
  step: number;
  app: number | null;
  method: 'qr' | 'number' | null;
  payee: number | null;
  amount: number | null;
  safetyAnswer: number | null;
};

const EMPTY_UPI_PRACTICE: UpiPractice = {
  step: 0,
  app: null,
  method: null,
  payee: null,
  amount: null,
  safetyAnswer: null,
};

const DEMO_BALANCE = 10000;
const DEMO_AMOUNTS = [250, 500, 1000] as const;

export default function Banking() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [selectedBank, setSelectedBank] = useState<BankId | null>(null);
  const [showUpiPractice, setShowUpiPractice] = useState(false);
  const [upiPractice, setUpiPractice] = useState<UpiPractice>(EMPTY_UPI_PRACTICE);
  const bank = BANKS.find((item) => item.id === selectedBank);
  const canContinue = [
    upiPractice.app !== null,
    upiPractice.method !== null,
    upiPractice.amount !== null && upiPractice.safetyAnswer === 1,
  ][upiPractice.step];

  const openOfficialBankSite = (url: string, bankName: string) => {
    Alert.alert(
      t('banking.externalTitle'),
      t('banking.externalBody', { bank: bankName }),
      [
        { text: t('banking.cancel'), style: 'cancel' },
        {
          text: t('banking.openOfficial'),
          onPress: () => {
            Linking.openURL(url).catch((error: unknown) => {
              console.warn(`Could not open the official ${bankName} website`, error);
              Alert.alert(t('banking.unavailableTitle'), t('banking.unavailableBody'));
            });
          },
        },
      ],
    );
  };

  const startUpiPractice = () => {
    setUpiPractice({ ...EMPTY_UPI_PRACTICE });
    setShowUpiPractice(true);
  };

  const renderChoice = (
    group: 'app' | 'method' | 'amount' | 'safetyAnswer',
    index: number,
    label: string,
    selected: boolean,
  ) => (
    <BigButton
      key={`${group}-${index}`}
      label={label}
      variant="secondary"
      selected={selected}
      onPress={() => {
        if (group === 'method') {
          setUpiPractice((current) => ({
            ...current,
            method: index === 0 ? 'qr' : 'number',
            payee: null,
          }));
        } else {
          setUpiPractice((current) => ({ ...current, [group]: index }));
        }
      }}
    />
  );

  return (
    <Screen>
      {selectedBank === null ? (
        <>
          <AppText variant="title">{t('banking.title')}</AppText>
          <AppText style={{ marginTop: 8, marginBottom: 16 }}>{t('banking.intro')}</AppText>
          <View
            style={{
              padding: 14,
              marginBottom: 12,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 12,
              backgroundColor: colors.surface,
            }}
          >
            <AppText variant="label">{t('banking.chooseBank')}</AppText>
            <AppText style={{ marginTop: 6 }}>{t('banking.chooseBankHint')}</AppText>
          </View>
          {BANKS.map((item) => (
            <BigButton
              key={item.id}
              label={t(`banking.banks.${item.id}`)}
              icon="🏦"
              variant="secondary"
              onPress={() => setSelectedBank(item.id)}
            />
          ))}
          <AppText style={{ marginTop: 12 }}>{t('banking.bankListNote')}</AppText>
        </>
      ) : bank && !showUpiPractice ? (
        <>
          <BigButton
            label={t('banking.changeBank')}
            icon="←"
            variant="secondary"
            onPress={() => {
              setShowUpiPractice(false);
              setSelectedBank(null);
            }}
          />
          <AppText variant="title" style={{ marginTop: 12 }}>
            🏦 {t(`banking.banks.${bank.id}`)}
          </AppText>
          <AppText style={{ marginTop: 8 }}>
            {t('banking.bankInfo', { bank: t(`banking.banks.${bank.id}`) })}
          </AppText>
          <AppText variant="label" style={{ marginTop: 16 }}>{t('banking.onlineServicesTitle')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('banking.onlineServicesBody')}</AppText>
          <View
            style={{
              padding: 14,
              marginTop: 16,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 12,
              backgroundColor: colors.surface,
            }}
          >
            <AppText variant="label">{t('banking.safeAccessTitle')}</AppText>
            <AppText style={{ marginTop: 6 }}>{t('banking.safeAccessBody')}</AppText>
          </View>
          <BigButton
            label={t('banking.openBankSite')}
            icon="↗"
            variant="secondary"
            onPress={() => openOfficialBankSite(bank.url, t(`banking.banks.${bank.id}`))}
          />
          <BigButton
            label={t('banking.startUpi')}
            icon="▶"
            onPress={startUpiPractice}
          />
          <AppText style={{ marginTop: 8 }}>{t('banking.independentNotice')}</AppText>
        </>
      ) : bank ? (
        <>
          <BigButton
            label={t('banking.backToBank')}
            icon="←"
            variant="secondary"
            onPress={() => {
              setUpiPractice({ ...EMPTY_UPI_PRACTICE });
              setShowUpiPractice(false);
            }}
          />
          <AppText variant="title" style={{ marginTop: 12 }}>{t('banking.upiTitle')}</AppText>
          <AppText style={{ marginTop: 8 }}>{t('banking.upiIntro')}</AppText>
          <View
            style={{
              padding: 14,
              marginTop: 12,
              borderRadius: 14,
              backgroundColor: colors.primary,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <AppText variant="label" style={{ color: colors.primaryText }}>
                {upiPractice.app === null
                  ? t('banking.simulator.mockAppTitle')
                  : t(`banking.simulator.apps.${upiPractice.app}`)}
              </AppText>
              <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.surface }}>
                <AppText variant="label" style={{ color: colors.text }}>{t('banking.simulator.demoBadge')}</AppText>
              </View>
            </View>
            <AppText style={{ marginTop: 8, color: colors.primaryText }}>
              {t('banking.simulator.demoAccount', {
                bank: t(`banking.banks.${bank.id}`),
              })}
            </AppText>
            <AppText variant="label" style={{ marginTop: 4, color: colors.primaryText }}>
              {t('banking.simulator.demoBalance', {
                balance: DEMO_BALANCE.toLocaleString('en-IN'),
              })}
            </AppText>
          </View>
          <View
            accessibilityLabel={t('banking.practiceProgress', {
              current: Math.min(upiPractice.step + 1, 4),
              total: 4,
            })}
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14, marginBottom: 8 }}
          >
            {Array.from({ length: 4 }, (_, index) => {
              const isCurrent = index === upiPractice.step;
              const isComplete = index < upiPractice.step;
              return (
                <View
                  key={index}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isCurrent ? colors.primary : colors.surface,
                    borderColor: isCurrent || isComplete ? colors.primary : colors.border,
                    borderWidth: 2,
                  }}
                >
                  <AppText variant="label" style={{ color: isCurrent ? colors.primaryText : colors.text }}>
                    {isComplete ? '✓' : index + 1}
                  </AppText>
                </View>
              );
            })}
          </View>
          <View
            accessibilityRole="summary"
            style={{
              padding: 16,
              marginTop: 8,
              marginBottom: 8,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 14,
              backgroundColor: colors.surface,
            }}
          >
            {upiPractice.step < 3 ? (
              <>
                <AppText variant="label">{t(`banking.simulator.steps.${upiPractice.step}.title`)}</AppText>
                <AppText style={{ marginTop: 6 }}>{t(`banking.simulator.steps.${upiPractice.step}.body`)}</AppText>
                {upiPractice.step === 0 ? (
                  [0, 1, 2, 3].map((index) =>
                    renderChoice(
                      'app',
                      index,
                      t(`banking.simulator.apps.${index}`),
                      upiPractice.app === index,
                    )
                  )
                ) : null}
                {upiPractice.step === 1 && upiPractice.method === null ? (
                  <>
                    {renderChoice('method', 0, t('banking.simulator.scanQr'), false)}
                    {renderChoice('method', 1, t('banking.simulator.usePhoneNumber'), false)}
                  </>
                ) : null}
                {upiPractice.step === 1 && upiPractice.method === 'qr' ? (
                  <>
                    <View
                      accessibilityLabel={t('banking.simulator.fakeQrDescription')}
                      style={{
                        alignSelf: 'center',
                        width: 220,
                        height: 190,
                        marginTop: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 3,
                        borderColor: colors.primary,
                        borderRadius: 16,
                        backgroundColor: colors.bg,
                      }}
                    >
                      <View style={{ width: 120, height: 120, flexDirection: 'row', flexWrap: 'wrap' }}>
                        {Array.from({ length: 64 }, (_, index) => {
                          const row = Math.floor(index / 8);
                          const column = index % 8;
                          const dark = (row * 3 + column * 5 + row * column) % 4 !== 0;
                          return (
                            <View
                              key={index}
                              style={{
                                width: 15,
                                height: 15,
                                margin: 0.5,
                                backgroundColor: dark ? colors.text : colors.bg,
                              }}
                            />
                          );
                        })}
                      </View>
                      <View style={{ position: 'absolute', paddingHorizontal: 8, backgroundColor: colors.surface }}>
                        <AppText variant="label">{t('banking.simulator.demoBadge')}</AppText>
                      </View>
                    </View>
                    <AppText style={{ marginTop: 8 }}>{t('banking.simulator.fakeQrNote')}</AppText>
                  </>
                ) : null}
                {upiPractice.step === 1 && upiPractice.method === 'number' ? (
                  <>
                    <AppText style={{ marginTop: 10 }}>{t('banking.simulator.demoNumberLabel')}</AppText>
                    <TextInput
                      accessibilityLabel={t('banking.simulator.demoNumberLabel')}
                      editable={false}
                      keyboardType="phone-pad"
                      value="00000 00000"
                      style={{
                        minHeight: 56,
                        marginTop: 8,
                        paddingHorizontal: 14,
                        borderWidth: 2,
                        borderColor: colors.border,
                        borderRadius: 12,
                        color: colors.text,
                        backgroundColor: colors.bg,
                        fontSize: 24,
                      }}
                    />
                    <AppText style={{ marginTop: 6 }}>{t('banking.simulator.demoNumberNote')}</AppText>
                  </>
                ) : null}
                {upiPractice.step === 2 ? (
                  <>
                    <AppText style={{ marginTop: 8 }}>
                      {t('banking.simulator.transactionPreview', {
                        payee: t(`banking.simulator.payeeNames.${upiPractice.payee ?? 0}`),
                        amount: t(`banking.simulator.amountOptions.${upiPractice.amount ?? 0}`),
                      })}
                    </AppText>
                    <AppText variant="label" style={{ marginTop: 12 }}>
                      {t('banking.simulator.amountTitle')}
                    </AppText>
                    {[0, 1, 2].map((index) =>
                      renderChoice(
                        'amount',
                        index,
                        t(`banking.simulator.amountOptions.${index}`),
                        upiPractice.amount === index,
                      )
                    )}
                    <AppText variant="label" style={{ marginTop: 12 }}>
                      {t('banking.simulator.safetyQuestion')}
                    </AppText>
                    {renderChoice(
                      'safetyAnswer',
                      0,
                      t('banking.simulator.safetyAnswers.0'),
                      upiPractice.safetyAnswer === 0,
                    )}
                    {renderChoice(
                      'safetyAnswer',
                      1,
                      t('banking.simulator.safetyAnswers.1'),
                      upiPractice.safetyAnswer === 1,
                    )}
                    {upiPractice.safetyAnswer === 0 ? (
                      <AppText style={{ marginTop: 6 }}>{t('banking.simulator.tryAgain')}</AppText>
                    ) : null}
                    {upiPractice.safetyAnswer === 1 ? (
                      <AppText style={{ marginTop: 6 }}>{t('banking.simulator.correctAnswer')}</AppText>
                    ) : null}
                  </>
                ) : null}
              </>
            ) : (
              <>
                <AppText variant="label">{t('banking.simulator.completeTitle')}</AppText>
                <AppText style={{ marginTop: 8 }}>
                  {t('banking.simulator.completeBody', {
                    app: t(`banking.simulator.apps.${upiPractice.app ?? 0}`),
                    payee: t(`banking.simulator.payeeNames.${upiPractice.payee ?? 0}`),
                    amount: t(`banking.simulator.amountOptions.${upiPractice.amount ?? 0}`),
                    balance: (DEMO_BALANCE - DEMO_AMOUNTS[upiPractice.amount ?? 0]).toLocaleString('en-IN'),
                  })}
                </AppText>
                <AppText style={{ marginTop: 8 }}>{t('banking.simulator.safetyReminder')}</AppText>
              </>
            )}
          </View>
          {upiPractice.step > 0 && upiPractice.step < 3 ? (
            <BigButton
              label={t('banking.previous')}
              icon="←"
              variant="secondary"
              onPress={() => setUpiPractice((current) => ({ ...current, step: current.step - 1 }))}
            />
          ) : null}
          {upiPractice.step < 2 ? (
            <BigButton
              label={
                upiPractice.step === 1 && upiPractice.method === 'qr'
                  ? t('banking.simulator.simulateScan')
                  : upiPractice.step === 1 && upiPractice.method === 'number'
                    ? t('banking.simulator.findDemoContact')
                    : t('banking.next')
              }
              icon="→"
              disabled={!canContinue}
              onPress={() => setUpiPractice((current) => ({
                ...current,
                payee: current.step === 1 ? (current.method === 'qr' ? 0 : 1) : current.payee,
                step: current.step + 1,
              }))}
            />
          ) : null}
          {upiPractice.step === 2 ? (
            <BigButton
              label={t('banking.simulator.simulate', {
                amount: upiPractice.amount === null
                  ? ''
                  : t(`banking.simulator.amountOptions.${upiPractice.amount}`),
              })}
              icon="✓"
              disabled={!canContinue}
              onPress={() => setUpiPractice((current) => ({ ...current, step: 3 }))}
            />
          ) : null}
          {upiPractice.step === 3 ? (
            <BigButton
              label={t('banking.backToBank')}
              icon="✓"
              onPress={() => setUpiPractice({ ...EMPTY_UPI_PRACTICE })}
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
