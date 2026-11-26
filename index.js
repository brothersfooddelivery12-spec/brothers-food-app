import notifee, { EventType } from "@notifee/react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import messaging from "@react-native-firebase/messaging"

messaging().setBackgroundMessageHandler(
    async remoteMessage => {
        console.log("[FCM] Background:", remoteMessage.data)
    }
)

notifee.onBackgroundEvent(
    async ({ type, detail }) => {

        if (type === EventType.PRESS) {

            const data = detail.notification?.data

            if (data) {
                await AsyncStorage.setItem(
                    "pending_notification_navigation",
                    JSON.stringify(data)
                )
            }
        }
    }
)

import "expo-router/entry"
