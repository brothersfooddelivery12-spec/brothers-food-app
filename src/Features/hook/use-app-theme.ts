import { getThemeColors } from "@/constant/colors"
import { useThemeStore } from "@/Stores/theme-store"

export const useAppTheme = () => {
    const themeMode = useThemeStore(state => state.themeMode)
    const systemColorScheme = useThemeStore(state => state.systemColorScheme)
    const setThemeMode = useThemeStore(state => state.setThemeMode)

    const isDark = themeMode === "system"
        ? systemColorScheme === "dark"
        : themeMode === "dark"

    const COLORS = getThemeColors(isDark)

    return {
        COLORS,
        themeMode,
        isDark,
        setThemeMode
    }
}