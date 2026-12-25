# Screenshots

This directory is reserved for real UI screenshots of the Local Services Marketplace app.

## How to capture screenshots

1. Start the backend: `cd backend && npm run dev`
2. Start the mobile app: `cd mobile && npm start`
3. Open the app in an Android emulator or Expo Go on a physical device.
4. Navigate to each screen listed below.
5. Use the emulator's screenshot tool (Ctrl+S in Android Studio) or `adb shell screencap -p /sdcard/screen.png && adb pull /sdcard/screen.png`.
6. Save each screenshot with the filename listed below and place it in this directory.
7. The README.md screenshots section will display them automatically once added.

## Required screenshots

| Filename | Screen | Role |
|---|---|---|
| `auth-register.png` | Registration form | Both |
| `auth-login.png` | Login form | Both |
| `customer-home.png` | Provider search and filter | Customer |
| `customer-provider-profile.png` | Provider detail with categories and rating | Customer |
| `customer-new-request.png` | New service request form | Customer |
| `customer-requests.png` | Request list with statuses | Customer |
| `customer-request-detail.png` | Request detail with status history | Customer |
| `customer-review.png` | Review submission form | Customer |
| `provider-dashboard.png` | Dashboard with request counts | Provider |
| `provider-profile.png` | Profile edit screen | Provider |
| `provider-requests.png` | Incoming request list | Provider |
| `provider-request-detail.png` | Request detail with accept/reject actions | Provider |
