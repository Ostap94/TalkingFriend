## Рішення та мотивація

Для детекції голосу використовую `status.metering` з гістерезисом (пороги для старту/тиші), щоб уникати “флапінгу” на фоні шуму. Щоб прибрати затримку перед відтворенням, запам’ятовую `durationMillis` на старті мовлення і при playback стартую з `positionMillis` (обрізаю попередню тишу/шум).

У `expo-av` додані `safeUnload*` + невеликі паузи, бо на iOS часто трапляються збої при швидкому перевідкритті мікрофона/сесії. Rive винесений в `RiveWrapper`, який graceful-degrade’иться в Expo Go (модуль доступний лише в dev build / native).

## Архітектура

- **Стани додатку**: логіка зібрана в `hooks/useVoiceProcessor.ts` і працює як простий state machine `IDLE → HEARING → CHECKING → TALKING → IDLE`, щоб UI та анімація не були змішані з аудіо-циклом.
- **Розділення відповідальностей**: екран `screens/TalkingTomScreen.tsx` лише відображає стан + керує inputs у Rive, а вся робота з мікрофоном/плеєром — у хуку.
- **Конфіг та тема**: кольори винесені в `theme/colors.ts`, щоб не розмазувати “магічні” значення по стилях.
- **TypeScript**: базова типізація додана для стабільності (типи станів, refs на Recording/Sound, ручка `RiveHandle`).

## Запуск (step-by-step)

> Важливо: `rive-react-native` — нативний модуль, тому **Expo Go не підійде**. Потрібен dev build / native.

1) Встановити залежності:

```bash
npm install
```

2) Згенерувати нативні проєкти (якщо ще не згенеровані або після зміни `app.json`):

```bash
npx expo prebuild --clean
```

3) iOS (встановити Pods):

```bash
cd ios
pod install
cd ..
```

4) Запустити:

- **iOS**

```bash
npx expo run:ios
```

- **Android**

```bash
npx expo run:android
```

5) Якщо просить доступ до мікрофона — дайте permission (або відкрийте налаштування з екрану).