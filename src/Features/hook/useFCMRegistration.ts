import { cleanupFCMListeners, initializeFCM } from "@/Services/fcm-service"
import { useEffect } from "react"

export const useFCMRegistration = (isAuthenticated: boolean) => {
    useEffect(() => {
        if (!isAuthenticated) {
            return
        }

        let isActive = true

        const initialize = async () => {
            const registered = await initializeFCM()

            if (!isActive) return

            if (registered) {
                console.log("[FCM] Registration completed")
            } else {
                console.log("[FCM] Registration unsuccessful")
            }
        }

        initialize()

        return () => {
            isActive = false
            cleanupFCMListeners()
        }
    }, [isAuthenticated])
}