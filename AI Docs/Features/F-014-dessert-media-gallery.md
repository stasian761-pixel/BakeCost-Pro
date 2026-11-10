# [F-014] «Медиа-галерея и управление обложкой десерта» (Dessert Media Gallery & Cover Manager)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Module:** Dessert Passport ([Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)), Desserts Catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)), Quote Preview Generator ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md))  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Priority:** High (Visual presentation for confectionery sales)

---

## Intent
Provides pastry chefs with an on-device local storage solution for 1 to 5 high-resolution confectionery photographs (presentation view, mouthwatering layer cutaways, branded gift packaging) featuring single-tap cover image designation, automated JPEG compression, and instant offline rendering in catalogs and client messaging quotes without requiring an active internet connection.

---

## Flow

**Trigger:** The pastry chef taps `[ ➕ Добавить фото ]` inside the media gallery on [Screen 2.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md), or taps `[ Сделать ⭐ ]` / delete cross `✕` on an existing photo card.

**Happy Path (Adding and Selecting Cover Photo):**
1. **User:** taps `[ ➕ Добавить фото ]` in the dessert gallery block.
2. **System:** summons a native action sheet offering: `[ 📷 Сделать снимок на камеру ]` or `[ 🖼 Выбрать из галереи ]`.
3. **User:** selects a layer cutaway photograph from the smartphone library.
4. **System:** compresses the image to JPEG at 80% quality with a maximum edge dimension constraint of 1200 px, stores the file in sandboxed local storage at `FileSystem.documentDirectory + 'dessert_photos/'`, and assigns an identifier: `dessert_[id]_[timestamp].jpg`.
5. **System:** if this is the first image attached to the dessert, automatically badges it with `⭐ Cover Photo` (`isCover = 1`).
6. **User:** uploads a second photo (the finished cake inside a gift box) and taps `[ Сделать ⭐ ]` on the second card.
7. **System:** clears cover status from the initial photo, designates the second image as `⭐ Cover Photo`, issues a subtle haptic feedback vibration, and updates the header thumbnail.
8. **User:** taps `[ Сохранить ]`.
9. **System:** persists photo records into SQLite and reflects the new cover across the Desserts Catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)).

**Error Paths:**
- Camera or photo permissions denied → displays permission rationale dialog: *«Для добавления фото десерта приложению нужен доступ к камере или медиатеке»* with a button `[ Open Settings ]`.
- Attempting to add a 6th photo when 5 already exist → `[ ➕ Добавить фото ]` button is hidden/disabled; external intents trigger toast: *«В карточку десерта можно добавить максимум 5 фотографий»*.
- Corrupted file or insufficient disk space → error toast: *«Не удалось сохранить фотографию. Освободите память на устройстве»*, temporary cache is purged.
- Deleting the active `⭐ Cover Photo` → cover status automatically shifts to the first remaining image in the gallery array (index 0); if all photos are removed, the block transitions into empty placeholder state `🎂`.

**Post-conditions:**
- Compressed images persist in app sandboxed storage.
- Records in `dessert_photos` table reflect local file URIs and cover flags.
- The new cover thumbnail displays in the catalog ([Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)) and messenger quote previews ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)).

---

## Preconditions
- Dessert profile initialized with a valid `dessert_id`.
- System permissions granted for `CAMERA` and `READ_MEDIA_IMAGES` / `READ_EXTERNAL_STORAGE`.

---

## Acceptance Criteria
- [ ] `[ ➕ Добавить фото ]` CTA is visible when 0 to 4 photos are attached; automatically hidden when 5 photos are present.
- [ ] Every uploaded image is optimized via `expo-image-manipulator` (JPEG, quality 0.8, max 1200 px edge), resulting in file sizes under 350 KB.
- [ ] Exactly one photo per dessert has `isCover === true`; changing cover takes 1 tap and triggers `selectionAsync()` haptic feedback.
- [ ] Deleting an active cover photo automatically transfers cover status to the next available photo in sequence.
- [ ] Tapping delete cross `✕` prompts a confirmation dialog: *«Delete this photo?»* `[ Отмена ] [ 🗑 Удалить ]`.
- [ ] Tapping photo thumbnails opens a fullscreen lightbox modal viewer with pinch-to-zoom capabilities.
- [ ] When no photos exist, a neutral category icon placeholder (`🎂`, `🧁`, `🍰`) is rendered.
- [ ] Photos reside 100% locally on the device file system without external cloud hosting dependencies.

---

## UI / UX Behavior
Screen: [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)
- Horizontal carousel of $110 \times 110$ dp rounded cards ($12$ dp radius).
- Cover photo card features a 2 dp golden accent border and a `⭐ Cover` pill in the upper-left corner.
- Secondary cards display a translucent `[ Сделать ⭐ ]` CTA along the bottom edge.
- Delete cross `✕` is situated in the top-right corner with a generous $36 \times 36$ dp touch target.
- Add photo button displays a dashed border with `➕ Add (up to 5)` iconography.

---

## Data Contract

```typescript
export interface DessertPhotoItem {
  id: string;                 // Photo record UUID
  dessertId: string;          // Parent dessert UUID
  localUri: string;           // file:///data/user/0/.../dessert_photos/d1_1.jpg
  isCover: boolean;           // true for catalog showcase
  sortOrder: number;          // 0..4
  width: number;              // Pixels (max 1200)
  height: number;
  fileSizeBytes: number;      // Size in bytes (< 350000)
  createdAt: string;          // ISO 8601
}

export interface SaveDessertPhotosRequest {
  dessertId: string;
  photos: Array<{
    localUri: string;
    isCover: boolean;
    sortOrder: number;
  }>;
}

export interface SaveDessertPhotosResponse {
  success: boolean;
  coverPhotoUri: string | null;
  totalPhotosCount: number;
}
```

---

## Out of Scope
- Direct cloud synchronization to external S3/CDN buckets (MVP storage is strictly on-device).
- In-app photo editing tools (filters, vignette, stickers); images are stored as-captured post-compression.

---

## Technical Notes
- File records are saved in SQLite `dessert_photos` table with an `ON DELETE CASCADE` rule ensuring orphaned files are unlinked via `FileSystem.deleteAsync()`.
- Compression runs in a background thread via `expo-image-manipulator` to preserve 60 FPS UI performance.

---

## Related
- [Screen 2.3 Dessert Profile](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)
- [Screen 2.1 Desserts Catalog](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen.md)
- [Screen 5.2 Client Quote](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- [F-003 Dessert Catalog & Margin Monitor](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-003-dessert-catalog-margin-monitor.md)
- [F-018 Dessert Lifecycle & Save Flow](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-018-dessert-lifecycle-save-flow.md)
