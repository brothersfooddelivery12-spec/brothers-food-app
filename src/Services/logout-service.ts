import { useAuthStore } from "@/Stores/auth-store"
import { unregisterFCMDevice } from "./fcm-service"

export const logoutUser = async (): Promise<void> => {
    try {
        try {
            await unregisterFCMDevice()
        } catch (error) {
            console.log("[FCM] Logout cleanup failed:", error)
        }

        await useAuthStore.getState().logout()
    } catch (error) {
        console.log("[Logout] Logout failed:", error)
        throw error
    }
}