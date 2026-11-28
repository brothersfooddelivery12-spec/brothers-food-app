import { getApp } from "@react-native-firebase/app"
import {
    getMessaging,
    setBackgroundMessageHandler,
} from "@react-native-firebase/messaging"

const messaging = getMessaging(getApp())

setBackgroundMessageHandler(messaging, async remoteMessage => {
    console.log("[FCM] Background:", remoteMessage.data)
    console.log("[FCM] Notification:", remoteMessage.notification)

    // Android automatically displays notification payloads
    // when the app is in the background.
})

import "expo-router/entry"

