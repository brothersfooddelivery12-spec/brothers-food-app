import { ThemeMode } from "@/constant/colors"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { Appearance } from "react-native"
import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

type SystemColorScheme = "light" | "dark"

type ThemeState = {
    themeMode: ThemeMode
    systemColorScheme: SystemColorScheme

    setThemeMode: (mode: ThemeMode) => void
    setSystemColorScheme: (scheme: SystemColorScheme) => void
}

export const useThemeStore = create<ThemeState>()(
    persist(
        set => ({
            themeMode: "system",
            systemColorScheme: Appearance.getColorScheme() === "dark"
                ? "dark"
                : "light",

            setThemeMode: themeMode => set({ themeMode }),

            setSystemColorScheme: systemColorScheme =>
                set({ systemColorScheme })
        }),
        {
            name: "bfd-theme-storage",
            storage: createJSONStorage(() => AsyncStorage),
            partialize: state => ({
                themeMode: state.themeMode
            })
        }
    )
)