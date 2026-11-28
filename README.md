# Crestgate BOQ

Crestgate BOQ is an Expo/React Native mobile application for creating, managing, previewing, and sharing Bills of Quantities (BOQs).

It is designed for contractors and construction teams, with multi-group BOQs, quantity and rate calculations, transport costs, discounts, tax, branded PDF output, and Excel export.

## Features

- Create and maintain an unlimited quote history
- Add project, client, location, BOQ reference, and date details
- Organize work into groups and sub-headings
- Support item, detail-item, heading, note, and sub-heading row types
- Move, duplicate, or delete BOQ entries
- Automatically calculate line totals, group totals, discount, tax, and the grand total
- Preview a professional, paginated BOQ document
- Print BOQs or share PDF files through installed apps
- Save PDFs or formatted `.xlsx` spreadsheets to a chosen device folder
- Customize business details, currency, numbering, theme, and tax settings
- Store quotes and settings locally on the device
- Switch between light, dark, and system themes

## Technology

- Expo SDK 56
- React 19
- React Native 0.85
- Expo Router-compatible project structure
- AsyncStorage for local persistence
- Expo Print and Sharing for PDF output
- Expo File System Storage Access Framework for saving files
- JSZip for generating native `.xlsx` files
- React Native WebView for document preview

## Prerequisites

- Node.js 18 or newer
- npm or another supported package manager
- Expo CLI through `npx`
- Android Studio or a physical Android device for Android development
- Xcode and a Mac for iOS development

## Installation

```bash
npm install
```

## Running the App

Start the Expo development server:

```bash
npx expo start
```

Run an Android build:

```bash
npm run android
```

Run an iOS build:

```bash
npm run ios
```

Run the web build:

```bash
npm run web
```

## Development Checks

Lint the project:

```bash
npx expo lint
```

Check TypeScript types:

```bash
npx tsc --noEmit
```

## Project Structure

```text
.
├── App.js                 # App entry, navigation state, and data coordination
├── app.json               # Expo application configuration
├── eas.json               # EAS build and submit profiles
├── index.js               # React Native/Expo root registration
├── assets/                # Icons, splash assets, and company logo
├── src/
│   ├── calc.js            # Formatting and quote calculations
│   ├── dialog.js          # Shared dialogs and action sheets
│   ├── excel.js           # Excel workbook generation
│   ├── exporter.js        # PDF printing, sharing, and saving
│   ├── fonts.js           # Embedded document fonts
│   ├── logo.js            # Embedded company logo
│   ├── screens.js         # History, editor, settings, and preview screens
│   ├── storage.js         # Local persistence and data models
│   ├── template.js        # Branded paginated PDF/print HTML
│   ├── theme.js           # Light and dark design tokens
│   └── ui.js              # Shared reusable interface components
└── android/               # Generated native Android project
```

## Building with EAS

The project includes EAS build profiles for development, preview, and production builds.

Check build configuration:

```bash
npx eas-cli@latest build:configure
```

Create an internal preview build:

```bash
npx eas-cli@latest build --platform android --profile preview
```

Create a production build:

```bash
npx eas-cli@latest build --platform android --profile production
```

The Expo EAS project ID is configured in `app.json`.

## Storage

Quotes and application settings are stored locally with `@react-native-async-storage/async-storage`. Saved data remains on the device, but it is not automatically synchronized or backed up to a cloud service.

## Configuration

Business details and quote defaults can be changed from the app's **Settings** screen:

- Business name and address
- Phone number and email address
- Currency
- Tax rate
- Default transport amount behavior
- BOQ numbering prefix and next number
- Accent and application theme

## Android App

https://github.com/Calvin-Rondozai/Crestgate-BOQ-Mobile-App/releases/download/v1.1.0/Crestgate-BOQ.apk

## License

This project is licensed under the [Apache License 2.0](LICENSE).
