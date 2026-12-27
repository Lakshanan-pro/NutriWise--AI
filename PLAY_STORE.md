# NutriWise AI on Google Play

The project is a Next.js PWA with server routes. A Trusted Web Activity (TWA) opens the verified HTTPS site in an Android app. Keep the backend deployed. This approach requires connectivity for the current build.

## 1. Prepare the service

- Follow [README.md](README.md) to set up Supabase, providers and deployment. Use a stable production HTTPS domain you control. Keep provider credentials on the server. Test with two accounts, including cross-account isolation and deletion.
- Remove sample records from the default first run or offer an explicit demo. Validate the catalogue, nutrition calculations, professional guidance and allergen safeguards. Test curved and multi-column labels. Add clear notices for missing data, an offline screen and recovery after a network failure.
- Publish an accessible privacy policy and a public web account-deletion request page. Link them from the app and Play Console. State what is sent to speech and AI providers, retention periods, and how users can delete cloud and local records. Avoid sensitive details on lock screens.
- Add square PNG app icons at 192 and 512 px and a maskable icon to public/manifest.webmanifest. Check installation and launch on Android Chrome.

## 2. Package Android

- Choose a permanent application ID, e.g. com.lakshananpro.nutriwise if available. Verify your domain and package before publishing. Use [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) with the Android SDK and JDK. From a separate Android project directory, substitute the actual production host.

```sh
npx @bubblewrap/cli init --manifest=https://YOUR_HOST/manifest.webmanifest
npx @bubblewrap/cli build
```

- Keep signing passwords, keystore, and upload key outside Git. Back up the upload key securely. Verify the generated target SDK against [Play target API rules](https://support.google.com/googleplay/android-developer/answer/11926878). Android 16 (API 36) is the phone app minimum from August 31, 2026.
- Upload the signed Android App Bundle (.aab) to internal testing with Play App Signing. Copy the Play **app signing** certificate SHA-256 fingerprint from App integrity. Use the production package ID and this fingerprint in public/.well-known/assetlinks.json. Redeploy and check the exact HTTPS path returns JSON, HTTP 200 and no redirects. See [Digital Asset Links](https://developer.android.com/training/app-links/configure-assetlinks).
- Install through Play internal testing. Confirm the verified site launches without a browser toolbar. Test login redirects, microphone, photo picker, barcode, push permissions, keyboard, Back navigation, export and deletion. TWA support varies by browser and device.

## 3. Submit

- [Set up Play Console](https://support.google.com/googleplay/android-developer/answer/6112435), pay the one-time US$25 fee and complete identity and applicable device verification.
- Create a Health & Fitness listing with real screenshots, icon, feature graphic and support contact. Complete Data safety, [Health apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291), content rating, audience, ads, app access and account deletion disclosures. Provide working reviewer access. Explain that nutrition estimates are educational and the app is not a medical device and does not diagnose, treat, cure or prevent disease. Advise consulting a healthcare professional.
- For [personal accounts created after November 13, 2023](https://support.google.com/googleplay/android-developer/answer/14151465), conduct a closed test with at least 12 testers continuously opted in for at least 14 days. Gather feedback, fix issues, and apply for production access. After approval submit the release for review.
