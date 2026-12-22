import { useEffect, useState } from "react";
import { BackHandler, type LayoutRectangle, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { GOOGLE_MAPS_API_KEY } from "@/constants/env";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import type { TravelMode } from "@/lib/routeService";
import Brand from "./common/Brand";
import { selectionFeedback, Tap } from "./common/Motion";
import PinBar, { Pin } from "./map/PinBar";
import TravelModes from "./map/TravelModes";
import RouteCard from "./map/RouteCard";

const steps = [
  {
    title: "Set your route",
    body: "Search or drop pins for A and B. Try the arrows above to swap the two stops.",
  },
  {
    title: "Walk or cycle?",
    body: "Try both modes to compare travel times. Your default in Profile stays the same.",
  },
  {
    title: "Compare routes",
    body: "Lower AQI means cleaner air. Tap a route to see its path on the map.",
  },
];

const start = { latitude: 40.75363, longitude: -73.98397 };
const end = { latitude: 40.7429, longitude: -73.98815 };
const examples = [
  {
    name: "Cleanest Route",
    displayAqi: 44,
    distance: 2.1,
    cycle: 9,
    walk: 26,
    path: [
      start,
      { latitude: 40.75462, longitude: -73.98631 },
      { latitude: 40.7446, longitude: -73.99363 },
      end,
    ],
  },
  {
    name: "Fastest Route",
    displayAqi: 61,
    distance: 1.6,
    cycle: 7,
    walk: 20,
    path: [
      start,
      { latitude: 40.7528, longitude: -73.98194 },
      { latitude: 40.74325, longitude: -73.9889 },
      end,
    ],
  },
];

const timing = { duration: 340, easing: Easing.inOut(Easing.cubic) };
const enter = FadeInDown.duration(240)
  .withInitialValues({ translateY: 9 })
  .easing(Easing.out(Easing.cubic));

function CoachMark({
  step,
  target,
  height,
  advance,
  back,
  finish,
  replay,
}: {
  step: number;
  target: LayoutRectangle;
  height: number;
  advance: () => void;
  back: () => void;
  finish: () => void;
  replay: boolean;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const [cardHeight, setCardHeight] = useState(0);
  const below = step === 0;
  const last = step === steps.length - 1;
  // On the last step, reveal the map and both routes together.
  const from = last ? top + 8 + cardHeight : target.y;
  const to = last ? height : target.y + target.height;
  const available = below ? height - bottom - to : target.y - top;
  const y = last ? top + 8 : below ? to + 16 : Math.max(top + 4, from - 36 - cardHeight);
  const shadeTop = useAnimatedStyle(() => ({ height: withTiming(from, timing) }));
  const shadeBottom = useAnimatedStyle(() => ({ top: withTiming(to, timing) }));
  const position = useAnimatedStyle(() => ({ transform: [{ translateY: withTiming(y, timing) }] }));

  return (
    <Animated.View
      pointerEvents="box-none"
      entering={FadeIn.duration(220)}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[styles.shade, { top: 0 }, shadeTop]} />
      <Animated.View style={[styles.shade, { bottom: 0 }, shadeBottom]} />
      <Animated.View
        style={[styles.card, { maxHeight: Math.max(175, available - 28) }, position]}
        onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}
      >
        <View style={[styles.tip, below ? { top: -7, right: 28 } : { bottom: -7, right: 62 }]} />
        <View className="flex-row justify-between items-center mb-3">
          <View className="flex-row gap-1">
            {steps.map((item, i) => (
              <ProgressBar key={item.title} filled={i <= step} />
            ))}
          </View>
          <Text style={styles.counter}>
            Sample trip · {step + 1} / {steps.length}
          </Text>
        </View>
        <ScrollView key={step} style={{ flexShrink: 1 }} contentContainerStyle={{ paddingBottom: 6 }}>
          <Animated.View
            entering={enter}
            accessibilityLiveRegion="polite"
            accessible
            accessibilityLabel={`Sample trip. Step ${step + 1} of ${steps.length}. ${steps[step].title} ${steps[step].body}`}
          >
            <Text style={styles.heading}>{steps[step].title}</Text>
            <Text style={styles.body}>{steps[step].body}</Text>
          </Animated.View>
        </ScrollView>
        <View className="flex-row flex-wrap items-center mt-2">
          {!last && (
            <Tap
              accessibilityRole="button"
              onPress={finish}
              className="justify-center min-h-[46px] pr-3"
            >
              <Text style={styles.skip}>Skip tour</Text>
            </Tap>
          )}
          <View style={{ flex: 1 }} />
          {step > 0 && (
            <Tap
              accessibilityRole="button"
              accessibilityLabel="Previous step"
              onPress={back}
              style={styles.back}
            >
              <Feather name="arrow-left" size={19} color="#111" />
            </Tap>
          )}
          <Tap accessibilityRole="button" onPress={last ? finish : advance} style={styles.next}>
            <Text style={styles.action}>{last ? (replay ? "Done" : "Plan a trip") : "Next"}</Text>
            <Feather name={last && replay ? "check" : "arrow-right"} size={18} color="white" />
          </Tap>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

function ProgressBar({ filled }: { filled: boolean }) {
  const fill = useAnimatedStyle(() => ({ opacity: withTiming(filled ? 1 : 0.14, { duration: 220 }) }));
  return <Animated.View style={[styles.bar, fill]} />;
}

export default function FeatureTour({
  onFinish,
  replay = false,
}: {
  onFinish: () => void;
  replay?: boolean;
}) {
  const { theme: t } = useTheme();
  const { activity } = useAuth();
  const { top, bottom } = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [travelMode, setMode] = useState<TravelMode>(activity === "walker" ? "walking" : "cycling");
  const [reversed, setReversed] = useState(false);
  const origin = reversed ? end : start;
  const destination = reversed ? start : end;
  const [selections, setSelections] = useState({ cycling: 0, walking: 0 });
  const selected = selections[travelMode];
  const [height, setHeight] = useState(0);
  const [targets, setTargets] = useState<LayoutRectangle[]>([]);
  const section = (index: number) => {
    const active = step === index || (step === 2 && index === 1);
    return {
      onLayout: ({ nativeEvent: { layout } }: { nativeEvent: { layout: LayoutRectangle } }) =>
        setTargets((old) => {
          const next = old.slice();
          next[index] = layout;
          return next;
        }),
      accessibilityElementsHidden: !active,
      importantForAccessibility: !active ? ("no-hide-descendants" as const) : ("auto" as const),
      pointerEvents: active ? ("auto" as const) : ("none" as const),
    };
  };

  useEffect(() => {
    const handler = BackHandler.addEventListener("hardwareBackPress", () => {
      if (step > 0) setStep(step - 1);
      else onFinish();
      return true;
    });
    return () => handler.remove();
  }, [step, onFinish]);

  function change(next: number) {
    selectionFeedback();
    setStep(next);
  }
  return (
    <View
      style={{ flex: 1, backgroundColor: t.bg }}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
    >
      <View style={{ paddingTop: top + 12 }} className="px-4 flex-row items-center justify-between pb-3">
        <Brand />
        <Feather name="user" size={22} color={t.text} />
      </View>
      <View {...section(0)} className="px-4 py-2">
        <PinBar
          startPin={origin}
          endPin={destination}
          startLabel={reversed ? "Madison Square Park" : "Bryant Park"}
          endLabel={reversed ? "Bryant Park" : "Madison Square Park"}
          disabled={false}
          selecting={null}
          onSwap={() => setReversed((value) => !value)}
        />
      </View>
      <View
        style={{ flex: 1, overflow: "hidden" }}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {!!GOOGLE_MAPS_API_KEY.trim() && (
          <MapView
            provider={PROVIDER_GOOGLE}
            style={StyleSheet.absoluteFill}
            customMapStyle={t.mapStyle}
            initialRegion={{
              latitude: 40.74865,
              longitude: -73.9875,
              latitudeDelta: 0.021,
              longitudeDelta: 0.018,
            }}
            toolbarEnabled={false}
            scrollEnabled={false}
            zoomEnabled={false}
          >
            <Polyline coordinates={examples[selected].path} strokeWidth={5} strokeColor={t.text} />
            <Marker coordinate={origin} anchor={{ x: 0.5, y: 0.5 }}>
              <Pin start />
            </Marker>
            <Marker coordinate={destination} anchor={{ x: 0.5, y: 0.5 }}>
              <Pin start={false} />
            </Marker>
          </MapView>
        )}
      </View>
      <View
        {...section(1)}
        style={{
          backgroundColor: t.sheetBg,
          paddingHorizontal: 18,
          paddingTop: 8,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
        }}
      >
        <TravelModes travelMode={travelMode} onChange={setMode} />
      </View>
      <View
        {...section(2)}
        style={{
          backgroundColor: t.sheetBg,
          paddingHorizontal: 18,
          paddingTop: 4,
          paddingBottom: bottom + 6,
        }}
      >
        {examples.map((route, i) => {
          const walking = travelMode === "walking";
          return (
            <RouteCard
              key={route.name}
              route={{
                name: route.name,
                displayAqi: route.displayAqi,
                summary: {
                  duration_min: walking ? route.walk : route.cycle,
                  distance_km: route.distance,
                  cigarettes: walking ? 0.01 : 0.003,
                },
              }}
              selected={selected === i}
              onPress={() => {
                if (i !== selected) {
                  selectionFeedback();
                  setSelections((saved) => ({ ...saved, [travelMode]: i }));
                }
              }}
            />
          );
        })}
      </View>
      {height > 0 && targets[step] && (
        <CoachMark
          step={step}
          height={height}
          target={targets[step]}
          replay={replay}
          advance={() => change(step + 1)}
          back={() => change(step - 1)}
          finish={onFinish}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { position: "absolute", left: 0, right: 0, backgroundColor: "rgba(0,0,0,0.68)" },
  card: {
    position: "absolute",
    top: 0,
    width: "89%",
    maxWidth: 420,
    alignSelf: "center",
    borderRadius: 20,
    backgroundColor: "#fff",
    padding: 20,
    boxShadow: "0 8px 40px rgba(0,0,0,0.28)",
  },
  tip: {
    position: "absolute",
    width: 16,
    height: 16,
    backgroundColor: "#fff",
    transform: [{ rotate: "45deg" }],
  },
  counter: { fontSize: 12, fontWeight: "700", color: "#656565", fontVariant: ["tabular-nums"] },
  bar: { width: 22, height: 4, borderRadius: 2, backgroundColor: "#111" },
  heading: { fontSize: 24, letterSpacing: -0.8, fontWeight: "900", color: "#080808" },
  body: { fontSize: 15, lineHeight: 21, marginTop: 7, color: "#444" },
  skip: { fontSize: 14, fontWeight: "600", color: "#555" },
  next: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 20,
    backgroundColor: "#090909",
    borderRadius: 30,
  },
  back: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  action: { fontSize: 15, fontWeight: "700", color: "white" },
});
