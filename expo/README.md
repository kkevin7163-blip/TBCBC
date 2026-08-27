# 📚 Text Book Centre (TBC) — Mobile & Web App

A modern, role-based bookstore, borrowing library, and literary community ecosystem built with **React Native (Expo SDK 54)**, **Expo Router**, and **TypeScript**.

---

## 🔑 Demo Accounts & Passwords

Use the pre-configured accounts below to test different role dashboards, permissions, and workflows.

> 💡 **Tip:** On the Login screen, tap **"Demo Accounts (tap to fill)"** to automatically populate credentials with a single tap.

| Role | Name | Email | Password | Key Permissions & Features |
| :--- | :--- | :--- | :--- | :--- |
| **👑 Administrator** | Admin User | `admin@tbc.com` | `admin123` | Full system access, user role management, system-wide analytics, PDF reporting |
| **📖 Customer / Member** | Reader | `reader@tbc.com` | `password123` | Browse catalog, buy books, request borrowing (14 days), initiate book swaps, checkout |
| **📖 Customer / Member** | Sarah Wairimu | `sarah@tbc.com` | `password123` | Customer with active orders & borrowing history |
| **🏛️ Head Librarian** | Clara Muthoni | `librarian@tbc.com` | `password123` | Approve/reject borrow requests, manage returned books, direct reader messaging |
| **💼 General Manager** | Marcus Bell | `manager@tbc.com` | `password123` | Operations overview, department performance, literary events & meetups management |
| **💳 Finance Manager** | Elena Rodriguez | `finance@tbc.com` | `password123` | Revenue analytics, payment verification, cash flow, printable PDF financial statements |
| **📦 Inventory Manager** | David Park | `inventory@tbc.com` | `password123` | Real-time stock counts, re-order alerts, catalog management, barcode tracking |
| **🚚 Supplier** | Greenleaf Books Co. | `supplier@tbc.com` | `password123` | View purchase orders from TBC, confirm shipments, supplier receipts |
| **🚚 Supplier** | Bob Supplies | `bob@tbc.com` | `password123` | Secondary supplier account |
| **🚗 Driver / Logistics** | John Driver | `driver@tbc.com` | `password123` | Dispatch orders, delivery route status updates, customer drop-off confirmation |

---

## 🚀 Quick Start Guide

### 1. Prerequisites
Make sure you have the following installed on your machine:
- **Node.js**: v18.x or v20.x ([Download Node.js](https://nodejs.org/))
- **npm** (comes with Node.js) or **bun** / **yarn**

---

### 2. Installation

1. Open your terminal and navigate to the `expo` directory:
   ```bash
   cd expo
   ```

2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
   *(Note: `--legacy-peer-deps` ensures smooth resolution with React 19).*

---

### 3. Running the App

Choose how you would like to run the application:

#### 🌐 Option A: Run on Web (Browser)
Fastest way to test without a mobile device:
```bash
npm run start-web
```
*or:*
```bash
npx expo start --web
```
The app will open automatically in your browser at `http://localhost:8081`.

---

#### 📱 Option B: Run on Your Phone via Expo Go (Live Dev Server)
Instant testing on iOS or Android with live reload:

1. Install **Expo Go** on your device:
   - [Google Play Store (Android)](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - [Apple App Store (iOS)](https://apps.apple.com/app/expo-go/id982105205)
2. Start the dev server:
   ```bash
   npx expo start
   ```
   *(If your computer and phone are on different Wi-Fi networks, run `npx expo start --tunnel`)*
3. **Android:** Scan the QR code using the Expo Go app.
4. **iOS:** Scan the QR code using the default Camera app.

---

#### 📦 Option C: Build a Standalone Android App (.APK) via Cloud
Generate an `.apk` file that installs directly onto your Android phone and runs independently (even when your PC is turned off):

1. Run the EAS build command:
   ```bash
   npx -y eas-cli build -p android --profile preview
   ```
2. Follow the terminal prompts:
   - Log in with your Expo account.
   - Choose **Yes** to generate keystore and create the project.
3. Once completed, scan the output QR code or open the link to download the `.apk`.

---

#### 💻 Option D: Run via USB Cable with ADB (Local Android Build)
If you have Android Studio & Android SDK installed locally:
1. Connect your Android phone via USB with **USB Debugging** enabled.
2. Verify connection:
   ```bash
   adb devices
   ```
3. Run the native build:
   ```bash
   npx expo run:android
   ```

---

## 🛠️ Tech Stack & Key Libraries

- **Framework**: [Expo](https://expo.dev) (SDK 54) + [React Native](https://reactnative.dev)
- **Routing**: [Expo Router](https://docs.dev.expo.dev/router/introduction/) (File-based typed navigation)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand) + [TanStack React Query](https://tanstack.com/query)
- **Icons**: [Lucide React Native](https://lucide.dev) & Expo Vector Icons
- **PDF Generation & Sharing**: `expo-print` & `expo-sharing`
- **Typography & UI**: Custom Emerald & Gold design system with dark/light mode support

---

## ❓ Troubleshooting

### 1. PowerShell Script Execution Error on Windows
If you get `npm : File ... npm.ps1 cannot be loaded because running scripts is disabled on this system`:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```
*Or run:* `npm.cmd install`

### 2. React 19 Peer Dependency Warnings (`ERESOLVE`)
Always run:
```bash
npm install --legacy-peer-deps
```
*(Or ensure `.npmrc` contains `legacy-peer-deps=true`).*

### 3. Tunneling Issues (`@expo/ngrok`)
If `npx expo start --tunnel` fails to start:
```bash
npm install -g @expo/ngrok
```

---

## 📄 License
Text Book Centre (TBC) — Internal & Member Ecosystem.