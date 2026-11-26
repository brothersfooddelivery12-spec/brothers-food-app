import notifee, { AndroidImportance } from "@notifee/react-native"

export const createNotificationChannels = async () => {
    await notifee.createChannel({
        id: "order_updates",
        name: "Order Updates",
        description: "Order status and delivery notifications",
        importance: AndroidImportance.HIGH,
        sound: "default",
        vibration: true
    })

    await notifee.createChannel({
        id: "promotions",
        name: "Offers and Promotions",
        description: "Coupons, offers and restaurant updates",
        importance: AndroidImportance.DEFAULT,
        sound: "default"
    })

    await notifee.createChannel({
        id: "account_alerts",
        name: "Account Alerts",
        description: "Security and account notifications",
        importance: AndroidImportance.HIGH,
        sound: "default"
    })

    await notifee.createChannel({
        id: "reminders",
        name: "Reminders",
        description: "Cart and order reminders",
        importance: AndroidImportance.DEFAULT
    })

    await notifee.createChannel({
        id: "general",
        name: "General Notifications",
        importance: AndroidImportance.DEFAULT
    })
}