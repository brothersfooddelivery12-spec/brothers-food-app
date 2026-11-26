import notifee, { AndroidImportance, AndroidVisibility } from "@notifee/react-native";
import type { RemoteMessage } from "@react-native-firebase/messaging";

export const getChannelId = (type?: string): string => {
    switch (type) {
        case "ORDER_ACCEPTED":
        case "ORDER_PREPARING":
        case "ORDER_OUT_FOR_DELIVERY":
        case "ORDER_DELIVERED":
        case "ORDER_REFUNDED":
            return "order_updates";

        case "COUPON_AVAILABLE":
        case "FESTIVAL_OFFER":
        case "NEW_RESTAURANT":
        case "FLASH_SALE":
        case "REWARD_RECEIVED":
            return "promotions";

        case "LOGIN_ACTIVITY":
        case "SECURITY_ALERT":
        case "PASSWORD_CHANGED":
        case "PAYMENT_SUCCESS":
            return "account_alerts";

        case "CHECKOUT_REMINDER":
        case "RATE_ORDER":
        case "REORDER_REMINDER":
        case "FAVORITE_UPDATE":
            return "reminders";

        default:
            return "general";
    }
}

const normalizeNotificationData = (
    data?: { [key: string]: string | object | number | boolean | undefined }
): Record<string, string> => {
    if (!data) return {}

    return Object.entries(data).reduce<Record<string, string>>(
        (result, [key, value]) => {
            if (value !== undefined && value !== null) {
                result[key] =
                    typeof value === "string"
                        ? value
                        : JSON.stringify(value)
            }

            return result
        },
        {}
    )
}

export const displayNotification = async (remoteMessage: RemoteMessage): Promise<void> => {
    try {
        const data = normalizeNotificationData(remoteMessage.data)
        const title = remoteMessage.notification?.title || data.title || "Brothers Food Delivery"
        const body = remoteMessage.notification?.body || data.body || "You have a new notification"
        const type = data.type || "GENERAL"
        const channelId = getChannelId(type)
        const notificationId = remoteMessage.messageId || `notification-${Date.now()}`

        await notifee.displayNotification({
            id: notificationId,

            title,
            body,

            data: {
                ...data,
                type,
            },

            android: {
                channelId,

                importance: AndroidImportance.HIGH,

                visibility: AndroidVisibility.PUBLIC,

                smallIcon: "ic_notification",

                pressAction: {
                    id: "default",
                },
            },

            ios: {
                sound: "default",
            },
        })
    } catch (error) {
        console.log("[Notification] Display error:", error)
    }
}