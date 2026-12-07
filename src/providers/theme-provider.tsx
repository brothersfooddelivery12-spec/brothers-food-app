import { useThemeStore } from "@/Stores/theme-store"
import { useEffect, type ReactNode } from "react"
import { Appearance } from "react-native"

type ThemeProviderProps = {
    children: ReactNode
}

export default function ThemeProvider({ children }: ThemeProviderProps) {
    const setSystemColorScheme = useThemeStore(
        state => state.setSystemColorScheme
    )

    useEffect(() => {
        const currentScheme = Appearance.getColorScheme()

        setSystemColorScheme(
            currentScheme === "dark" ? "dark" : "light"
        )

        const subscription = Appearance.addChangeListener(({ colorScheme }) => {
            setSystemColorScheme(
                colorScheme === "dark" ? "dark" : "light"
            )
        })

        return () => subscription.remove()
    }, [setSystemColorScheme])

    return <>{children}</>
}