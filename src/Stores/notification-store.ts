import { DEFAULT_NOTIFICATION_PREFERENCES } from "@/constant/notification-preferences"
import { notificationAPI } from "@/Services/notification-api"
import type { NotificationPreferenceKey, NotificationPreferences } from "@/types/notification.types"
import { create } from "zustand"

type NotificationStore = {
    preferences: NotificationPreferences
    isLoading: boolean
    isUpdating: boolean
    isInitialized: boolean

    fetchPreferences: () => Promise<void>

    updatePreference: (
        key: NotificationPreferenceKey,
        value: boolean
    ) => Promise<void>

    updateAllPreferences: (
        value: boolean
    ) => Promise<void>

    resetPreferences: () => void
}


export const useNotificationStore = create<NotificationStore>(
    (set, get) => ({

        preferences: DEFAULT_NOTIFICATION_PREFERENCES,

        isLoading: false,

        isUpdating: false,

        isInitialized: false,


        fetchPreferences: async () => {
            try {
                set({ isLoading: true })

                const preferences = await notificationAPI.getPreferences()

                set({
                    preferences: {
                        ...DEFAULT_NOTIFICATION_PREFERENCES,
                        ...preferences
                    },
                    isInitialized: true
                })
            } catch (error) {
                console.log("[NOTIFICATION] Fetch preferences error:", error)
            } finally {
                set({ isLoading: false })
            }
        },

        updatePreference: async (key, value) => {

            const previous = get().preferences

            const updated = {
                ...previous,
                [key]: value
            }

            // Optimistic update
            set({
                preferences: updated,
                isUpdating: true
            })

            try {
                const saved =
                    await notificationAPI.updatePreferences({
                        [key]: value
                    })

                set({
                    preferences: {
                        ...updated,
                        ...saved
                    }
                })

            } catch (error) {

                // Rollback if API fails
                set({
                    preferences: previous
                })

                console.log("[NOTIFICATION] Update error:", error)

                throw error
            } finally {
                set({ isUpdating: false })
            }
        },

        updateAllPreferences: async (value) => {

            const previous = get().preferences

            const updated = Object.fromEntries(
                Object.keys(previous).map(key => [
                    key,
                    value
                ])
            ) as NotificationPreferences

            set({
                preferences: updated,
                isUpdating: true
            })

            try {

                const saved = await notificationAPI.updatePreferences(updated)

                set({
                    preferences: {
                        ...updated,
                        ...saved
                    }
                })
            } catch (error) {
                set({
                    preferences: previous
                })

                throw error
            } finally {
                set({ isUpdating: false })
            }
        },

        resetPreferences: () => {
            set({
                preferences: DEFAULT_NOTIFICATION_PREFERENCES
            })
        }

    })
)