import AsyncStorage from "@react-native-async-storage/async-storage"

import {
    getMessaging,
    getToken,
    onTokenRefresh,
    registerDeviceForRemoteMessages,
} from "@react-native-firebase/messaging"

import * as Notifications from "expo-notifications"
import { Platform } from "react-native"

import { notificationAPI } from "./notification-api"
import { createNotificationChannels } from "./notification-channels"

// Storage keys
const FCM_TOKEN_STORAGE_KEY = "@brothers_fcm_token"
const DEVICE_ID_STORAGE_KEY = "@brothers_notification_device_id"

// Listener management
let unsubscribeTokenRefresh: (() => void) | null = null
let initializationPromise: Promise<boolean> | null = null

const getMessagingInstance = () => getMessaging()

type DeviceType = "ANDROID" | "IOS"

const getDeviceType = (): DeviceType | null => {
    if (Platform.OS === "android") return "ANDROID"
    if (Platform.OS === "ios") return "IOS"
    return null
}

// Get stored FCM token
export const getCurrentFCMToken = async (): Promise<string | null> => {
    try {
        return await AsyncStorage.getItem(FCM_TOKEN_STORAGE_KEY)
    } catch (error) {
        console.log("[FCM] Failed to read token:", error)
        return null
    }
}

// Get backend device ID
export const getNotificationDeviceId = async (): Promise<string | null> => {
    try {
        return await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY)
    } catch (error) {
        console.log("[FCM] Failed to read device ID:", error)
        return null
    }
}

// Request notification permission
export const requestFCMPermission = async (): Promise<boolean> => {
    try {
        const current = await Notifications.getPermissionsAsync()

        if (current.granted || current.status === "granted") {
            return true
        }

        const requested = await Notifications.requestPermissionsAsync()

        return requested.granted || requested.status === "granted"
    } catch (error) {
        console.log("[FCM] Permission error:", error)
        return false
    }
}

// Register FCM token with FastAPI
export const registerFCMTokenWithBackend = async (fcmToken: string): Promise<boolean> => {
    try {
        const deviceType = getDeviceType()

        if (!deviceType) {
            console.log("[FCM] Unsupported platform:", Platform.OS)
            return false
        }

        const [storedToken, storedDeviceId] = await Promise.all([
            getCurrentFCMToken(),
            getNotificationDeviceId(),
        ])

        // Skip registration if token is unchanged and backend ID exists
        if (storedToken === fcmToken && storedDeviceId) {
            console.log("[FCM] Token already registered")
            return true
        }

        console.log("[FCM] Registering token with backend")

        const response = await notificationAPI.registerDevice({
            fcm_token: fcmToken,
            device_type: deviceType,
        })

        const deviceData =
            response?.data?.data ??
            response?.data ??
            response

        const deviceId = deviceData?.id ?? deviceData?.device_id

        if (!deviceId) {
            console.log("[FCM] Backend device ID missing:", response)
            return false
        }

        // Save after successful backend registration
        await AsyncStorage.multiSet([
            [FCM_TOKEN_STORAGE_KEY, fcmToken],
            [DEVICE_ID_STORAGE_KEY, String(deviceId)],
        ])

        console.log("[FCM] Token registered successfully")
        console.log("[FCM] Backend device ID:", deviceId)

        return true
    } catch (error: any) {
        console.log(
            "[FCM] Backend registration failed:",
            error?.response?.data || error?.message || error
        )

        return false
    }
}

// Listen for FCM token refresh
export const listenForFCMTokenRefresh = (): void => {
    unsubscribeTokenRefresh?.()

    const messaging = getMessagingInstance()

    unsubscribeTokenRefresh = onTokenRefresh(
        messaging,
        async newToken => {
            console.log("[FCM] Token refreshed")

            const registered = await registerFCMTokenWithBackend(newToken)

            if (!registered) {
                console.log("[FCM] Refreshed token registration failed")
            }
        }
    )
}

// Initialize FCM
const initializeFCMInternal = async (): Promise<boolean> => {
    try {
        if (Platform.OS !== "android" && Platform.OS !== "ios") {
            console.log("[FCM] Unsupported platform:", Platform.OS)
            return false
        }

        // Create Android notification channels
        await createNotificationChannels()

        // Request notification permission
        const permissionGranted = await requestFCMPermission()

        console.log("[FCM] Permission granted:", permissionGranted)

        if (!permissionGranted) {
            console.log("[FCM] Notification permission denied")
            return false
        }

        const messaging = getMessagingInstance()

        // Register iOS device for remote messages
        if (Platform.OS === "ios") {
            await registerDeviceForRemoteMessages(messaging)
        }

        // Attach token refresh listener
        listenForFCMTokenRefresh()

        // Get current native FCM token
        const currentToken = await getToken(messaging)
        console.log("[FCM] Token:", currentToken)

        if (!currentToken) {
            console.log("[FCM] FCM token unavailable")
            cleanupFCMListeners()
            return false
        }

        console.log("[FCM] Current FCM token obtained")

        // Compare and register with backend only if required
        const registered = await registerFCMTokenWithBackend(currentToken)

        if (!registered) {
            console.log("[FCM] Backend registration unsuccessful")
            return false
        }

        console.log("[FCM] Initialization completed successfully")

        return true
    } catch (error) {
        console.log("[FCM] Initialization failed:", error)

        cleanupFCMListeners()

        return false
    }
}

// Prevent simultaneous initialization
export const initializeFCM = (): Promise<boolean> => {
    if (initializationPromise) {
        return initializationPromise
    }

    initializationPromise = initializeFCMInternal().finally(() => {
        initializationPromise = null
    })

    return initializationPromise
}

// Unregister device during logout
export const unregisterFCMDevice = async (): Promise<boolean> => {
    try {
        const deviceId = await getNotificationDeviceId()

        if (deviceId) {
            await notificationAPI.unregisterDevice(deviceId)
        }

        await AsyncStorage.multiRemove([
            FCM_TOKEN_STORAGE_KEY,
            DEVICE_ID_STORAGE_KEY,
        ])

        cleanupFCMListeners()

        console.log("[FCM] Device unregistered successfully")

        return true
    } catch (error: any) {
        console.log(
            "[FCM] Backend unregistration failed:",
            error?.response?.data || error?.message || error
        )

        return false
    }
}

// Remove token refresh listener
export const cleanupFCMListeners = (): void => {
    unsubscribeTokenRefresh?.()
    unsubscribeTokenRefresh = null
}