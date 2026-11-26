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

// Get native messaging instance only when needed.
const getMessagingInstance = () => getMessaging()

type DeviceType = "ANDROID" | "IOS"

const getDeviceType = (): DeviceType | null => {
    if (Platform.OS === "android") return "ANDROID"
    if (Platform.OS === "ios") return "IOS"
    return null
}

// Get stored FCM token.
export const getCurrentFCMToken = async (): Promise<string | null> => {
    try {
        return await AsyncStorage.getItem(FCM_TOKEN_STORAGE_KEY)
    } catch (error) {
        console.log("[FCM] Failed to read token:", error)
        return null
    }
}

// Get backend device ID.
export const getNotificationDeviceId = async (): Promise<string | null> => {
    try {
        return await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY)
    } catch (error) {
        console.log("[FCM] Failed to read device ID:", error)
        return null
    }
}

// Request notification permission.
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

// Register actual FCM token with FastAPI backend.
export const registerFCMTokenWithBackend = async (fcmToken: string): Promise<boolean> => {
    try {
        const deviceType = getDeviceType()

        if (!deviceType) {
            console.log("[FCM] Unsupported platform:", Platform.OS)
            return false
        }

        // Check whether this token is already registered.
        const storedValues = await AsyncStorage.multiGet([
            FCM_TOKEN_STORAGE_KEY,
            DEVICE_ID_STORAGE_KEY,
        ])

        const storedToken = storedValues[0][1]
        const storedDeviceId = storedValues[1][1]

        // Skip backend registration if nothing has changed.
        if (storedToken === fcmToken && storedDeviceId) {
            console.log("[FCM] Token already registered. Skipping API call.")
            return true
        }

        console.log("[FCM] New or changed token. Registering with backend.")

        const response = await notificationAPI.registerDevice({
            fcm_token: fcmToken,
            device_type: deviceType,
        })

        const deviceData =
            response?.data?.data ??
            response?.data ??
            response

        const deviceId = deviceData?.id

        if (!deviceId) {
            console.log("[FCM] Backend device ID missing:", response)
            return false
        }

        // Save only after successful backend registration.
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

// Listen for FCM token refresh.
export const listenForFCMTokenRefresh = () => {
    unsubscribeTokenRefresh?.()

    const messaging = getMessagingInstance()

    unsubscribeTokenRefresh = onTokenRefresh(
        messaging,
        async newToken => {
            console.log("[FCM] Token refreshed")

            await registerFCMTokenWithBackend(newToken)
        }
    )

    return unsubscribeTokenRefresh
}

// Initialize FCM.
const initializeFCMInternal = async (): Promise<boolean> => {
    try {
        if (Platform.OS !== "android" && Platform.OS !== "ios") {
            console.log("[FCM] Unsupported platform:", Platform.OS)
            return false
        }

        const messaging = getMessagingInstance()

        // Create Android notification channels.
        await createNotificationChannels()

        // Request notification permission.
        const permissionGranted = await requestFCMPermission()
        console.log("[FCM] Permission Granted:", permissionGranted)

        if (!permissionGranted) {
            console.log("[FCM] Notification permission denied")
            return false
        }

        // iOS requires remote message registration.
        if (Platform.OS === "ios") {
            await registerDeviceForRemoteMessages(messaging)
        }

        // Listen before fetching the current token.
        listenForFCMTokenRefresh()

        // Get the actual FCM registration token.
        const fcmToken = await getToken(messaging)

        console.log("[FCM] Token:", fcmToken)

        if (!fcmToken) {
            console.log("[FCM] FCM token unavailable")
            cleanupFCMListeners()
            return false
        }

        console.log("[FCM] FCM token obtained")

        const registered = await registerFCMTokenWithBackend(fcmToken)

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

// Prevent simultaneous initialization.
export const initializeFCM = (): Promise<boolean> => {
    if (initializationPromise) {
        return initializationPromise
    }

    initializationPromise = initializeFCMInternal().finally(() => {
        initializationPromise = null
    })

    return initializationPromise
}

// Unregister device from backend during logout.
export const unregisterFCMDevice = async (): Promise<boolean> => {
    try {
        const deviceId = await getNotificationDeviceId()

        if (!deviceId) {
            console.log("[FCM] No stored backend device ID")

            await AsyncStorage.removeItem(FCM_TOKEN_STORAGE_KEY)

            cleanupFCMListeners()

            return true
        }

        await notificationAPI.unregisterDevice(deviceId)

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

// Remove token refresh listener.
export const cleanupFCMListeners = () => {
    unsubscribeTokenRefresh?.()

    unsubscribeTokenRefresh = null
}