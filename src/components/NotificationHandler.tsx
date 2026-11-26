import { displayNotification } from "@/Services/notification-display"
import { handleNotificationNavigation } from "@/Services/notification-navigation"
import notifee, { EventType } from "@notifee/react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { getInitialNotification, getMessaging, onMessage, onNotificationOpenedApp } from "@react-native-firebase/messaging"
import { useRouter } from "expo-router"
import { useEffect } from "react"

const messagingInstance = getMessaging()

export default function NotificationHandler() {
    const router = useRouter()

    useEffect(() => {
        let isMounted = true

        /**
         * Foreground FCM notification
         */
        const unsubscribeMessage = onMessage(
            messagingInstance,
            async remoteMessage => {
                console.log("[FCM] Foreground:", remoteMessage.data)

                await displayNotification(remoteMessage)
            }
        )

        /**
         * App opened from background FCM notification
         */
        const unsubscribeOpened = onNotificationOpenedApp(
            messagingInstance,
            remoteMessage => {
                if (!isMounted) return

                console.log("[FCM] Notification opened:", remoteMessage.data)

                handleNotificationNavigation(
                    router,
                    remoteMessage.data
                )
            }
        )

        /**
         * Foreground Notifee notification press
         */
        const unsubscribeNotifee = notifee.onForegroundEvent(
            ({ type, detail }) => {
                if (type === EventType.PRESS && isMounted) {
                    console.log("[NOTIFICATION] Local notification pressed:", detail.notification?.data)

                    handleNotificationNavigation(
                        router,
                        detail.notification?.data
                    )
                }
            }
        )

        /**
         * App opened from a terminated state
         */
        const checkInitialNotification = async () => {
            try {
                const remoteNotification = await getInitialNotification(messagingInstance)

                if (!isMounted) return

                if (remoteNotification) {
                    console.log("[FCM] Initial notification:", remoteNotification.data)

                    handleNotificationNavigation(
                        router,
                        remoteNotification.data
                    )

                    return
                }

                // Check local Notifee notification
                const localNotification = await notifee.getInitialNotification()

                if (!isMounted && localNotification) return

                if (localNotification) {
                    console.log(
                        "[NOTIFICATION] Initial local notification:",
                        localNotification.notification.data
                    )

                    handleNotificationNavigation(
                        router,
                        localNotification.notification.data
                    )
                }

                const pendingData = await AsyncStorage.getItem("pending_notification_navigation")

                if (pendingData) {
                    await AsyncStorage.removeItem("pending_notification_navigation")

                    handleNotificationNavigation(
                        router,
                        JSON.parse(pendingData)
                    )
                }
            } catch (error) {
                console.log("[NOTIFICATION] Initial notification error:", error)
            }
        }

        checkInitialNotification()

        return () => {
            isMounted = false

            unsubscribeMessage()
            unsubscribeOpened()
            unsubscribeNotifee()
        }
    }, [router])

    return null
}