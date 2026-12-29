import api from "./api-client"

export interface SupportMessageRequest {
    message: string
}

export interface SupportMessageResponse {
    id: string
    message: string
    ai_response: string | null
    status: string
    support_response: string | null
    created_at: string
    resolved_at: string | null
}

export const sendSupportMessage = (request: SupportMessageRequest) => {
    return api.post<SupportMessageResponse>(
        "/support/message",
        request
    )
}

export const getMySupportHistory = () => {
    return api.get<SupportMessageResponse[]>(
        "/support/history/me"
    )
}