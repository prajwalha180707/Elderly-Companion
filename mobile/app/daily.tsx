import React, { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '../src/components/AppText';
import { BigButton } from '../src/components/BigButton';
import { ExternalLinkButton } from '../src/components/ExternalLinkButton';
import { GuidedSteps } from '../src/components/GuidedSteps';
import { Screen } from '../src/components/Screen';
import { VoiceHelp } from '../src/components/VoiceHelp';
import { useTheme } from '../src/theme/useTheme';

const GUIDES = [
  {
    id: 'grocery',
    icon: '🥬',
    steps: 7,
    url: 'https://play.google.com/store/apps/details?id=com.bigbasket.mobileapp&hl=en_IN',
    service: 'bigbasket on Google Play',
  },
  {
    id: 'shopping',
    icon: '🛍️',
    steps: 7,
    url: 'https://play.google.com/store/apps/details?id=in.amazon.mShop.android.shopping&hl=en_IN',
    service: 'Amazon Shopping on Google Play',
  },
  {
    id: 'food',
    icon: '🍲',
    steps: 7,
    url: 'https://play.google.com/store/apps/details?id=in.swiggy.android&hl=en_IN',
    service: 'Swiggy on Google Play',
  },
  {
    id: 'local',
    icon: '📍',
    steps: 5,
    url: 'https://www.google.com/maps/search/?api=1&query=essential+services+near+me',
    service: 'Google Maps',
  },
] as const;

type GuideId = (typeof GUIDES)[number]['id'];
type Page = 'home' | 'guide' | 'practice';
type PaymentChoice = 'delivery' | 'online';

const GROCERY_PRODUCTS = [
  { id: 'rice', price: 90 },
  { id: 'milk', price: 32 },
  { id: 'apples', price: 60 },
] as const;
const SHOPPING_PRODUCTS = [
  { id: 'lamp', price: 650, rating: '4.3', delivery: 40 },
  { id: 'bottle', price: 280, rating: '4.1', delivery: 0 },
] as const;
const RESTAURANTS = ['sunrise', 'greenLeaf'] as const;
const FOOD_ITEMS = [
  { id: 'idli', price: 70 },
  { id: 'vegetableRice', price: 120 },
] as const;
const LOCAL_SERVICES = ['hospital', 'pharmacy', 'atm', 'grocery'] as const;

export default function DailyNeeds() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [page, setPage] = useState<Page>('home');
  const [guideId, setGuideId] = useState<GuideId>('grocery');
  const [guideComplete, setGuideComplete] = useState(false);
  const [practiceStep, setPracticeStep] = useState(0);
  const [groceryQuantities, setGroceryQuantities] = useState<Record<string, number>>({});
  const [groceryAddress, setGroceryAddress] = useState<'home' | 'sample' | null>(null);
  const [grocerySlot, setGrocerySlot] = useState<'morning' | 'evening' | null>(null);
  const [groceryPayment, setGroceryPayment] = useState<PaymentChoice | null>(null);
  const [shoppingProduct, setShoppingProduct] = useState<string | null>(null);
  const [sellerAction, setSellerAction] = useState<'official' | 'outside' | null>(null);
  const [shoppingAddress, setShoppingAddress] = useState(false);
  const [shoppingPayment, setShoppingPayment] = useState<PaymentChoice | null>(null);
  const [restaurant, setRestaurant] = useState<string | null>(null);
  const [foodItem, setFoodItem] = useState<string | null>(null);
  const [foodQuantity, setFoodQuantity] = useState(0);
  const [foodAddress, setFoodAddress] = useState(false);
  const [foodPayment, setFoodPayment] = useState<PaymentChoice | null>(null);
  const [foodInstructions, setFoodInstructions] = useState('');
  const [localService, setLocalService] = useState<string | null>(null);

  const selectedGuide = GUIDES.find((guide) => guide.id === guideId) ?? GUIDES[0];
  const fieldStyle = {
    minHeight: 82,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 18,
    lineHeight: 26,
    padding: 12,
    marginTop: 8,
    textAlignVertical: 'top',
  } as const;

  const startGuide = (id: GuideId) => {
    setGuideId(id);
    setGuideComplete(false);
    setPage('guide');
  };

  const resetPractice = () => {
    setPracticeStep(0);
    setGroceryQuantities({});
    setGroceryAddress(null);
    setGrocerySlot(null);
    setGroceryPayment(null);
    setShoppingProduct(null);
    setSellerAction(null);
    setShoppingAddress(false);
    setShoppingPayment(null);
    setRestaurant(null);
    setFoodItem(null);
    setFoodQuantity(0);
    setFoodAddress(false);
    setFoodPayment(null);
    setFoodInstructions('');
    setLocalService(null);
    setPage('practice');
  };

  const openPractice = (id: GuideId) => {
    setGuideId(id);
    setGuideComplete(true);
    resetPractice();
  };

  const showPracticeValidation = () => {
    Alert.alert(t('daily.practice.title'), t('daily.practice.chooseFirst'));
  };

  const cartTotal = GROCERY_PRODUCTS.reduce(
    (total, product) => total + (groceryQuantities[product.id] ?? 0) * product.price,
    0
  );
  const foodTotal = FOOD_ITEMS.find((item) => item.id === foodItem)?.price ?? 0;
  const shoppingTotal = SHOPPING_PRODUCTS.find((item) => item.id === shoppingProduct);

  const continuePractice = () => {
    if (guideId === 'grocery') {
      if (practiceStep === 0 && cartTotal === 0) return showPracticeValidation();
      if (practiceStep === 1 && (!groceryAddress || !grocerySlot)) return showPracticeValidation();
      if (practiceStep === 2 && !groceryPayment) return showPracticeValidation();
      setPracticeStep((current) => Math.min(current + 1, 3));
      return;
    }

    if (guideId === 'shopping') {
      if (practiceStep === 0 && !shoppingProduct) return showPracticeValidation();
      if (practiceStep === 1 && sellerAction !== 'official') return showPracticeValidation();
      if (practiceStep === 2 && (!shoppingAddress || !shoppingPayment)) return showPracticeValidation();
      setPracticeStep((current) => Math.min(current + 1, 3));
      return;
    }

    if (guideId === 'food') {
      if (practiceStep === 0 && !restaurant) return showPracticeValidation();
      if (practiceStep === 1 && (!foodItem || foodQuantity < 1)) return showPracticeValidation();
      if (practiceStep === 2 && (!foodAddress || !foodPayment)) return showPracticeValidation();
      setPracticeStep((current) => Math.min(current + 1, 3));
      return;
    }

    if (guideId === 'local') {
      if (!localService) return showPracticeValidation();
      setPracticeStep((current) => Math.min(current + 1, 1));
    }
  };

  const setGroceryQuantity = (id: string, change: number) => {
    setGroceryQuantities((current) => ({
      ...current,
      [id]: Math.max(0, Math.min(10, (current[id] ?? 0) + change)),
    }));
  };

  const renderPracticeNavigation = (totalSteps: number) => (
    <View style={{ marginTop: 10 }}>
      <AppText>{t('daily.practice.progress', { current: practiceStep + 1, total: totalSteps })}</AppText>
      {practiceStep > 0 ? (
        <BigButton
          label={t('daily.practice.previous')}
          icon="←"
          variant="secondary"
          onPress={() => setPracticeStep((current) => current - 1)}
        />
      ) : null}
      {practiceStep < totalSteps - 1 ? (
        <BigButton label={t('daily.practice.continue')} icon="→" onPress={continuePractice} />
      ) : null}
    </View>
  );

  const renderGroceryPractice = () => {
    if (practiceStep === 0) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.grocery.chooseProducts')}</AppText>
          {GROCERY_PRODUCTS.map((product) => {
            const quantity = groceryQuantities[product.id] ?? 0;
            return (
              <View
                key={product.id}
                style={{
                  borderWidth: 2,
                  borderColor: colors.border,
                  borderRadius: 14,
                  padding: 14,
                  marginTop: 8,
                  backgroundColor: colors.surface,
                }}
              >
                <AppText variant="label">{t(`daily.practice.grocery.products.${product.id}`)}</AppText>
                <AppText style={{ marginTop: 4 }}>
                  {t('daily.practice.grocery.quantityPrice', { quantity, price: product.price, total: quantity * product.price })}
                </AppText>
                <BigButton
                  label={t('daily.practice.grocery.addOne', { product: t(`daily.practice.grocery.products.${product.id}`) })}
                  icon="＋"
                  onPress={() => setGroceryQuantity(product.id, 1)}
                />
                {quantity > 0 ? (
                  <BigButton
                    label={t('daily.practice.grocery.removeOne', { product: t(`daily.practice.grocery.products.${product.id}`) })}
                    icon="−"
                    variant="secondary"
                    onPress={() => setGroceryQuantity(product.id, -1)}
                  />
                ) : null}
              </View>
            );
          })}
          <AppText style={{ marginTop: 8 }}>
            {t('daily.practice.grocery.cartTotal', { total: cartTotal })}
          </AppText>
          {renderPracticeNavigation(4)}
        </>
      );
    }

    if (practiceStep === 1) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.grocery.deliveryDetails')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('daily.practice.grocery.sampleAddressNotice')}</AppText>
          <BigButton
            label={t('daily.practice.grocery.homeAddress')}
            icon="🏠"
            variant="secondary"
            selected={groceryAddress === 'home'}
            onPress={() => setGroceryAddress('home')}
          />
          <BigButton
            label={t('daily.practice.grocery.sampleAddress')}
            icon="📍"
            variant="secondary"
            selected={groceryAddress === 'sample'}
            onPress={() => setGroceryAddress('sample')}
          />
          <AppText variant="label" style={{ marginTop: 10 }}>{t('daily.practice.grocery.chooseSlot')}</AppText>
          {(['morning', 'evening'] as const).map((slot) => (
            <BigButton
              key={slot}
              label={t(`daily.practice.grocery.slots.${slot}`)}
              variant="secondary"
              selected={grocerySlot === slot}
              onPress={() => setGrocerySlot(slot)}
            />
          ))}
          {renderPracticeNavigation(4)}
        </>
      );
    }

    if (practiceStep === 2) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.grocery.reviewTitle')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('daily.practice.grocery.reviewBody', { total: cartTotal })}</AppText>
          {(['delivery', 'online'] as const).map((method) => (
            <BigButton
              key={method}
              label={t(`daily.practice.payment.${method}`)}
              variant="secondary"
              selected={groceryPayment === method}
              onPress={() => setGroceryPayment(method)}
            />
          ))}
          <AppText style={{ marginTop: 8 }}>{t('daily.practice.noPayment')}</AppText>
          {renderPracticeNavigation(4)}
        </>
      );
    }

    return (
      <>
        <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.grocery.completeTitle')}</AppText>
        <AppText style={{ marginTop: 6 }}>{t('daily.practice.grocery.completeBody', { total: cartTotal })}</AppText>
        <ExternalLinkButton
          url={selectedGuide.url}
          service={selectedGuide.service}
          label={t('daily.openService', { service: selectedGuide.service })}
        />
        <BigButton label={t('daily.returnToGuides')} icon="←" variant="secondary" onPress={() => setPage('guide')} />
      </>
    );
  };

  const renderShoppingPractice = () => {
    if (practiceStep === 0) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.shopping.compareTitle')}</AppText>
          {SHOPPING_PRODUCTS.map((product) => (
            <View
              key={product.id}
              style={{
                borderWidth: 2,
                borderColor: colors.border,
                borderRadius: 14,
                padding: 14,
                marginTop: 8,
                backgroundColor: colors.surface,
              }}
            >
              <AppText variant="label">{t(`daily.practice.shopping.products.${product.id}.name`)}</AppText>
              <AppText style={{ marginTop: 4 }}>
                {t(`daily.practice.shopping.products.${product.id}.details`, { price: product.price, rating: product.rating, delivery: product.delivery })}
              </AppText>
              <BigButton
                label={t('daily.practice.shopping.chooseProduct')}
                icon="🛒"
                variant="secondary"
                selected={shoppingProduct === product.id}
                onPress={() => setShoppingProduct(product.id)}
              />
            </View>
          ))}
          <AppText style={{ marginTop: 8 }}>{t('daily.practice.shopping.samplePrices')}</AppText>
          {renderPracticeNavigation(4)}
        </>
      );
    }

    if (practiceStep === 1) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.shopping.sellerQuestion')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('daily.practice.shopping.sellerScenario')}</AppText>
          <BigButton
            label={t('daily.practice.shopping.officialSeller')}
            icon="✅"
            variant="secondary"
            selected={sellerAction === 'official'}
            onPress={() => setSellerAction('official')}
          />
          <BigButton
            label={t('daily.practice.shopping.outsidePayment')}
            icon="⚠️"
            selected={sellerAction === 'outside'}
            onPress={() => setSellerAction('outside')}
          />
          {sellerAction ? (
            <AppText accessibilityRole="summary" style={{ marginTop: 8 }}>
              {t(sellerAction === 'official'
                ? 'daily.practice.shopping.safeSellerFeedback'
                : 'daily.practice.shopping.unsafeSellerFeedback')}
            </AppText>
          ) : null}
          {renderPracticeNavigation(4)}
        </>
      );
    }

    if (practiceStep === 2) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.shopping.reviewTitle')}</AppText>
          {shoppingTotal ? (
            <AppText style={{ marginTop: 6 }}>
              {t('daily.practice.shopping.orderSummary', {
                product: t(`daily.practice.shopping.products.${shoppingTotal.id}.name`),
                total: shoppingTotal.price + shoppingTotal.delivery,
              })}
            </AppText>
          ) : null}
          <BigButton
            label={t('daily.practice.shopping.sampleAddress')}
            icon="📍"
            variant="secondary"
            selected={shoppingAddress}
            onPress={() => setShoppingAddress(true)}
          />
          {(['delivery', 'online'] as const).map((method) => (
            <BigButton
              key={method}
              label={t(`daily.practice.payment.${method}`)}
              variant="secondary"
              selected={shoppingPayment === method}
              onPress={() => setShoppingPayment(method)}
            />
          ))}
          <AppText style={{ marginTop: 8 }}>{t('daily.practice.noPayment')}</AppText>
          {renderPracticeNavigation(4)}
        </>
      );
    }

    return (
      <>
        <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.shopping.trackingTitle')}</AppText>
        <AppText style={{ marginTop: 6 }}>{t('daily.practice.shopping.trackingBody')}</AppText>
        <ExternalLinkButton
          url={selectedGuide.url}
          service={selectedGuide.service}
          label={t('daily.openService', { service: selectedGuide.service })}
        />
        <BigButton label={t('daily.returnToGuides')} icon="←" variant="secondary" onPress={() => setPage('guide')} />
      </>
    );
  };

  const renderFoodPractice = () => {
    if (practiceStep === 0) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.food.chooseRestaurant')}</AppText>
          {RESTAURANTS.map((place) => (
            <BigButton
              key={place}
              label={t(`daily.practice.food.restaurants.${place}`)}
              icon="🍽️"
              variant="secondary"
              selected={restaurant === place}
              onPress={() => setRestaurant(place)}
            />
          ))}
          {renderPracticeNavigation(4)}
        </>
      );
    }

    if (practiceStep === 1) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.food.chooseMeal')}</AppText>
          {FOOD_ITEMS.map((item) => (
            <View
              key={item.id}
              style={{
                borderWidth: 2,
                borderColor: colors.border,
                borderRadius: 14,
                padding: 14,
                marginTop: 8,
                backgroundColor: colors.surface,
              }}
            >
              <AppText variant="label">{t(`daily.practice.food.items.${item.id}`)}</AppText>
              <AppText style={{ marginTop: 4 }}>
                {t('daily.practice.food.priceAndQuantity', { price: item.price, quantity: foodItem === item.id ? foodQuantity : 0 })}
              </AppText>
              <BigButton
                label={t('daily.practice.food.addMeal')}
                icon="＋"
                variant="secondary"
                selected={foodItem === item.id}
                onPress={() => {
                  setFoodItem(item.id);
                  setFoodQuantity((quantity) => foodItem === item.id ? Math.min(10, quantity + 1) : 1);
                }}
              />
              {foodItem === item.id && foodQuantity > 0 ? (
                <BigButton
                  label={t('daily.practice.food.removeMeal')}
                  icon="−"
                  variant="secondary"
                  onPress={() => {
                    if (foodQuantity === 1) {
                      setFoodQuantity(0);
                      setFoodItem(null);
                    } else {
                      setFoodQuantity((quantity) => quantity - 1);
                    }
                  }}
                />
              ) : null}
            </View>
          ))}
          {renderPracticeNavigation(4)}
        </>
      );
    }

    if (practiceStep === 2) {
      return (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.food.deliveryDetails')}</AppText>
          <BigButton
            label={t('daily.practice.food.sampleAddress')}
            icon="📍"
            variant="secondary"
            selected={foodAddress}
            onPress={() => setFoodAddress(true)}
          />
          <TextInput
            accessibilityLabel={t('daily.practice.food.instructions')}
            value={foodInstructions}
            onChangeText={setFoodInstructions}
            placeholder={t('daily.practice.food.instructions')}
            placeholderTextColor={colors.text}
            maxLength={120}
            multiline
            style={fieldStyle}
          />
          {(['delivery', 'online'] as const).map((method) => (
            <BigButton
              key={method}
              label={t(`daily.practice.payment.${method}`)}
              variant="secondary"
              selected={foodPayment === method}
              onPress={() => setFoodPayment(method)}
            />
          ))}
          <AppText style={{ marginTop: 8 }}>{t('daily.practice.noPayment')}</AppText>
          {renderPracticeNavigation(4)}
        </>
      );
    }

    return (
      <>
        <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.food.reviewTitle')}</AppText>
        <AppText style={{ marginTop: 6 }}>
          {t('daily.practice.food.reviewBody', {
            item: foodItem ? t(`daily.practice.food.items.${foodItem}`) : '',
            quantity: foodQuantity,
            total: foodTotal * foodQuantity,
            instructions: foodInstructions.trim() || t('daily.practice.food.noInstructions'),
          })}
        </AppText>
        <AppText style={{ marginTop: 8 }}>{t('daily.practice.food.tracking')}</AppText>
        <ExternalLinkButton
          url={selectedGuide.url}
          service={selectedGuide.service}
          label={t('daily.openService', { service: selectedGuide.service })}
        />
        <BigButton label={t('daily.returnToGuides')} icon="←" variant="secondary" onPress={() => setPage('guide')} />
      </>
    );
  };

  const renderLocalPractice = () => (
    <>
      {practiceStep === 0 ? (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.local.searchTitle')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('daily.practice.local.searchHint')}</AppText>
          {LOCAL_SERVICES.map((service) => (
            <BigButton
              key={service}
              label={t(`daily.practice.local.services.${service}`)}
              icon="🔎"
              variant="secondary"
              selected={localService === service}
              onPress={() => setLocalService(service)}
            />
          ))}
          {renderPracticeNavigation(2)}
        </>
      ) : (
        <>
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.local.resultTitle')}</AppText>
          <AppText style={{ marginTop: 6 }}>
            {t('daily.practice.local.resultBody', {
              service: localService ? t(`daily.practice.local.services.${localService}`) : '',
            })}
          </AppText>
          <ExternalLinkButton
            url={selectedGuide.url}
            service={selectedGuide.service}
            label={t('daily.openService', { service: selectedGuide.service })}
          />
          <BigButton label={t('daily.returnToGuides')} icon="←" variant="secondary" onPress={() => setPage('guide')} />
        </>
      )}
    </>
  );

  return (
    <Screen>
      <AppText variant="title">{t('daily.title')}</AppText>
      <AppText style={{ marginTop: 6 }}>{t('daily.intro')}</AppText>

      {page === 'home' ? (
        <>
          <VoiceHelp
            title={t('daily.voice.title')}
            hint={t('daily.voice.hint')}
            placeholder={t('daily.voice.placeholder')}
            askLabel={t('daily.voice.ask')}
            repeatLabel={t('daily.voice.repeat')}
            fallback={t('daily.voice.fallback')}
            answers={[
              { keywords: ['grocery', 'groceries', 'किराना', 'ಸಂತೆ', 'ದಿನಸಿ'], response: t('daily.voice.grocery') },
              { keywords: ['shopping', 'seller', 'खरीदारी', 'खरीद', 'ಶಾಪಿಂಗ್', 'ಮಾರಾಟಗಾರ'], response: t('daily.voice.shopping') },
              { keywords: ['food', 'restaurant', 'भोजन', 'रेस्तरां', 'ಊಟ', 'ಹೋಟೆಲ್'], response: t('daily.voice.food') },
              { keywords: ['local', 'nearby', 'पास', 'नज़दीक', 'ಹತ್ತಿರ', 'ಸ್ಥಳೀಯ'], response: t('daily.voice.local') },
            ]}
          />
          <AppText variant="label" style={{ marginTop: 20 }}>{t('daily.servicesTitle')}</AppText>
          {GUIDES.map((guide) => (
            <BigButton
              key={guide.id}
              label={t(`daily.guides.${guide.id}.title`)}
              icon={guide.icon}
              variant="secondary"
              onPress={() => startGuide(guide.id)}
            />
          ))}
          <AppText style={{ marginTop: 8 }}>{t('daily.practiceNotice')}</AppText>
        </>
      ) : null}

      {page === 'guide' ? (
        <>
          <BigButton label={t('daily.back')} icon="←" variant="secondary" onPress={() => setPage('home')} />
          {!guideComplete ? (
            <>
              <AppText style={{ marginVertical: 8 }}>{t(`daily.guides.${selectedGuide.id}.summary`)}</AppText>
              <GuidedSteps
                key={guideId}
                title={t(`daily.guides.${selectedGuide.id}.title`)}
                steps={Array.from({ length: selectedGuide.steps }, (_, index) =>
                  t(`daily.guides.${selectedGuide.id}.steps.${index}`)
                )}
                onFinish={() => setGuideComplete(true)}
                finishLabel={t('daily.preparationDone')}
              />
            </>
          ) : (
            <>
              <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.preparationDone')}</AppText>
              <AppText style={{ marginTop: 6 }}>{t('daily.handoffNotice')}</AppText>
              {guideId !== 'local' ? (
                <BigButton
                  label={t('daily.practice.start')}
                  icon="🎮"
                  onPress={() => openPractice(guideId)}
                />
              ) : (
                <BigButton
                  label={t('daily.practice.startLocal')}
                  icon="🔎"
                  onPress={() => openPractice(guideId)}
                />
              )}
              <ExternalLinkButton
                url={selectedGuide.url}
                service={selectedGuide.service}
                label={t('daily.openService', { service: selectedGuide.service })}
              />
            </>
          )}
        </>
      ) : null}

      {page === 'practice' ? (
        <>
          <BigButton label={t('daily.returnToGuides')} icon="←" variant="secondary" onPress={() => setPage('guide')} />
          <AppText variant="label" style={{ marginTop: 12 }}>{t('daily.practice.title')}</AppText>
          <AppText style={{ marginTop: 6 }}>{t('daily.practice.notice')}</AppText>
          {guideId === 'grocery' ? renderGroceryPractice() : null}
          {guideId === 'shopping' ? renderShoppingPractice() : null}
          {guideId === 'food' ? renderFoodPractice() : null}
          {guideId === 'local' ? renderLocalPractice() : null}
        </>
      ) : null}
    </Screen>
  );
}
