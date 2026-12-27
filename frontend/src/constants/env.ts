export type DataMode = "web" | "local";

const rawMode = (process.env.EXPO_PUBLIC_DATA_MODE || "web").trim().toLowerCase();
const dataMode: DataMode = rawMode === "local" ? "local" : "web";

export const ENV = {
  dataMode,
  isLocalMode: dataMode === "local",
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "",
} as const;
