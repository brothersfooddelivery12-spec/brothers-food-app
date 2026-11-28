import type { NotificationPayload } from "@/types/notification.types"
import { useRouter } from "expo-router"

type AppRouter = ReturnType<typeof useRouter>

export const handleNotificationNavigation = (
    router: AppRouter,
    data?: Record<string, unknown>
): void => {
    if (!data?.type) {
        router.push("/notification")
        return
    }

    const payload = data as unknown as NotificationPayload

    switch (payload.type) {
        // Order updates
        case "ORDER_ACCEPTED":
        case "ORDER_PREPARING":
        case "ORDER_OUT_FOR_DELIVERY":
        case "ORDER_DELIVERED":
        case "ORDER_REFUNDED":
            if (payload.order_id) {
                router.push({
                    pathname: "/(tabs)/order",
                    params: {
                        id: payload.order_id,
                    },
                })
            } else {
                router.push("/(tabs)/order")
            }
            break

        // Promotional notifications
        case "COUPON_AVAILABLE":
        case "FESTIVAL_OFFER":
        case "FLASH_SALE":
            router.push("/rewards-coupons")
            break

        // Restaurant updates
        case "NEW_RESTAURANT":
            if (payload.restaurant_id) {
                router.push({
                    pathname: "/restaurant-details",
                    params: {
                        restaurantId: payload.restaurant_id,
                    },
                })
            } else {
                router.push("/(tabs)/home")
            }
            break

        // Rewards
        case "REWARD_RECEIVED":
            router.push("/rewards-coupons")
            break

        // Account notifications
        case "LOGIN_ACTIVITY":
        case "SECURITY_ALERT":
        case "PASSWORD_CHANGED":
            router.push("/profile")
            break

        // Payments
        case "PAYMENT_SUCCESS":
            router.push("/brothers-wallet")
            break

        // Reminders
        case "CHECKOUT_REMINDER":
            router.push("/cart")
            break

        case "RATE_ORDER":
            if (payload.order_id) {
                router.push({
                    pathname: "/food-details",
                    params: {
                        menuId: payload.order_id,
                    },
                })
            } else {
                router.push("/(tabs)/order")
            }
            break

        case "REORDER_REMINDER":
            router.push("/(tabs)/order")
            break

        case "FAVORITE_UPDATE":
            router.push("/(tabs)/favourite")
            break

        default:
            router.push("/notification")
    }
}