import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Speech from 'expo-speech';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { useTheme } from '../src/theme/useTheme';
import { SafeAreaView } from 'react-native-safe-area-context';

type GuideId = 'train' | 'bus';
type Page = 'list' | 'details' | 'guide' | 'simulator';
type TravelSimulation = {
  route: number | null;
  date: number | null;
  bus: number | null;
  seat: number | null;
  boarding: number | null;
  safetyAnswer: number | null;
};

const GUIDES: { id: GuideId; icon: string; stepCount: number; checklistCount: number }[] = [
  { id: 'train', icon: '🚆', stepCount: 5, checklistCount: 4 },
  { id: 'bus', icon: '🚌', stepCount: 11, checklistCount: 4 },
];

const SPEECH_LANGUAGES: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

const ABHIBUS_URL = 'https://www.abhibus.com/';
const ABHIBUS_PACKAGE = 'com.app.abhibus';
const ABHIBUS_PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.app.abhibus';
const DEMO_TRAVEL_BALANCE = 10000;
const DEMO_BUS_FARES = [450, 620] as const;

export default function Travel() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [page, setPage] = useState<Page>('list');
  const [guide, setGuide] = useState<GuideId>('train');
  const [step, setStep] = useState(0);
  const [simulationStep, setSimulationStep] = useState(0);
  const [simulation, setSimulation] = useState<TravelSimulation>({
    route: null,
    date: null,
    bus: null,
    seat: null,
    boarding: null,
    safetyAnswer: null,
  });
  const guideInfo = GUIDES.find((item) => item.id === guide);

  useEffect(() => () => {
    Speech.stop();
  }, [page, step]);

  const startGuide = (id: GuideId) => {
    setGuide(id);
    setStep(0);
    setPage('details');
  };

  const readStep = () => {
    Speech.stop();
    Speech.speak(t(`travel.guides.${guide}.steps.${step}.body`), {
      language: SPEECH_LANGUAGES[i18n.language] ?? 'en-IN',
      onError: () => Alert.alert(t('travel.speechUnavailableTitle'), t('travel.speechUnavailableBody')),
    });
  };

  const openAbhiBus = async () => {
    if (Platform.OS === 'android') {
      try {
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: ABHIBUS_URL,
          packageName: ABHIBUS_PACKAGE,
        });
        return;
      } catch (error) {
        console.warn('AbhiBus app is unavailable; opening its Play Store listing', error);
        try {
          await Linking.openURL(ABHIBUS_PLAY_STORE_URL);
        } catch (storeError) {
          console.warn('Could not open the AbhiBus Play Store listing', storeError);
          Alert.alert(t('travel.abhiBus.unavailableTitle'), t('travel.abhiBus.unavailableBody'));
        }
        return;
      }
    }

    try {
      await Linking.openURL(ABHIBUS_URL);
    } catch (error) {
      console.warn('Could not open the AbhiBus website', error);
      Alert.alert(t('travel.abhiBus.unavailableTitle'), t('travel.abhiBus.unavailableBody'));
    }
  };

  const confirmOpenAbhiBus = () => {
    Alert.alert(t('travel.abhiBus.confirmTitle'), t('travel.abhiBus.confirmBody'), [
      { text: t('travel.abhiBus.cancel'), style: 'cancel' },
      {
        text: t('travel.abhiBus.open'),
        onPress: () => {
          void openAbhiBus();
        },
      },
    ]);
  };

  const openAbhiBusPlayStore = () => {
    Alert.alert(t('travel.abhiBus.confirmTitle'), t('travel.abhiBus.playStoreConfirm'), [
      { text: t('travel.abhiBus.cancel'), style: 'cancel' },
      {
        text: t('travel.abhiBus.download'),
        onPress: () => {
          Linking.openURL(ABHIBUS_PLAY_STORE_URL).catch((error: unknown) => {
            console.warn('Could not open the AbhiBus Play Store listing', error);
            Alert.alert(t('travel.abhiBus.unavailableTitle'), t('travel.abhiBus.unavailableBody'));
          });
        },
      },
    ]);
  };

  const startSimulator = () => {
    setSimulationStep(0);
    setSimulation({ route: null, date: null, bus: null, seat: null, boarding: null, safetyAnswer: null });
    setPage('simulator');
  };

  const chooseSimulationValue = (key: keyof TravelSimulation, value: number) => {
    setSimulation((current) => ({ ...current, [key]: value }));
  };

  const simulationCanContinue = [
    simulation.route !== null,
    simulation.date !== null,
    simulation.bus !== null,
    simulation.seat !== null && simulation.boarding !== null,
    simulation.safetyAnswer === 1,
    simulation.safetyAnswer === 1,
  ][simulationStep];

  const renderSimulationChoice = (
    key: keyof TravelSimulation,
    index: number,
    label: string,
    selected: boolean,
  ) => (
    <BigButton
      key={`${key}-${index}`}
      label={label}
      variant="secondary"
      selected={selected}
      onPress={() => chooseSimulationValue(key, index)}
    />
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 16 }}>
      {page === 'list' ? (
        <>
          <AppText variant="title">{t('travel.title')}</AppText>
          <AppText style={{ marginTop: 8, marginBottom: 12 }}>{t('travel.intro')}</AppText>
          <View
            style={{
              padding: 14,
              marginBottom: 8,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 12,
              backgroundColor: colors.surface,
            }}
          >
            <AppText variant="label">{t('travel.simulator.title')}</AppText>
            <AppText style={{ marginTop: 6 }}>{t('travel.simulator.intro')}</AppText>
          </View>
          {GUIDES.map((item) => (
            <BigButton
              key={item.id}
              label={t(`travel.guides.${item.id}.title`)}
              icon={item.icon}
              variant="secondary"
              onPress={() => startGuide(item.id)}
            />
          ))}
          <AppText style={{ marginTop: 16 }}>{t('travel.catalogHint')}</AppText>
        </>
      ) : null}

      {page === 'details' && guideInfo ? (
        <>
          <BigButton label={t('travel.backToTravel')} icon="←" variant="secondary" onPress={() => setPage('list')} />
          <AppText variant="title" style={{ marginTop: 12 }}>
            {guideInfo.icon} {t(`travel.guides.${guide}.title`)}
          </AppText>
          <AppText style={{ marginTop: 8, marginBottom: 16 }}>
            {t(`travel.guides.${guide}.summary`)}
          </AppText>

          <View
            accessibilityRole="summary"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 2,
              borderRadius: 14,
              padding: 16,
              marginBottom: 16,
            }}
          >
            <AppText variant="label">{t('travel.keepReady')}</AppText>
            {Array.from({ length: guideInfo.checklistCount }, (_, index) => (
              <AppText key={index} style={{ marginTop: 8 }}>
                • {t(`travel.guides.${guide}.checklist.${index}`)}
              </AppText>
            ))}
          </View>

          {guide === 'bus' ? (
            <AppText style={{ marginBottom: 8 }}>{t('travel.abhiBus.flowNote')}</AppText>
          ) : (
            <AppText style={{ marginBottom: 8 }}>{t('travel.officialServiceNotice')}</AppText>
          )}
          <BigButton
            label={t('travel.startGuide')}
            icon="▶"
            onPress={() => {
              setStep(0);
              setPage('guide');
            }}
          />
        </>
      ) : null}

      {page === 'simulator' ? (
        <>
          <BigButton
            label={t('travel.backToTravel')}
            icon="←"
            variant="secondary"
            onPress={() => setPage('list')}
          />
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
                {t('travel.simulator.mockAppTitle')}
              </AppText>
              <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.surface }}>
                <AppText variant="label" style={{ color: colors.text }}>{t('travel.simulator.demoBadge')}</AppText>
              </View>
            </View>
            <AppText style={{ marginTop: 6, color: colors.primaryText }}>
              {t('travel.simulator.safetyNote')}
            </AppText>
          </View>
          <AppText variant="label" style={{ marginTop: 12 }}>
            {t('travel.stepOf', { current: Math.min(simulationStep + 1, 7), total: 7 })}
          </AppText>
          <View
            accessibilityLabel={t('travel.visualProgress', {
              current: Math.min(simulationStep + 1, 7),
              total: 7,
            })}
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 8 }}
          >
            {Array.from({ length: 7 }, (_, index) => {
              const isCurrent = index === simulationStep;
              const isComplete = index < simulationStep;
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

          {simulationStep < 6 ? (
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
              <AppText variant="label">{t(`travel.simulator.steps.${simulationStep}.title`)}</AppText>
              <AppText style={{ marginTop: 6 }}>{t(`travel.simulator.steps.${simulationStep}.body`)}</AppText>
              {simulationStep === 0 ? (
                <>
                  <AppText variant="label" style={{ marginTop: 10 }}>{t('travel.simulator.searchTitle')}</AppText>
                  <View
                    style={{
                      padding: 10,
                      marginTop: 8,
                      borderWidth: 1,
                      borderColor: colors.border,
                      borderRadius: 10,
                      backgroundColor: colors.bg,
                    }}
                  >
                    <AppText>{t('travel.simulator.fields.from')}</AppText>
                    <AppText variant="label">
                      {simulation.route === null
                        ? t('travel.simulator.chooseCity')
                        : t(`travel.simulator.routeDetails.${simulation.route}.from`)}
                    </AppText>
                  </View>
                  <View
                    style={{
                      padding: 10,
                      marginTop: 8,
                      borderWidth: 1,
                      borderColor: colors.border,
                      borderRadius: 10,
                      backgroundColor: colors.bg,
                    }}
                  >
                    <AppText>{t('travel.simulator.fields.to')}</AppText>
                    <AppText variant="label">
                      {simulation.route === null
                        ? t('travel.simulator.chooseCity')
                        : t(`travel.simulator.routeDetails.${simulation.route}.to`)}
                    </AppText>
                  </View>
                  <AppText variant="label" style={{ marginTop: 12 }}>{t('travel.simulator.routeOptions')}</AppText>
                  {renderSimulationChoice('route', 0, t('travel.simulator.routes.0'), simulation.route === 0)}
                  {renderSimulationChoice('route', 1, t('travel.simulator.routes.1'), simulation.route === 1)}
                </>
              ) : null}
              {simulationStep === 1 ? (
                <>
                  {renderSimulationChoice('date', 0, t('travel.simulator.dates.0'), simulation.date === 0)}
                  {renderSimulationChoice('date', 1, t('travel.simulator.dates.1'), simulation.date === 1)}
                </>
              ) : null}
              {simulationStep === 2 ? (
                <>
                  <AppText variant="label" style={{ marginTop: 10 }}>{t('travel.simulator.resultLabel')}</AppText>
                  {renderSimulationChoice('bus', 0, t('travel.simulator.buses.0'), simulation.bus === 0)}
                  {renderSimulationChoice('bus', 1, t('travel.simulator.buses.1'), simulation.bus === 1)}
                </>
              ) : null}
              {simulationStep === 3 ? (
                <>
                  <AppText variant="label" style={{ marginTop: 8 }}>{t('travel.simulator.seatLabel')}</AppText>
                  <View
                    accessibilityLabel={t('travel.simulator.seatMap')}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'center',
                      gap: 12,
                      padding: 12,
                      marginTop: 8,
                      borderRadius: 12,
                      backgroundColor: colors.bg,
                    }}
                  >
                    {renderSimulationChoice('seat', 0, t('travel.simulator.seats.0'), simulation.seat === 0)}
                    {renderSimulationChoice('seat', 1, t('travel.simulator.seats.1'), simulation.seat === 1)}
                  </View>
                  <AppText variant="label" style={{ marginTop: 8 }}>{t('travel.simulator.boardingLabel')}</AppText>
                  {renderSimulationChoice('boarding', 0, t('travel.simulator.boarding.0'), simulation.boarding === 0)}
                  {renderSimulationChoice('boarding', 1, t('travel.simulator.boarding.1'), simulation.boarding === 1)}
                </>
              ) : null}
              {simulationStep === 4 ? (
                <>
                  <AppText style={{ marginTop: 8 }}>
                    {t('travel.simulator.reviewSummary', {
                      route: t(`travel.simulator.routes.${simulation.route ?? 0}`),
                      date: t(`travel.simulator.dates.${simulation.date ?? 0}`),
                      bus: t(`travel.simulator.buses.${simulation.bus ?? 0}`),
                      seat: t(`travel.simulator.seats.${simulation.seat ?? 0}`),
                      boarding: t(`travel.simulator.boarding.${simulation.boarding ?? 0}`),
                    })}
                  </AppText>
                  <AppText style={{ marginTop: 8 }}>{t('travel.simulator.demoPassenger')}</AppText>
                  {renderSimulationChoice(
                    'safetyAnswer',
                    0,
                    t('travel.simulator.safetyAnswers.0'),
                    simulation.safetyAnswer === 0,
                  )}
                  {renderSimulationChoice(
                    'safetyAnswer',
                    1,
                    t('travel.simulator.safetyAnswers.1'),
                    simulation.safetyAnswer === 1,
                  )}
                  {simulation.safetyAnswer === 0 ? (
                    <AppText style={{ marginTop: 8, color: colors.primary }}>
                      {t('travel.simulator.tryAgain')}
                    </AppText>
                  ) : null}
                  {simulation.safetyAnswer === 1 ? (
                    <AppText style={{ marginTop: 8 }}>{t('travel.simulator.correctAnswer')}</AppText>
                  ) : null}
                </>
              ) : null}
              {simulationStep === 5 ? (
                <>
                  <AppText style={{ marginTop: 8 }}>
                    {t('travel.simulator.demoBalance', {
                      balance: DEMO_TRAVEL_BALANCE.toLocaleString('en-IN'),
                    })}
                  </AppText>
                  <AppText style={{ marginTop: 8 }}>
                    {t('travel.simulator.paymentSummary', {
                      fare: t(`travel.simulator.fares.${simulation.bus ?? 0}`),
                      balanceAfter: (
                        DEMO_TRAVEL_BALANCE - DEMO_BUS_FARES[simulation.bus ?? 0]
                      ).toLocaleString('en-IN'),
                    })}
                  </AppText>
                </>
              ) : null}
            </View>
          ) : (
            <View
              accessibilityRole="summary"
              style={{
                padding: 16,
                marginTop: 8,
                borderWidth: 2,
                borderColor: colors.border,
                borderRadius: 14,
                backgroundColor: colors.surface,
              }}
            >
              <AppText variant="label">{t('travel.simulator.completeTitle')}</AppText>
              <AppText style={{ marginTop: 8 }}>{t('travel.simulator.completeBody')}</AppText>
              <AppText style={{ marginTop: 8 }}>
                {t('travel.simulator.tripSummary', {
                  route: t(`travel.simulator.routes.${simulation.route ?? 0}`),
                  date: t(`travel.simulator.dates.${simulation.date ?? 0}`),
                  bus: t(`travel.simulator.buses.${simulation.bus ?? 0}`),
                  seat: t(`travel.simulator.seats.${simulation.seat ?? 0}`),
                  boarding: t(`travel.simulator.boarding.${simulation.boarding ?? 0}`),
                })}
              </AppText>
              <AppText variant="label" style={{ marginTop: 12 }}>
                {t('travel.simulator.demoTicketNumber')}
              </AppText>
              <AppText style={{ marginTop: 8 }}>
                {t('travel.simulator.balanceAfterPayment', {
                  balance: (
                    DEMO_TRAVEL_BALANCE - DEMO_BUS_FARES[simulation.bus ?? 0]
                  ).toLocaleString('en-IN'),
                })}
              </AppText>
            </View>
          )}

          {simulationStep > 0 && simulationStep < 6 ? (
            <BigButton
              label={t('travel.previous')}
              icon="←"
              variant="secondary"
              onPress={() => setSimulationStep((current) => current - 1)}
            />
          ) : null}
          {simulationStep < 4 ? (
            <BigButton
              label={t('travel.next')}
              icon="→"
              onPress={() => setSimulationStep((current) => current + 1)}
              disabled={!simulationCanContinue}
            />
          ) : null}
          {simulationStep === 4 ? (
            <BigButton
              label={t('travel.simulator.continueToPayment')}
              icon="→"
              onPress={() => setSimulationStep(5)}
              disabled={simulation.safetyAnswer !== 1}
            />
          ) : null}
          {simulationStep === 5 ? (
            <BigButton
              label={t('travel.simulator.simulatePayment', {
                fare: t(`travel.simulator.fares.${simulation.bus ?? 0}`),
              })}
              icon="✓"
              onPress={() => setSimulationStep(6)}
              disabled={!simulationCanContinue}
            />
          ) : null}
          {simulationStep === 6 ? (
            <BigButton
              label={t('travel.simulator.return')}
              icon="✓"
              onPress={() => setPage('list')}
            />
          ) : null}
        </>
      ) : null}

      {page === 'guide' && guideInfo ? (
        <>
          <BigButton label={t('travel.backToDetails')} icon="←" variant="secondary" onPress={() => setPage('details')} />
          <AppText variant="title" style={{ marginTop: 12 }}>
            {t(`travel.guides.${guide}.title`)}
          </AppText>
          <AppText variant="label" style={{ marginTop: 12 }}>
            {t('travel.stepOf', { current: step + 1, total: guideInfo.stepCount })}
          </AppText>
          <View
            accessibilityLabel={t('travel.visualProgress', {
              current: step + 1,
              total: guideInfo.stepCount,
            })}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 8,
              marginTop: 12,
              marginBottom: 4,
            }}
          >
            {Array.from({ length: guideInfo.stepCount }, (_, index) => {
              const isCurrent = index === step;
              const isComplete = index < step;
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
                  <AppText
                    variant="label"
                    style={{ color: isCurrent ? colors.primaryText : colors.text }}
                  >
                    {isComplete ? '✓' : index + 1}
                  </AppText>
                </View>
              );
            })}
          </View>
          <View
            accessibilityRole="summary"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 2,
              borderRadius: 14,
              padding: 18,
              marginTop: 12,
              marginBottom: 12,
            }}
          >
            <AppText variant="label">{t(`travel.guides.${guide}.steps.${step}.title`)}</AppText>
            <AppText style={{ marginTop: 8 }}>
              {t(`travel.guides.${guide}.steps.${step}.body`)}
            </AppText>
          </View>
          <AppText style={{ marginBottom: 8 }}>{t('travel.practiceNotice')}</AppText>
          <BigButton label={t('travel.listen')} icon="🔊" variant="secondary" onPress={readStep} />
          {step > 0 ? (
            <BigButton
              label={t('travel.previous')}
              icon="←"
              variant="secondary"
              onPress={() => setStep((current) => current - 1)}
            />
          ) : null}
          {step < guideInfo.stepCount - 1 ? (
            <BigButton
              label={t('travel.next')}
              icon="→"
              onPress={() => setStep((current) => current + 1)}
            />
          ) : (
            <BigButton
              label={t('travel.finish')}
              icon="✓"
              onPress={() => setPage('details')}
            />
          )}
        </>
      ) : null}
      </ScrollView>
      <View style={{
        paddingHorizontal: 20,
        paddingTop: 6,
        backgroundColor: colors.bg,
        borderTopColor: colors.border,
        borderTopWidth: 1,
      }}>
        <BigButton label={t('travel.simulator.button')} icon="🎮" onPress={startSimulator} />
        <BigButton
          label={t('travel.abhiBus.download')}
          icon="↓"
          variant="secondary"
          onPress={openAbhiBusPlayStore}
        />
        <BigButton label={t('travel.abhiBus.open')} icon="🚌" onPress={confirmOpenAbhiBus} />
      </View>
    </SafeAreaView>
  );
}
