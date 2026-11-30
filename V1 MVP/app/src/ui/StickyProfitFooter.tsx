import { KitchenButton } from '@/ui/KitchenButton';
import { formatCurrency } from '@/utils/currency';
import { Check, FileText, Save, Wallet } from 'lucide-react-native';
import type React from 'react';
import { Text, View } from 'react-native';

export interface StickyProfitFooterProps {
  netPocketIncomeRub: number;
  recommendedRetailPriceRub: number;
  onSave: () => void;
  onCreateQuote?: () => void;
  showQuoteButton?: boolean;
  isSaving?: boolean;
  saveLabel?: string;
  quoteLabel?: string;
  testID?: string;
}

export const StickyProfitFooter: React.FC<StickyProfitFooterProps> = ({
  netPocketIncomeRub,
  recommendedRetailPriceRub,
  onSave,
  onCreateQuote,
  showQuoteButton = true,
  isSaving = false,
  saveLabel = 'Сохранить',
  quoteLabel = 'Смета клиенту',
  testID = 'sticky-profit-footer',
}) => {
  const isSavedState = saveLabel.includes('✓') || saveLabel.toLowerCase().includes('сохран');
  const shouldRenderQuote = Boolean(onCreateQuote && showQuoteButton);

  return (
    <View
      testID={testID}
      className="absolute bottom-0 left-0 right-0 z-30 border-t border-[rgba(88,80,72,0.12)] bg-white/95 px-4 pt-3 pb-6 shadow-lg backdrop-blur-xl"
      style={{ zIndex: 30 }}
    >
      <View className="flex-row items-center justify-between mb-2.5 gap-2">
        <View className="flex-1 mr-2">
          <View className="flex-row items-center gap-1.5">
            <Wallet size={16} color="#4E8657" />
            <Text className="text-xs font-bold text-[#4E8657] uppercase tracking-wider font-display">
              В карман (чистая прибыль):
            </Text>
          </View>
          <View className="shrink-0" style={{ flexShrink: 0 }}>
            <Text className="text-[26px] font-black text-[#4E8657] font-display mt-0.5 leading-none">
              {formatCurrency(netPocketIncomeRub, { decimals: 2 })}
            </Text>
          </View>
        </View>

        <View className="items-end shrink-0" style={{ flexShrink: 0 }}>
          <Text className="text-xs text-[#7F776E] font-sans">Итого заказчику:</Text>
          <Text className="text-xl font-bold text-[#34302B] font-display mt-0.5 leading-none">
            {formatCurrency(recommendedRetailPriceRub, { decimals: 0 })}
          </Text>
        </View>
      </View>

      <View className="flex-row gap-2.5">
        <View className={shouldRenderQuote ? 'flex-1' : 'flex-1 w-full'}>
          <KitchenButton
            testID="sticky-footer-save-btn"
            title={saveLabel}
            variant={isSavedState ? 'success' : 'secondary'}
            size="large"
            loading={isSaving}
            icon={
              isSavedState ? (
                <Check color="#FCFBF9" size={18} />
              ) : (
                <Save color="#34302B" size={18} />
              )
            }
            onPress={onSave}
          />
        </View>
        {shouldRenderQuote && (
          <View className="flex-[2]">
            <KitchenButton
              testID="sticky-footer-quote-btn"
              title={quoteLabel}
              variant="primary"
              size="large"
              icon={<FileText color="#FCFBF9" size={18} />}
              onPress={() => onCreateQuote?.()}
            />
          </View>
        )}
      </View>
    </View>
  );
};
