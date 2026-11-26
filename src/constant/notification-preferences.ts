import type { NotificationPreferences } from "@/types/notification.types"

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
    // Order Updates
    order_accepted: true,
    preparing: true,
    out_for_delivery: true,
    delivered: true,
    refunds: true,

    // Promotions
    coupons: true,
    festival_offers: false,
    new_restaurants: true,
    flash_sales: true,
    rewards: true,

    // Account Alerts
    login_activity: true,
    security: true,
    password: false,
    payment: true,

    // Reminders
    complete_checkout: true,
    rate_order: true,
    reorder: false,
    favorites: false,

    // Communication
    push_notifications: true,
    sms_messages: false,
    email: true,
    whatsapp: true,
    phone_calls: false
}