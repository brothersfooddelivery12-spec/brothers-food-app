import type { NotificationDevicePayload, NotificationPreferences } from "@/types/notification.types"
import api from "./api-client"

export interface Notification {
    id: string
    user_id: string
    title: string
    body: string
    notification_type: string
    entity_type: string | null
    entity_id: string | null
    is_read: boolean
    created_at: string
}

export const notificationAPI = {
    registerDevice: async (payload: NotificationDevicePayload) => {
        const response = await api.post("/notifications/devices", payload)

        return response.data
    },

    unregisterDevice: async (deviceId: string) => {
        const response = await api.delete(`/notifications/devices/${deviceId}`)

        return response.data
    },

    getPreferences: async (): Promise<NotificationPreferences> => {
        const response = await api.get("/notifications/preferences")

        return response.data
    },

    updatePreferences: async (preferences: Partial<NotificationPreferences>) => {
        const response = await api.patch("/notifications/preferences", preferences)

        return response.data
    },

    getNotifications: async (page = 1, limit = 20) => {
        const response = await api.get("/notifications", {
            params: {
                limit,
                offset: (page - 1) * limit,
            },
        })

        return response.data
    },

    markAsRead: async (notificationId: string) => {
        const response = await api.patch(`/notifications/${notificationId}/read`)

        return response.data
    },

    markAllAsRead: async () => {
        const response = await api.patch("/notifications/read-all")

        return response.data
    },

    deleteNotification: async (notificationId: string) => {
        const response = await api.delete(`/notifications/${notificationId}`)

        return response.data
    },

    deleteAllNotifications: async () => {
        const response = await api.delete("/notifications/notifications")

        return response.data
    }
}