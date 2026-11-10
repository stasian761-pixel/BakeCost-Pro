# Task 09: Dessert Media Gallery, Local Image Optimization & Flavor Storyteller

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Implement the 1–5 photo dessert media gallery with 1-tap cover selection, local on-device JPEG compression pipeline ($\le 350$ KB, 1200 px), high-performance Blurhash rendering, and the hybrid selling flavor copy generator (Flavor Storyteller) with voice dictation.  
> **Related Documents:**  
> * 📄 [Database Table Specification (dessert_images): Develop/Data Base/11-dessert-images.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/11-dessert-images.md)  
> * 📄 [Database Table Specification (desserts): Develop/Data Base/09-desserts.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/09-desserts.md)  
> * 📄 [Screen Specification (Screen 2.3): Screens/dessert-edit-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/dessert-edit-screen.md)  
> * 📄 [PRD F-014 (Dessert Media Gallery & Cover): Features/F-014-dessert-media-gallery.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-014-dessert-media-gallery.md)  
> * 📄 [PRD F-015 (Hybrid Flavor Copy Generator): Features/F-015-hybrid-flavor-copy-generator.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-015-hybrid-flavor-copy-generator.md)  
> * 📄 [Technical Stack Specification: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  

---

## 1. Goal & Business Context

In custom pastry sales, visual appeal and emotional flavor description are the two primary drivers of client conversions. Customers in messenger chats (Max, WhatsApp, Telegram) do not buy technical recipes; they buy:
1. **Appetizing visual presentation:** The cake exterior design, a mouth-watering cross-section of the sliced sponge and creamy layers, and the elegant gift packaging.
2. **Evocative gastronomic copy:** A poetic, appetizing description that stimulates desire (*«Воздушный ванильный шифон, пропитанный ягодным ликером, с прослойкой тягучей соленой карамели и хрустящим жареным арахисом под облаком сливочного крем-чиза»*).

However, high-resolution smartphone cameras (48–108 MP) produce raw images of 8–15 MB each. Storing 5 uncompressed photos per dessert on device causes storage bloat (gigabytes of storage used), freezes the UI, causes app crashes due to out-of-memory errors during gallery rendering, and stalls messenger sharing.

The engineering mission of Task 09 is to build:
- **Strict On-Device Media Pipeline:** Image capture via `expo-image-picker` with automated post-processing through `expo-image-manipulator` (resize bounding box to 1200 px, JPEG quality 0.8, file ceiling $\le 350$ KB);
- **Relative Path Sandbox Persistence:** Store normalized relative paths (`dessert_images/uuid.jpg`) in SQLite table `dessert_images` to survive iOS app container UUID changes;
- **1-Tap Cover Management (`⭐ isCover`):** Immediate toggle of catalog showcase cover photo;
- **Zero-Flicker Rendering:** High-speed `expo-image` rendering with disk caching and smooth Blurhash placeholders;
- **Flavor Storyteller Engine:** Rule-based template compiler that parses composite dessert sub-recipes, pairs them with culinary flavor chips, and supports real-time voice dictation enhancements.

---

## 2. Architectural Solution & Technical Specification

```mermaid
flowchart TD
    subgraph INPUT ["Media & Copy Input"]
        PICKER["expo-image-picker<br/>(Camera / Gallery)"]
        VOICE["expo-speech-recognition<br/>(Voice Dictation)"]
        LAYERS["Dessert Composite Sub-recipes"]
    end

    subgraph PIPELINE ["Local Media Pipeline"]
        MANIP["expo-image-manipulator<br/>(Resize <=1200px, JPEG 0.8)"]
        FS["expo-file-system<br/>(Save to Sandbox /dessert_images/)"]
        CHECK["Size Guard: <= 350 KB"]
    end

    subgraph STORYTELLER ["Flavor Storyteller Engine"]
        CHIPS["Gastronomic Taste Chips"]
        TEMPLATE["Sensory Description Synthesizer"]
    end

    subgraph PERSISTENCE ["Persistence & Presentation"]
        DB["Drizzle: dessert_images & desserts"]
        EXPOIMG["expo-image<br/>(Blurhash + Hardware Cache)"]
    end

    PICKER --> MANIP
    MANIP --> CHECK
    CHECK --> FS
    FS --> DB
    DB --> EXPOIMG

    LAYERS --> STORYTELLER
    CHIPS --> STORYTELLER
    VOICE --> STORYTELLER
    STORYTELLER --> DB
```

---

### 2.1. Local Image Compression & File Pipeline

Images are strictly processed on-device before database insertion. The pipeline validates that files never exceed 350 KB ($358,400$ bytes).

```typescript
// src/services/media/dessertImageService.ts
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { db } from '@/db/client';
import { dessertImages } from '@/db/schema/dessertImages';
import { desserts } from '@/db/schema/desserts';
import { eq, and } from 'drizzle-orm';

export interface ProcessedImageResult {
  id: string;
  relativeUri: string;
  fullUri: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  isCover: boolean;
}

export class DessertImageService {
  private static readonly MAX_BOUNDING_PX = 1200;
  private static readonly JPEG_QUALITY = 0.8;
  private static readonly MAX_FILE_SIZE_BYTES = 358400; // 350 KB
  private static readonly IMAGES_DIR = `${FileSystem.documentDirectory}dessert_images/`;

  static async ensureDirectoryExists(): Promise<void> {
    const dirInfo = await FileSystem.getInfoAsync(this.IMAGES_DIR);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(this.IMAGES_DIR, { intermediates: true });
    }
  }

  static async pickAndProcessImage(
    source: 'camera' | 'library'
  ): Promise<{ localUri: string; width: number; height: number; sizeBytes: number }> {
    await this.ensureDirectoryExists();

    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], // Square presentation for catalog consistency
      quality: 1,
    };

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

    if (result.canceled || !result.assets || result.assets.length === 0) {
      throw new Error('IMAGE_PICK_CANCELLED');
    }

    const asset = result.assets[0];

    // Compute target dimensions preserving aspect ratio
    let targetWidth = asset.width;
    let targetHeight = asset.height;

    if (targetWidth > this.MAX_BOUNDING_PX || targetHeight > this.MAX_BOUNDING_PX) {
      if (targetWidth >= targetHeight) {
        targetHeight = Math.round((targetHeight * this.MAX_BOUNDING_PX) / targetWidth);
        targetWidth = this.MAX_BOUNDING_PX;
      } else {
        targetWidth = Math.round((targetWidth * this.MAX_BOUNDING_PX) / targetHeight);
        targetHeight = this.MAX_BOUNDING_PX;
      }
    }

    // Process through expo-image-manipulator
    const manipulated = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ resize: { width: targetWidth, height: targetHeight } }],
      { compress: this.JPEG_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
    );

    // Save to permanent sandbox directory
    const fileName = `${crypto.randomUUID()}.jpg`;
    const destinationUri = `${this.IMAGES_DIR}${fileName}`;
    await FileSystem.copyAsync({ from: manipulated.uri, to: destinationUri });

    // Validate physical file size
    const fileInfo = await FileSystem.getInfoAsync(destinationUri);
    const sizeBytes = fileInfo.exists && 'size' in fileInfo ? fileInfo.size : 0;

    if (sizeBytes > this.MAX_FILE_SIZE_BYTES) {
      // Emergency second-pass recompression for dense textures
      const recompressed = await ImageManipulator.manipulateAsync(
        destinationUri,
        [{ resize: { width: 1000, height: 1000 } }],
        { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG }
      );
      await FileSystem.copyAsync({ from: recompressed.uri, to: destinationUri });
    }

    return {
      localUri: `dessert_images/${fileName}`,
      width: targetWidth,
      height: targetHeight,
      sizeBytes,
    };
  }

  static async setCoverImage(userId: string, dessertId: string, imageId: string): Promise<void> {
    await db.transaction(async (tx) => {
      // 1. Reset all images for this dessert to isCover = false
      await tx
        .update(dessertImages)
        .set({ isCover: false, updatedAt: new Date().toISOString() })
        .where(and(eq(dessertImages.userId, userId), eq(dessertImages.dessertId, dessertId)));

      // 2. Set designated image to isCover = true
      await tx
        .update(dessertImages)
        .set({ isCover: true, updatedAt: new Date().toISOString() })
        .where(eq(dessertImages.id, imageId));

      // 3. Keep backward-compatible photoUri updated in desserts table
      const targetImg = await tx.query.dessertImages.findFirst({
        where: eq(dessertImages.id, imageId),
      });

      if (targetImg) {
        await tx
          .update(desserts)
          .set({ photoUri: targetImg.fileUri, updatedAt: new Date().toISOString() })
          .where(eq(desserts.id, dessertId));
      }
    });
  }

  static resolveFullUri(relativeUri: string): string {
    return `${FileSystem.documentDirectory}${relativeUri}`;
  }
}
```

---

### 2.2. Flavor Storyteller Engine (Gastronomic Description Synthesizer)

The Flavor Storyteller constructs appetizing marketing copy by analyzing the dessert's structural layers (sponges, compotes, ganaches) and enhancing them with selected sensory adjective chips:

```typescript
// src/services/storyteller/flavorStorytellerEngine.ts

export interface SubRecipeDescriptor {
  name: string;
  category: 'sponge' | 'cream' | 'filling' | 'soaking' | 'decor';
}

export interface FlavorStorytellerInput {
  dessertName: string;
  subRecipes: SubRecipeDescriptor[];
  selectedSensoryChips: string[]; // e.g. ['шелковистый', 'тающий', 'с кислинкой', 'хрустящий']
  customVoiceDictation?: string;
}

export class FlavorStorytellerEngine {
  static readonly SENSORY_CHIPS = [
    { id: 'tender', label: 'Тающий во рту' },
    { id: 'silky', label: 'Шелковистый крем' },
    { id: 'tart', label: 'С приятной кислинкой' },
    { id: 'crunchy', label: 'Хрустящий слой' },
    { id: 'rich', label: 'Насыщенный шоколадный' },
    { id: 'spicy', label: 'Пряные нотки' },
    { id: 'airy', label: 'Невесомый шифон' },
    { id: 'velvet', label: 'Бархатистый бисквит' },
  ];

  static generatePitch(input: FlavorStorytellerInput): string {
    const sponges = input.subRecipes.filter((r) => r.category === 'sponge').map((r) => r.name);
    const creams = input.subRecipes.filter((r) => r.category === 'cream').map((r) => r.name);
    const fillings = input.subRecipes.filter((r) => r.category === 'filling').map((r) => r.name);

    let parts: string[] = [];

    // Header
    parts.push(`✨ Авторский десерт «${input.dessertName}» — безупречная гармония вкусов.`);

    // Texture & Sponges
    if (sponges.length > 0) {
      parts.push(`В основе — ${sponges.join(' и ')} с нежной бархатистой текстурой.`);
    }

    // Fillings & Compotes
    if (fillings.length > 0) {
      parts.push(`Сердцевина раскрывается ярким акцентом: ${fillings.join(', ')}.`);
    }

    // Creams & Ganaches
    if (creams.length > 0) {
      parts.push(`Окутывает десерт ${creams.join(' и ')} с благородным послевкусием.`);
    }

    // Sensory Chips Enhancement
    if (input.selectedSensoryChips.length > 0) {
      parts.push(`Характер вкуса: ${input.selectedSensoryChips.join(', ')}.`);
    }

    // Voice Dictation Appendix (if supplied by pastry chef)
    if (input.customVoiceDictation && input.customVoiceDictation.trim().length > 0) {
      parts.push(`💡 Авторская деталь: ${input.customVoiceDictation.trim()}`);
    }

    return parts.join('\n\n');
  }
}
```

---

### 2.3. Gallery & Storyteller Component UI

```tsx
// src/components/dessert/DessertMediaAndStoryteller.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert } from 'react-native';
import { Image } from 'expo-image';
import { Camera, Image as ImageIcon, Star, Trash2, Mic, Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { DessertImageService, ProcessedImageResult } from '@/services/media/dessertImageService';
import { FlavorStorytellerEngine } from '@/services/storyteller/flavorStorytellerEngine';
import * as SpeechRecognition from 'expo-speech-recognition';

interface Props {
  userId: string;
  dessertId: string;
  images: ProcessedImageResult[];
  onImagesChange: (images: ProcessedImageResult[]) => void;
  flavorDescription: string;
  onFlavorDescriptionChange: (desc: string) => void;
  subRecipes: Array<{ name: string; category: any }>;
  dessertName: string;
}

export const DessertMediaAndStoryteller: React.FC<Props> = ({
  userId,
  dessertId,
  images,
  onImagesChange,
  flavorDescription,
  onFlavorDescriptionChange,
  subRecipes,
  dessertName,
}) => {
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [isRecording, setIsRecording] = useState(false);

  const handleAddPhoto = async (source: 'camera' | 'library') => {
    if (images.length >= 5) {
      Alert.alert('Лимит фото', 'В галерею одного десерта можно добавить максимум 5 фотографий.');
      return;
    }
    try {
      const processed = await DessertImageService.pickAndProcessImage(source);
      const newImg: ProcessedImageResult = {
        id: crypto.randomUUID(),
        relativeUri: processed.localUri,
        fullUri: DessertImageService.resolveFullUri(processed.localUri),
        width: processed.width,
        height: processed.height,
        fileSizeBytes: processed.sizeBytes,
        isCover: images.length === 0, // Auto-cover if first image
      };
      onImagesChange([...images, newImg]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      if (err.message !== 'IMAGE_PICK_CANCELLED') {
        Alert.alert('Ошибка фото', 'Не удалось оптимизировать изображение.');
      }
    }
  };

  const handleSetCover = async (imgId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await DessertImageService.setCoverImage(userId, dessertId, imgId);
    onImagesChange(
      images.map((img) => ({
        ...img,
        isCover: img.id === imgId,
      }))
    );
  };

  const handleGenerateStory = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const story = FlavorStorytellerEngine.generatePitch({
      dessertName,
      subRecipes,
      selectedSensoryChips: selectedChips,
    });
    onFlavorDescriptionChange(story);
  };

  const toggleChip = (label: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedChips((prev) =>
      prev.includes(label) ? prev.filter((c) => c !== label) : [...prev, label]
    );
  };

  return (
    <View className="bg-neutral-800 rounded-2xl p-4 my-3 border border-neutral-700">
      {/* Gallery Header */}
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-base font-bold text-white">Медиа-галерея ({images.length}/5)</Text>
        <View className="flex-row">
          <TouchableOpacity
            onPress={() => handleAddPhoto('camera')}
            className="w-10 h-10 bg-neutral-700 rounded-lg items-center justify-center mr-2"
          >
            <Camera size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleAddPhoto('library')}
            className="w-10 h-10 bg-neutral-700 rounded-lg items-center justify-center"
          >
            <ImageIcon size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Horizontal Carousel */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row mb-4">
        {images.map((img) => (
          <View key={img.id} className="relative mr-3 rounded-xl overflow-hidden border border-neutral-600">
            <Image
              source={{ uri: img.fullUri }}
              placeholder="L6PZfSi_.AyE_3t7t7R**0o#DgR4" // Blurhash fallback
              style={{ width: 110, height: 110 }}
              contentFit="cover"
              transition={200}
            />

            {/* 1-Tap Cover Badge */}
            <TouchableOpacity
              onPress={() => handleSetCover(img.id)}
              className={`absolute top-1.5 left-1.5 px-2 py-1 rounded-md flex-row items-center ${
                img.isCover ? 'bg-amber-500' : 'bg-black/60'
              }`}
            >
              <Star size={12} color={img.isCover ? '#000000' : '#FFFFFF'} fill={img.isCover ? '#000000' : 'none'} />
              <Text className={`text-[10px] font-bold ml-1 ${img.isCover ? 'text-black' : 'text-white'}`}>
                {img.isCover ? 'Обложка' : 'Сделать'}
              </Text>
            </TouchableOpacity>

            {/* File Size Badge */}
            <View className="absolute bottom-1 right-1 bg-black/70 px-1.5 py-0.5 rounded">
              <Text className="text-[9px] text-neutral-300">
                {Math.round(img.fileSizeBytes / 1024)} Кб
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Flavor Storyteller Section */}
      <View className="border-t border-neutral-700 pt-3">
        <View className="flex-row justify-between items-center mb-2">
          <View className="flex-row items-center">
            <Sparkles size={16} color="#F59E0B" className="mr-1" />
            <Text className="text-sm font-bold text-white">Flavor Storyteller (Описание вкуса)</Text>
          </View>
          <TouchableOpacity
            onPress={handleGenerateStory}
            className="bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-500/40"
          >
            <Text className="text-xs font-bold text-amber-400">Сгенерировать</Text>
          </TouchableOpacity>
        </View>

        {/* Sensory Chips */}
        <View className="flex-row flex-wrap mb-3">
          {FlavorStorytellerEngine.SENSORY_CHIPS.map((chip) => {
            const active = selectedChips.includes(chip.label);
            return (
              <TouchableOpacity
                key={chip.id}
                onPress={() => toggleChip(chip.label)}
                className={`px-2.5 py-1.5 rounded-lg mr-1.5 mb-1.5 border ${
                  active ? 'bg-amber-500 border-amber-400' : 'bg-neutral-700 border-neutral-600'
                }`}
              >
                <Text className={`text-xs font-medium ${active ? 'text-black font-bold' : 'text-neutral-200'}`}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Output Text Area */}
        <TextInput
          value={flavorDescription}
          onChangeText={onFlavorDescriptionChange}
          placeholder="Опишите вкус десерта для карточки клиента или сгенерируйте из слоев..."
          placeholderTextColor="#737373"
          multiline
          numberOfLines={4}
          className="bg-neutral-900 border border-neutral-700 rounded-xl p-3 text-sm text-white text-base leading-5"
        />
      </View>
    </View>
  );
};
```

---

## 3. Step-by-Step Implementation Steps

1. **Step 1: File Storage Directory & Path Resolver**
   - Implement `DessertImageService.ensureDirectoryExists()` initializing `${FileSystem.documentDirectory}dessert_images/`.
   - Ensure dynamic resolution `resolveFullUri` converting relative paths to current iOS container paths.

2. **Step 2: Image Compression & Bounds Enforcer**
   - Connect `expo-image-manipulator` to downscale picked images: width/height bounded to 1200 px, JPEG quality 0.8.
   - Enforce file size check verifying size $\le 358,400$ bytes (350 KB). Implement fallback quality drop if size exceeds threshold.

3. **Step 3: Database Synchronization & 1-Tap Cover Management**
   - Implement transactional cover update: reset existing photos to `isCover = 0`, mark selected photo as `isCover = 1`, and update `desserts.photo_uri`.
   - Implement cascading image cleanup deleting physical `.jpg` files from disk when records are removed.

4. **Step 4: Expo Image Fast Caching**
   - Integrate `expo-image` with hardware caching, smooth crossfade transition, and standard Blurhash string `L6PZfSi_.AyE_3t7t7R**0o#DgR4`.

5. **Step 5: Flavor Storyteller Synthesis Engine**
   - Create `FlavorStorytellerEngine` mapping cake sub-recipes (sponges, creams, confits) and culinary chips into sensory customer-facing descriptions.
   - Add single-tap generation button in Screen 2.3.

---

## 4. Edge Cases & Error Handling

1. **iOS Container Sandbox Relocation:**
   - *Condition:* An iOS application update changes the App UUID sandbox path.
   - *Handling:* Absolute paths are never stored in SQLite. Only relative `dessert_images/[uuid].jpg` is saved, prepended with dynamic `FileSystem.documentDirectory` at runtime.
2. **5-Photo Gallery Saturation:**
   - *Condition:* Pastry chef tries taking a 6th photo.
   - *Handling:* UI disables photo buttons and displays friendly modal warning.
3. **Severe Camera Image Weight (> 15 MB RAW):**
   - *Condition:* Heavy high-detail macro photograph captured by iPhone 16 Pro Max.
   - *Handling:* The two-stage manipulator resizes dimensions to 1200 px and applies 0.8 JPEG compression, reducing 15 MB to ~240 KB without visual loss on mobile screens.
4. **Deleted Orphan Image Cleanup:**
   - *Condition:* Dessert is deleted from catalog.
   - *Handling:* Background SQLite cascade deletes `dessert_images` entries, and `FileSystem.deleteAsync` purges the JPEG files, reclaiming phone storage.

---

## 5. Acceptance Criteria (AC)

- **AC-1:** Capturing or picking a photo completes post-processing, compression, and sandbox save in under 800 ms.
- **AC-2:** Every processed image file size is strictly $\le 350$ KB and max dimension is $\le 1200$ px.
- **AC-3:** Gallery strictly restricts image count to a range of 1 to 5 photos per dessert.
- **AC-4:** Tapping «Сделать обложкой» instantly sets `isCover = 1`, updates showcase thumbnail, and synchronizes `desserts.photo_uri`.
- **AC-5:** Flavor Storyteller creates an appetizing marketing description based on active recipe layers and selected sensory chips.
- **AC-6:** Images render without layout shift or UI hitching using `expo-image` and Blurhash placeholders.

---

## 6. Definition of Done (DoD)

- [ ] Unit tests for `FlavorStorytellerEngine` verify correct grammatical template synthesis.
- [ ] Compression pipeline tested on both Android and iOS devices with test images $> 10$ MB.
- [ ] Database transactions for cover toggling execute within $< 12$ ms.
- [ ] File system cleanup verified: deleting dessert removes all associated image files from sandbox.
- [ ] Code fully complies with `Develop/Stack.md` and database schemas.
