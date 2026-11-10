# [F-056] «Экспорт и сохранение графической сметы в фотогалерею устройства» (Native Media Library Direct Photo Album Save & Permission Guard)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.2 (Max Messenger PNG Client Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md)

---

## Intent
Enables confectioners to save the rendered high-resolution quote PNG card in 1 tap directly to their smartphone photo gallery inside a dedicated «💾 Смета сохранена в фотоальбом «BakeCost» album for archival records, social media stories, or desktop forwarding, while adhering to modern Android/iOS scoped storage security permissions.

---

## Flow

**Trigger:** Baker taps the secondary action button `[ 💾 Сохранить в галерею ]` on [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md).

**Happy Path (Saving to «💾 Смета сохранена в фотоальбом «BakeCost» Album):**
1. **User:** taps `[ 💾 Сохранить в галерею ]`.
2. **System:** checks native media permissions via `expo-media-library` (`MediaLibrary.getPermissionsAsync()`).
3. **System:** if permission is ungranted, requests access using OS system dialog (`MediaLibrary.requestPermissionsAsync()`).
4. **User:** grants access to photos ("Allow" / "Allow Access to All Photos").
5. **System:** compiles the canvas into high-resolution PNG via `captureRef` and stores a temporary file.
6. **System:** creates a permanent media asset in the device media store (`MediaLibrary.createAssetAsync(tmpUri)`).
7. **System:** queries device albums for «💾 Смета сохранена в фотоальбом «BakeCost»; if absent, creates the album (`MediaLibrary.createAlbumAsync('BakeCost', asset, false)`), if present, adds the asset (`MediaLibrary.addAssetsToAlbumAsync([asset], album, false)`).
8. **System:** plays a success haptic pulse `Haptics.notificationAsync(Success)` and surfaces a Toast: *"💾 Quote saved to «💾 Смета сохранена в фотоальбом «BakeCost» album"*.
9. **System:** throttles repeated clicks for 2 seconds (debounce) to avoid duplicate photo saves.

**Error Paths:**
- User denies photo permissions (Permission Denied) → System: presents an explanatory alert: *"Saving quote cards requires photo gallery permission. You can enable it in system settings"* with direct CTA `[ Open Settings ]` (`Linking.openSettings()`).
- Insufficient disk storage space on device → System: catches I/O exception and displays error banner: *"Not enough storage space on device to save image"*.
- MediaStore indexing failure on legacy Android OS → System: attempts secondary save into the public `Downloads` directory and informs the baker.

**Post-conditions:**
- Quote card image is placed in the «💾 Смета сохранена в фотоальбом «BakeCost» album, immediately viewable within the native Gallery / Photos application.

---

## Preconditions
- Screen [quote-preview.tsx](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) is initialized with valid quote content.

---

## Acceptance Criteria
- [ ] **AC-1 (Compliant Permission Requests):** First tap prompts media permissions following Android 13+ Granular Media standards (`READ_MEDIA_IMAGES`) and iOS photo library privacy declarations (`NSPhotoLibraryAddUsageDescription`).
- [ ] **AC-2 (Dedicated «💾 Смета сохранена в фотоальбом «BakeCost» Album Isolation):** All saved quotes are categorized inside a dedicated «💾 Смета сохранена в фотоальбом «BakeCost» photo album, leaving the main camera roll organized.
- [ ] **AC-3 (Duplicate Tap Protection):** Rapid repeat taps do not generate duplicate files (2000 ms debounce).
- [ ] **AC-4 (Permission Denial Handling):** When permission is permanently denied, the app does not crash and provides a direct route to OS settings.
- [ ] **AC-5 (Lossless Asset Quality):** Saved image conforms to lossless PNG format ($\ge 1080 \times 1350$ px, 300 DPI) without JPEG compression artifacts.
- [ ] **AC-6 (Ergonomic Dimensions):** The gallery button provides a minimum touch target of $48 \times 48$ dp.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- Secondary button in bottom bar:
  `flex-1 h-12 bg-neutral-100 dark:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 text-neutral-800 dark:text-neutral-100 rounded-xl flex-row items-center justify-center gap-2 font-semibold border border-neutral-300 dark:border-neutral-700 active:scale-[0.98]`.
  - Icon & text: `[ 💾 Сохранить в галерею ]`.
- Confirmation toast:
  `bg-emerald-800/90 text-white rounded-full px-4 py-2.5 shadow-lg backdrop-blur-md self-center`.

---

## Data Contract

```typescript
export interface SaveToGalleryRequest {
  orderNumber: string;
  canvasRefId: string;
  albumName: string;                  // «💾 Смета сохранена в фотоальбом «BakeCost»
}

export interface SaveToGalleryResult {
  success: boolean;
  assetId?: string;
  albumId?: string;
  localUri?: string;
  permissionStatus: 'granted' | 'denied' | 'undetermined';
  errorMessage?: string;
}
```

---

## Out of Scope
- Direct cloud synchronization to external photo backup services — operations are strictly local on physical device media.
- In-app image cropping or editing tools — assets are stored strictly in standardized 4:5 proportions.

---

## Technical Notes
- On Android 13+ (API 33), deprecated `WRITE_EXTERNAL_STORAGE` permissions are disregarded; creating assets via MediaStore API (`expo-media-library`) requires no dangerous runtime permissions for public photo collections.
- Temporary cached files are cleansed following successful insertion via `FileSystem.deleteAsync`.

---

## Related
- [`[F-014] Dessert Media Gallery & Photo Control`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-014-dessert-media-gallery.md)
- [`[F-054] High-Res On-Device PNG ViewShot Renderer & Max Share Sheet`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-054-quote-viewshot-png-max-share.md)
- [quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
