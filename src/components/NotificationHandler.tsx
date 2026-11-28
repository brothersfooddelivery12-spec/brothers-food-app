import { displayNotification } from "@/Services/notification-display"
import { handleNotificationNavigation } from "@/Services/notification-navigation"

import {
    getMessaging,
    onMessage,
} from "@react-native-firebase/messaging"

import * as Notifications from "expo-notifications"
import { useRouter } from "expo-router"
import { useEffect } from "react"

export default function NotificationHandler() {
    const router = useRouter()

    useEffect(() => {
        let isMounted = true
        let lastHandledIdentifier: string | null = null

        const messaging = getMessaging()

        /**
         * Handle notification tap
         */
        const handleNotificationResponse = async (response: Notifications.NotificationResponse) => {
            if (!isMounted) return

            const identifier = response.notification.request.identifier

            if (lastHandledIdentifier === identifier) return

            lastHandledIdentifier = identifier

            const data = response.notification.request.content.data

            console.log("[NOTIFICATION] Tapped:", data)

            handleNotificationNavigation(router, data)
        }

        /**
         * Foreground FCM message
         */
        const unsubscribeMessage = onMessage(
            messaging,
            async remoteMessage => {
                if (!isMounted) return

                console.log("[FCM] Foreground:", remoteMessage.data)

                await displayNotification(remoteMessage)
            }
        )

        /**
         * Notification received listener
         */
        const receivedSubscription =
            Notifications.addNotificationReceivedListener(
                notification => {
                    console.log("[NOTIFICATION] Received:", notification.request.content.data)
                }
            )

        /**
         * Notification tapped listener
         */
        const responseSubscription = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse)

        /**
         * App launched from a notification
         */
        const checkInitialNotification = async () => {
            try {
                const response = await Notifications.getLastNotificationResponseAsync()

                if (!isMounted || !response) return

                console.log(
                    "[NOTIFICATION] Initial notification:",
                    response.notification.request.content.data
                )

                await handleNotificationResponse(response)

                await Notifications.clearLastNotificationResponseAsync()
            } catch (error) {
                console.log("[NOTIFICATION] Initial notification error:", error)
            }
        }

        checkInitialNotification()

        return () => {
            isMounted = false

            unsubscribeMessage()

            receivedSubscription.remove()
            responseSubscription.remove()
        }
    }, [router])

    return null
}