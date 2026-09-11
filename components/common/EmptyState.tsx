import { Text, View } from "react-native";

interface Props { startPin: any; endPin: any; }

const steps = ["Tap FROM to set start", "Tap TO to set end", "Tap Analyze to compare"];

export default function EmptyState({ startPin, endPin }: Props) {
  const active = !startPin ? 0 : !endPin ? 1 : 2;

  return (
    <View>
      {steps.map((text, i) => {
        const isActive = i === active;
        return (
          <View
            key={i}
            className="flex-row items-center gap-4 py-[18px] border-b border-sheetBorder dark:border-sheetBorder-dark"
          >
            <View
              className={`w-[30px] h-[30px] rounded-full border-[1.5px] items-center justify-center ${isActive
                  ? "bg-sheetText dark:bg-sheetText-dark border-sheetText dark:border-sheetText-dark"
                  : "bg-sheetBg dark:bg-sheetBg-dark border-sheetBorder dark:border-sheetBorder-dark"
                }`}
            >
              <Text
                className={`text-[13px] font-extrabold ${isActive
                    ? "text-sheetBg dark:text-sheetBg-dark"
                    : "text-sheetTextSub dark:text-sheetTextSub-dark"
                  }`}
              >
                {i + 1}
              </Text>
            </View>
            <Text
              className={`text-base font-bold tracking-[-0.2px] ${isActive
                  ? "text-sheetText dark:text-sheetText-dark"
                  : "text-sheetTextSub dark:text-sheetTextSub-dark"
                }`}
            >
              {text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
