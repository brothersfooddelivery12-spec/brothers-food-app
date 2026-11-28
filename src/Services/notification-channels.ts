import * as Notifications from "expo-notifications"
import { Platform } from "react-native"

export const createNotificationChannels = async (): Promise<void> => {
    if (Platform.OS !== "android") return

    const channels = [
        {
            id: "order_updates",
            name: "Order Updates",
            description: "Order status and delivery notifications",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
        },
        {
            id: "promotions",
            name: "Offers and Promotions",
            description: "Coupons, offers and restaurant updates",
            importance: Notifications.AndroidImportance.DEFAULT,
        },
        {
            id: "account_alerts",
            name: "Account Alerts",
            description: "Security and account notifications",
            importance: Notifications.AndroidImportance.HIGH,
        },
        {
            id: "reminders",
            name: "Reminders",
            description: "Cart and order reminders",
            importance: Notifications.AndroidImportance.DEFAULT,
        },
        {
            id: "general",
            name: "General Notifications",
            description: "Other notifications",
            importance: Notifications.AndroidImportance.DEFAULT,
        },
    ]

    for (const channel of channels) {
        await Notifications.setNotificationChannelAsync(channel.id, {
            name: channel.name,
            description: channel.description,
            importance: channel.importance,
            vibrationPattern: channel.vibrationPattern,
        })
    }
}