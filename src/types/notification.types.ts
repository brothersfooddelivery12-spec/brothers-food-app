export type NotificationCategory =
    | "order_updates"
    | "promotions"
    | "account_alerts"
    | "reminders"
    | "communication"

export type NotificationPreferenceKey =
    | "order_accepted"
    | "preparing"
    | "out_for_delivery"
    | "delivered"
    | "refunds"
    | "coupons"
    | "festival_offers"
    | "new_restaurants"
    | "flash_sales"
    | "rewards"
    | "login_activity"
    | "security"
    | "password"
    | "payment"
    | "complete_checkout"
    | "rate_order"
    | "reorder"
    | "favorites"
    | "push_notifications"
    | "sms_messages"
    | "email"
    | "whatsapp"
    | "phone_calls"

export type NotificationPreferences = Record<
    NotificationPreferenceKey,
    boolean
>

export type NotificationType =
    | "ORDER_ACCEPTED"
    | "ORDER_PREPARING"
    | "ORDER_OUT_FOR_DELIVERY"
    | "ORDER_DELIVERED"
    | "ORDER_REFUNDED"
    | "COUPON_AVAILABLE"
    | "FESTIVAL_OFFER"
    | "NEW_RESTAURANT"
    | "FLASH_SALE"
    | "REWARD_RECEIVED"
    | "LOGIN_ACTIVITY"
    | "SECURITY_ALERT"
    | "PASSWORD_CHANGED"
    | "PAYMENT_SUCCESS"
    | "CHECKOUT_REMINDER"
    | "RATE_ORDER"
    | "REORDER_REMINDER"
    | "FAVORITE_UPDATE"
    | "GENERAL"

export type NotificationPayload = {
    type: NotificationType
    notification_id?: string
    order_id?: string
    restaurant_id?: string
    screen?: string
    [key: string]: string | undefined
}

export type NotificationDevicePayload = {
    fcm_token: string
    device_type: "ANDROID" | "IOS"
}