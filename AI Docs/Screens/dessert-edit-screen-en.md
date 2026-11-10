# Screen 2.3. Create / Edit Dessert Profile

> **Status:** Approved (UI Specification & Wireframe)  
> **Date:** September 2026  
> **Section:** Screens  
> **Expo Router Route:** `app/(modals)/dessert-edit.tsx` (Fullscreen Modal Window)  
> **URL Parameters:** `?id=[dessert_id]` (editing existing dessert) or parameter-less (creating new dessert)  
> **Purpose:** Presentation passport and catalog profile for finished confectionery items. Manages media assets (high-resolution cake photos), commercial dessert name, product category, customer-facing flavor description for messaging quotes, base pan geometry (diameter, height, portion sizing), food safety tags (allergens), and storage conditions. Provides seamless transition to the costing engine ([Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)).

---

## 1. Concept & Role in User Flow

Screen 2.3 decouples **customer-facing presentation metadata** from complex back-of-house culinary math:
* **Uncluttering the Calculator:** In [Screen 2.2 (Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md), the pastry chef focuses purely on ingredient tare weights, baking shrinkage, labor time, and target profit margins.
* **Screen 2.3 as the "Dessert Passport":** This screen configures what the client sees in messenger quote receipts or digital showcase catalogs: appetizing cutaway photography, poetic layer descriptions, allergen disclaimers, and recommended guest headcount.

```mermaid
flowchart LR
    CAT["[Screen 2.1] Desserts Catalog<br/>(FAB '+' or 'Edit')"] --> EDIT["[Screen 2.3] Dessert Profile<br/>(Photo, name, taste copy, allergens)"]
    EDIT -->|"[⚙️ Configure Costing ➔]"| CALC["[Screen 2.2] Costing Calculator<br/>(Sub-recipes, gram weights, markup)"]
    CALC -->|"[Done / Save]"| EDIT
    EDIT -->|"[Save Dessert]"| CAT
    EDIT -.->|Auto-Populates| QUOTE["[Screen 5.2] Max / WhatsApp Quote<br/>(Client card with photo & flavor text)"]
```

---

## 2. Kitchen UI Ergonomics in Dessert Profile

1. **Multi-Photo Dessert Gallery (3–5 Photos):** Supports 1 to 5 high-resolution photos (overall presentation, layer cutaway, packaging box). The primary image is badged `⭐ Cover Photo`. Bakers can reorder shots and assign cover status with a single tap.
2. **Interactive Save Confirmation Prompt:** When saving a newly created dessert profile, the system presents an intuitive fork prompt: *«Dessert saved! Proceed to assemble sub-recipe batches and calculate prime cost now?»* ➔ `[ Yes, Costing Calculator ➔ ]` (routes to [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md)) or `[ Later, Return to Catalog ]` (routes to [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md)).
3. **Hybrid Flavor Profile Copy (Auto-Compose + Manual Editing + Smart Tags):**
   * `[ ✨ Generate Description from Sub-Recipes ]` button concatenates mapped batch names in 1 tap.
   * Freeform TextArea supports manual tweaking and hands-free voice dictation (`🎙`).
   * Quick culinary keyword suggestion chips (`[ + Moist Sponge ]`, `[ + Silky Cream ]`, `[ + Crunchy Layer ]`, `[ + Berry Zing ]`) speed up drafting mouth-watering customer copy.
4. **Instant Allergen Safety Pills:** Single-tap chips for marking tree nuts, lactose, gluten, or eggs, establishing critical customer safety and legal clarity.

---

## 3. ASCII Interface Wireframe

```
┌──────────────────────────────────────────────────┐
│ [ Cancel ]           New Dessert          [ Save ]│
├──────────────────────────────────────────────────┤
│ 📷 DESSERT PHOTO GALLERY (3–5 Photos)            │
│                                                  │
│ ┌──────────────┐ ┌──────────────┐ ┌────────────┐ │
│ │ ⭐ Cover     │ │ 📷 Cutaway   │ │ ➕ Add     │ │
│ │ [Replace]  ✕ │ │ [Make ⭐]  ✕ │ │ (Up to 5)  │ │
│ └──────────────┘ └──────────────┘ └────────────┘ │
│ Primary cover photo is showcased in catalog/quote│
│                                                  │
│ Dessert Title *                                  │
│ [ 🎂 «Snickers Caramel Cake»                    ]│
│                                                  │
│ Category:                                        │
│ [ [Cakes] ] [ Bento ] [ Cupcakes ] [ Cheesecake ]➔│
├──────────────────────────────────────────────────┤
│ 🍓 FLAVOR PROFILE & TASTE COPY FOR QUOTE  [ 🎙 ] │
│ ┌──────────────────────────────────────────────┐ │
│ │ Chocolate chiffon sponge, silky peanut      │ │
│ │ cream cheese frosting, handcrafted salted    │ │
│ │ caramel, and roasted crunchy peanuts.        │ │
│ └──────────────────────────────────────────────┘ │
│ [ ✨ Generate Description from Sub-Recipes ]    │
│ Suggestions: [ + Moist ] [ + Silky ] [ + Crunch ]│
├──────────────────────────────────────────────────┤
│ 📐 BASE PAN GEOMETRY & SERVING SIZE              │
│ Pan: [ ⚪ Round d=18 cm ▾ ]    Height: [ 10cm ▾ ] │
│ Base Weight: [ - 100g ] [ 2.20 kg ✏️ ] [ + 100g ] │
│ Portions: [ 8–10 guests ▾ ]   Min Order: 1.5 kg  │
├──────────────────────────────────────────────────┤
│ ⚠️ ALLERGEN WARNING TAGS (Included in Quote)     │
│ [ [🥜 Tree Nuts] ] [ [🌾 Gluten] ] [ [🥛 Dairy] ]│
│ [ [🥚 Eggs]      ] [ 🍓 Berries  ] [ 🌱 Vegan ]  │
├──────────────────────────────────────────────────┤
│ ❄️ SHELF LIFE & STORAGE TEMPERATURE              │
│ [ [72h at +2...+6°C] ]  [ 48h ]  [ Custom... ]   │
├──────────────────────────────────────────────────┤
│ ══════════════ COSTING ENGINE LINK ═════════════ │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🥣 Production Economics & Costing            │ │
│ │ Prime Cost: 1,840 ₽   •   Selling Price: 3,850 ₽│ │
│ │ Sub-Recipes: 3 batches •  Margin: 48%        │ │
│ │ [ ⚙️ Configure Recipe & Costing (Screen 2.2) ➔ ] │
│ └──────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────┤
│ [ 💾 Save Dessert to Catalog ]                   │
│                                                  │
│ [ 🗄 Move to Archive ]     [ 🗑 Delete Dessert ] │
└──────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────┐
│ ❓ PROMPT DIALOG UPON SAVING NEW DESSERT:        │
│ ┌──────────────────────────────────────────────┐ │
│ │ ✅ Dessert successfully saved!                │ │
│ │ Would you like to assemble batches and       │ │
│ │ calculate prime cost right now?              │ │
│ │                                              │ │
│ │ [ 🥣 Yes, Calculate Prime Cost ➔ ]           │ │
│ │ [ 📋 Later, Return to Catalog ]              │ │
│ └──────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

---

## 4. Block & Field Specification

### 4.1. Header & Navigation
* **`[ Cancel ]`:** Dismisses the modal. If dirty changes exist, triggers confirmation dialog: *«Discard unsaved changes?» [ Cancel ] [ Discard ]*.
* **Title:** `New Dessert` (creation mode) or `Edit Dessert` (editing existing item with `dessert_id`).
* **`[ Save ]`:** Active only when "Dessert Title" has at least 2 characters.
  - **For existing dessert:** commits changes to SQLite and returns to caller screen.
  - **For newly created dessert:** triggers interactive confirmation prompt dialog:
    *«Dessert successfully saved! Would you like to assemble batches and calculate prime cost right now?»*
    - Button `[ 🥣 Yes, Calculate Prime Cost ➔ ]`: opens [Screen 2.2 (Costing Calculator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) with `dessert_id`.
    - Button `[ 📋 Later, Return to Catalog ]`: returns to [Screen 2.1 (Desserts Catalog)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md).

### 4.2. Multi-Photo Gallery (3–5 Photos)
* **Horizontal Photo Cards Carousel:**
  - Supports **1 to 5 high-resolution photographs** (main cake presentation, internal cutaway, gift box packaging).
  - Primary shot is badged **`⭐ Cover Photo`** and rendered in the main catalog card and customer quote cards.
  - Any secondary image can be promoted to cover in 1 tap via `[ Make ⭐ ]`.
  - Individual image removal with `✕`.
  - Add button `[ ➕ Add Photo ]` remains active while gallery contains $<5$ images.
  - Device gallery pick or camera snapshot via `expo-image-picker`.
  - Lossless local compression (JPEG 80%, max 1200 px) stored at `FileSystem.documentDirectory + 'dessert_images/[id]_[index].jpg'`.

### 4.3. Title & Product Categorization
* **Dessert Title Input:** Single-line text input with clear button `✕`. 60-character maximum.
* **Horizontal Category Selector:**
  - Standard options: `[ Cakes ]`, `[ Bento Cakes ]`, `[ Cupcakes ]`, `[ Cheesecakes ]`, `[ Tarts & Pastries ]`, `[ Mousse ]`, `[ Macarons ]`, `[ Marshmallows & Cookies ]`.
  - Single active category per item.

### 4.4. Flavor Profile & Marketing Copy
* **Purpose:** This text is automatically embedded in WhatsApp/Telegram quote cards rendered for clients ([Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-52-screen-max-client-quote-generator)).
* **Hybrid Authoring Flow:**
  1. **Batch Auto-Composition `[ ✨ Generate Description from Sub-Recipes ]`:** Reads mapped batch names (*"Chocolate Chiffon"*, *"Cream Cheese Frosting"*, *"Salted Caramel"*) to synthesize an initial coherent description.
  2. **Freeform Manual Customization:** Freely tweak text or dictate layers hands-free via microphone `🎙`.
  3. **Smart Pastry Suggestion Chips:** Instant keyword pills (`[ + Moist Chiffon Sponge ]`, `[ + Silky Cream Cheese ]`, `[ + Crunchy Praline ]`, `[ + Salted Caramel ]`, `[ + Fresh Berry Zing ]`) insert polished culinary phrasing with one tap.

### 4.5. Base Pan Geometry & Portions
* **Form Type Picker:**
  - `Round (d=16 / 18 / 20 / 22 / 24 cm)`;
  - `Square (16x16 / 18x18 / 20x20 cm)`;
  - `Rectangular (Sheet cakes)`;
  - `Heart / Custom novelty mold`.
* **Standard Reference Weight:**
  - 100g stepper buttons `[ - 100g ]` and `[ + 100g ]`.
  - Tap-to-type NumPad pill `[ 2.20 kg ✏️ ]`.
* **Serving Size:** Estimated guest count (e.g. *«8–10 guests»* at 180–220g per serving).
* **Minimum Order Weight:** Configurable threshold (e.g., *«Min. 1.5 kg»*).

### 4.6. Food Safety & Allergen Indicators
* **Multi-select chip tags:**
  - `🥜 Tree Nuts (peanuts, hazelnuts, almonds, pistachios)`;
  - `🌾 Gluten (wheat flour)`;
  - `🥛 Dairy & Lactose (butter, cream cheese, heavy cream)`;
  - `🥚 Eggs`;
  - `🍓 Berries / Strawberries`;
  - `🍫 Cocoa / Chocolate`;
  - `🌱 Vegan / Eggless`;
  - `🍯 Honey`.
* **Cross-Module Utility:** Automatically warns bakers in Order Details ([Screen 4.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/Readme-en.md#screen-42-order-details--setup-form)) and adds safety tags to client receipts.

### 4.7. Shelf Life & Storage
* Rapid selection chips:
  - `[ 72 hours at +2...+6°C ]` (standard cream cheese cake);
  - `[ 48 hours at +2...+6°C ]` (custard & fresh berry cakes);
  - `[ 120 hours (frozen) ]` (mousse entremets);
  - `[ Custom... ]`.

### 4.8. Costing Engine Bridge Widget
* Summary card docked near bottom:
  - Summarizes current financial metrics: Prime Cost, Selling Price, Margin %, and number of sub-recipe layers.
  - Button `[ ⚙️ Configure Recipe & Costing (Screen 2.2) ➔ ]` navigates directly into the layer costing engine, preserving draft profile state.

### 4.9. Archive & Destructive Actions (Edit Mode Only)
* `[ 🗄 Move to Archive ]`: Hides item from active catalog without breaking past order history.
* `[ 🗑 Delete Dessert ]`: Permanent deletion with safety checks against active unfulfilled orders.

---

## 5. TypeScript Data Model (`DessertProfile`)

```typescript
export type DessertCategory = 
  | 'cakes' 
  | 'bento' 
  | 'cupcakes' 
  | 'cheesecakes' 
  | 'tarts' 
  | 'mousse' 
  | 'macaron' 
  | 'other';

export type CakeFormType = 'round' | 'square' | 'rectangle' | 'heart' | 'custom';

export interface DessertProfile {
  id: string;                          // Dessert UUID
  name: string;                        // "Snickers Caramel Cake"
  category: DessertCategory;           // 'cakes'
  photoUris: string[];                 // Array of local photo paths (1–5 items), photoUris[0] is cover
  descriptionTaste: string;            // Layer description for client quotes
  
  // Geometry & serving dimensions
  formType: CakeFormType;              // 'round'
  panDiameterCm: number;               // 18
  cakeHeightCm: number;                // 10
  standardWeightGrams: number;         // 2200
  portionMin: number;                  // 8
  portionMax: number;                  // 10
  minOrderWeightGrams: number;         // 1500
  
  // Safety & preservation
  allergens: Array<'nuts' | 'gluten' | 'lactose' | 'eggs' | 'berries' | 'cocoa' | 'honey' | 'vegan'>;
  shelfLifeHours: number;              // 72
  storageTempMin: number;              // 2
  storageTempMax: number;              // 6
  
  // Cached economics from Screen 2.2
  cachedPrimeCostRub: number;          // 1840.00
  cachedSellingPriceRub: number;       // 3850.00
  cachedMarginPercent: number;         // 48.0
  subRecipesCount: number;             // 3
  
  // Lifecycle flags
  isArchived: boolean;
  createdAt: string;                   // ISO 8601
  updatedAt: string;
}
```

---

## 6. Inter-Screen Navigation Map

```mermaid
flowchart TD
    EDIT["[2.3] Dessert Profile<br/>(app/(modals)/dessert-edit.tsx)"]
    
    %% Incoming
    S2_1["[2.1] Desserts Catalog<br/>(FAB '+' or 'Edit')"] -->|"?id=..."| EDIT
    S2_2["[2.2] Costing Calculator<br/>(Header Edit Icon)"] --> EDIT
    
    %% Outgoing
    EDIT -->|"[⚙️ Configure Costing ➔]"| S2_2
    EDIT -->|"[Save] New Dessert"| DIALOG{"Prompt Dialog:<br/>Calculate prime cost right now?"}
    DIALOG -->|"Yes, Calculate"| S2_2
    DIALOG -->|"Later, Catalog"| S2_1
    EDIT -->|"[Save] Edit Mode"| S2_1
    EDIT -->|"[Cancel]"| BACK["Return to Calling View"]
    
    %% Peripheral services
    EDIT -.->|Photo capture| PICKER["Expo Image Picker (1-5 photos)"]
    EDIT -.->|🎙 Voice| STT["Expo Speech-to-Text"]
```

---

## 7. Acceptance Criteria (AC)

* **AC-1 (Mandatory Field Validation & Save Fork Dialog):** The `[ Save ]` button remains disabled until dessert title is at least 2 characters long. Saving a new dessert presents an interactive prompt dialog: navigate to [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) to calculate costing, or return to [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md).
* **AC-2 (3–5 Photo Gallery & Primary Cover Assignment):** Supports uploading up to 5 photos (`photoUris`). Each image is compressed (JPEG 80%, max 1200 px). The first item `photoUris[0]` is badged `⭐ Cover Photo` and fed into showcase cards and quotes. Any image can be promoted to cover in 1 tap.
* **AC-3 (Hybrid Flavor Copy with Keyword Suggestions):** Tapping `[ ✨ Generate Description from Sub-Recipes ]` compiles mapped batch names into coherent prose. The field supports manual editing, voice dictation (`🎙`), and quick keyword chips (`+ Moist`, `+ Crunchy`).
* **AC-4 (Seamless Costing Engine Forwarding):** Tapping `[ ⚙️ Configure Recipe & Costing ➔ ]` saves draft profile changes and opens [Screen 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen-en.md) with `dessert_id`.
* **AC-5 (Instant Catalog Refresh):** Saving a profile updates the dessert card in [Screen 2.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/desserts-catalog-screen-en.md) immediately with primary photo, title, category, and allergen badges.
* **AC-6 (Kitchen Ergonomics):** All touch targets (categories, allergen pills, shelf life chips, steppers) meet $\ge 48 \times 48$ dp.

---

## Features

- [`[F-014] Dessert Media Gallery & Cover Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-014-dessert-media-gallery-en.md) — On-device local photo gallery for 1–5 images (cutaway, packaging) with 1-tap cover designation and JPEG compression.
- [`[F-015] Hybrid Flavor Copy & Taste Storyteller`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-015-hybrid-flavor-copy-generator-en.md) — 1-tap flavor text generation from recipe batches with culinary keywords and hands-free voice dictation for client messaging quotes.
- [`[F-016] Pan Geometry, Portion Sizing & Min Order Sizer`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-016-pan-geometry-portion-sizer-en.md) — Baking tin geometry setup (shape, diameter, height), guest portion sizing (180–220g/guest), and minimum order threshold validation.
- [`[F-017] Allergen Safety Tagging & Shelf-Life Manager`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-017-allergen-safety-shelflife-manager-en.md) — 1-tap chips for 8 essential allergens and certified storage conditions (+2...+6°C) for customer safety and legal protection.
- [`[F-018] Dessert Lifecycle, Save Flow & Archive Orchestrator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-018-dessert-lifecycle-save-flow-en.md) — Creation validation, post-save fork prompt ("Costing calculator now or return to catalog"), soft archiving, and active order deletion safeguards.
