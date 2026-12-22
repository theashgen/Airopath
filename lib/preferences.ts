import AsyncStorage from "@react-native-async-storage/async-storage";

const activities = ["cyclist", "walker", "aqi_avoider", "casual"] as const;
export type UserType = (typeof activities)[number];

const activityKey = (id: string) => `@airopath/activity/${id}`;

export async function readActivity(id: string) {
  const saved = await AsyncStorage.getItem(activityKey(id));
  return activities.find((activity) => activity === saved) ?? null;
}

export function saveActivity(id: string, activity: UserType) {
  return AsyncStorage.setItem(activityKey(id), activity);
}
