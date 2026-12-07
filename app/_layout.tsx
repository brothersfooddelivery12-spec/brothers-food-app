import { LoaderProvider } from "@/Features/hook/LoaderProvider"
import { ToastProvider } from "@/Features/hook/ToastContext"
import { useFCMRegistration } from "@/Features/hook/useFCMRegistration"
import { useAuthStore } from "@/Stores/auth-store"

import AppLoader from "@/components/AppLoader"
import NotificationHandler from "@/components/NotificationHandler"
import SessionExpiredModal from "@/components/SessionExpiredModal"
import CustomSplashScreen from "@/components/splash"

import { Stack } from "expo-router"
import * as SplashScreen from "expo-splash-screen"

import { useEffect, useState } from "react"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { KeyboardProvider } from "react-native-keyboard-controller"
import { SafeAreaProvider } from "react-native-safe-area-context"

import ThemeProvider from "@/providers/theme-provider"
import "@/Services/notification-config"
import "../global.css"

SplashScreen.preventAutoHideAsync().catch(() => {})

export default function RootLayout() {
    const [showCustomSplash, setShowCustomSplash] = useState(true)

    // All hooks must be called before any conditional return.
    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    )

    // FCM registration is controlled by authentication state.
    useFCMRegistration(isAuthenticated)

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>

        const initializeApp = async () => {
            try {
                await SplashScreen.hideAsync()
            } catch (error) {
                console.log("[Splash] Hide error:", error)
            }

            timer = setTimeout(() => {
                setShowCustomSplash(false)
            }, 2000)
        }

        initializeApp()

        return () => {
            if (timer) {
                clearTimeout(timer)
            }
        }
    }, [])

    if (showCustomSplash) {
        return <CustomSplashScreen />
    }

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <ThemeProvider>
                <SafeAreaProvider>
                    <KeyboardProvider>
                        <LoaderProvider>
                            <ToastProvider>
                                <AppLoader />

                                <Stack
                                    screenOptions={{
                                        headerShown: false,
                                    }}
                                >
                                    <Stack.Screen
                                        name="add-address"
                                        options={{
                                            presentation: "modal",
                                            animation: "slide_from_bottom",
                                        }}
                                    />
                                </Stack>

                                <NotificationHandler />

                                <SessionExpiredModal />
                            </ToastProvider>
                        </LoaderProvider>
                    </KeyboardProvider>
                </SafeAreaProvider>
            </ThemeProvider>
        </GestureHandlerRootView>
    )
}