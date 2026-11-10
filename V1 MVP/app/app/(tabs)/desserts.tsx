import { KitchenScreen } from '@/ui';
import { withNonBreakingRuble } from '@/utils/currency';
import { useRouter } from 'expo-router';
import { CookingPot, ListFilter, Plus, Search } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

const desserts = [
  {
    id: 'd1',
    name: 'Малиновый шёлк',
    meta: '2,2 кг · Муссовый',
    cost: withNonBreakingRuble('1 380 ₽'),
    price: withNonBreakingRuble('3 500 ₽'),
    margin: '61%',
    toneBg: 'bg-[#E8CBB5]',
  },
  {
    id: 'd2',
    name: 'Медовик с грушей',
    meta: '3 кг · Торт',
    cost: withNonBreakingRuble('1 760 ₽'),
    price: withNonBreakingRuble('4 900 ₽'),
    margin: '64%',
    toneBg: 'bg-[#CAE6CF]',
  },
  {
    id: 'd3',
    name: 'Бенто «Фисташка»',
    meta: '450 г · Бенто',
    cost: withNonBreakingRuble('510 ₽'),
    price: withNonBreakingRuble('1 450 ₽'),
    margin: '65%',
    toneBg: 'bg-[#F0D5C3]',
  },
];

const subRecipes = [
  {
    name: 'Шоколадный бисквит',
    price: withNonBreakingRuble('82 ₽ / 100 г'),
    usedIn: 'Используется в 3 десертах',
  },
  {
    name: 'Карамельный крем',
    price: withNonBreakingRuble('96 ₽ / 100 г'),
    usedIn: 'Используется в 4 десертах',
  },
  {
    name: 'Малиновое конфи',
    price: withNonBreakingRuble('118 ₽ / 100 г'),
    usedIn: 'Используется в 2 десертах',
  },
];

export default function DessertsScreen() {
  const router = useRouter();
  const [segment, setSegment] = useState<'desserts' | 'prep'>('desserts');
  const [activeCategory, setActiveCategory] = useState('Все');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = ['Все', 'Торты', 'Бенто', 'Муссовые'];

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        {/* App Header */}
        <View className="flex-row items-center justify-between pt-2 pb-3">
          <View>
            <Text className="text-xs font-semibold text-[#4E8657]">5 рецептов</Text>
            <Text className="font-display text-2xl font-semibold text-[#34302B]">
              Каталог десертов
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/(tabs)/calculator')}
            className="w-10 h-10 rounded-full bg-[#C4552D] items-center justify-center active:scale-95 shadow-sm"
            accessibilityRole="button"
            accessibilityLabel="Добавить рецепт"
          >
            <Plus size={20} color="#FCFBF9" />
          </Pressable>
        </View>

        {/* Segment Switcher */}
        <View className="flex-row rounded-lg bg-[#EEEAE3] p-1 mt-2 mb-3">
          <Pressable
            onPress={() => setSegment('desserts')}
            className={`flex-1 py-2 rounded-md items-center justify-center ${
              segment === 'desserts' ? 'bg-white shadow-sm' : ''
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                segment === 'desserts' ? 'text-[#34302B]' : 'text-[#7F776E]'
              }`}
            >
              Десерты
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSegment('prep')}
            className={`flex-1 py-2 rounded-md items-center justify-center ${
              segment === 'prep' ? 'bg-white shadow-sm' : ''
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                segment === 'prep' ? 'text-[#34302B]' : 'text-[#7F776E]'
              }`}
            >
              Заготовки
            </Text>
          </Pressable>
        </View>

        {/* Search Bar */}
        <View className="h-11 rounded-lg border border-[rgba(88,80,72,0.14)] bg-white/70 px-3 flex-row items-center">
          <Search size={18} color="#7F776E" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={segment === 'desserts' ? 'Найти рецепт' : 'Найти заготовку'}
            placeholderTextColor="#7F776E"
            className="flex-1 ml-2 text-sm text-[#34302B] font-medium"
          />
          <ListFilter size={18} color="#7F776E" />
        </View>

        {/* Category Chips (Only on desserts tab) */}
        {segment === 'desserts' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3 flex-row pb-1"
          >
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setActiveCategory(cat)}
                  className={`h-8 rounded-full px-3.5 mr-2 items-center justify-center ${
                    isActive ? 'bg-[#C4552D]' : 'border border-[rgba(88,80,72,0.12)] bg-white/70'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-semibold ${
                      isActive ? 'text-[#FCFBF9]' : 'text-[#7F776E]'
                    }`}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Items List */}
        <View className="mt-4 gap-3">
          {segment === 'desserts'
            ? desserts.map((d) => (
                <Pressable
                  key={d.id}
                  onPress={() => router.push('/(tabs)/calculator')}
                  className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-3 flex-row shadow-sm active:scale-[0.99]"
                >
                  <View
                    className={`w-16 h-16 rounded-lg ${d.toneBg} items-center justify-center mr-3`}
                  >
                    <CookingPot size={24} color="#C4552D" />
                  </View>
                  <View className="flex-1 justify-center">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="font-display font-semibold text-sm text-[#34302B] flex-1 mr-2">
                        {d.name}
                      </Text>
                      <Text
                        className="text-xs font-bold text-[#4E8657] shrink-0"
                        style={{ flexShrink: 0 }}
                      >
                        {d.margin}
                      </Text>
                    </View>
                    <Text className="text-xs text-[#7F776E] mt-0.5">{d.meta}</Text>
                    <View className="flex-row gap-4 text-xs mt-2">
                      <Text className="text-xs text-[#34302B] shrink-0" style={{ flexShrink: 0 }}>
                        Себест. <Text className="font-bold">{d.cost}</Text>
                      </Text>
                      <Text className="text-xs text-[#34302B] shrink-0" style={{ flexShrink: 0 }}>
                        Цена <Text className="font-bold">{d.price}</Text>
                      </Text>
                    </View>
                  </View>
                </Pressable>
              ))
            : subRecipes.map((sub) => (
                <Pressable
                  key={sub.name}
                  onPress={() => router.push('/(tabs)/calculator')}
                  className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-4 shadow-sm active:scale-[0.99]"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="font-display font-semibold text-sm text-[#34302B] flex-1 mr-2">
                      {sub.name}
                    </Text>
                    <Text
                      className="text-sm font-bold text-[#34302B] shrink-0"
                      style={{ flexShrink: 0 }}
                    >
                      {sub.price}
                    </Text>
                  </View>
                  <Text className="text-xs text-[#7F776E] mt-2">{sub.usedIn}</Text>
                </Pressable>
              ))}
        </View>
      </ScrollView>
    </KitchenScreen>
  );
}
