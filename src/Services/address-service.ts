import api from "./api-client"

export interface AddressInstructions {
    note: string
    dont_ring_bell: boolean
    call_before_delivery: boolean
    leave_at_gate: boolean
    hand_to_me: boolean
}

export interface UserAddress {
    id: string
    user_id: string

    label: string
    receiver_name: string
    receiver_phone: string

    address_line: string
    landmark: string
    area: string
    city: string
    state: string
    pincode: string

    latitude: number
    longitude: number

    is_default: boolean

    instructions: AddressInstructions | null;

    created_at: string
    updated_at: string
}

export type Address = {
    id: string
    user_id: string
    label: string
    receiver_name: string
    receiver_phone: string
    address_line: string
    landmark: string
    area: string
    city: string
    state: string
    pincode: string
    latitude: number
    longitude: number
    is_default: boolean
    instructions: AddressInstructions | null
}

export type AddAddressRequest = {
    label: string
    receiver_name: string
    receiver_phone: string
    address_line: string
    landmark: string
    area: string
    city: string
    state: string
    pincode: string
    latitude: number
    longitude: number
}

export type UpdateAddressRequest = {
    id: string
    label: string
    receiver_name: string
    receiver_phone: string
    address_line: string
    landmark: string
    area: string
    city: string
    state: string
    pincode: string
    latitude: number
    longitude: number
}

export const getAllAddresses = () => {
    return api.get("/user/me/address")
}

export const addAddress = (req: AddAddressRequest) => {
    return api.post("/user/me/address", req)
}

export const getAddressById = (addressId: string) => {
    return api.get(`/user/me/address/${addressId}`)
}

export const updateAddress = (addressId: string, req: UpdateAddressRequest) => {
    return api.put(`/user/me/address/${addressId}`, req)
}

export const deleteAddress = (addressId: string) => {
    return api.delete(`/user/me/address/${addressId}`)
}

export const setDefaultAddress = (addressId: string) => {
    return api.patch(`/user/me/address/${addressId}/default`)
}

export const setSelectedAddress = (addressId: string) => {
    return api.patch(`/user/me/address/${addressId}/select`)
}

export interface UpdateAddressInstructionsRequest {
    address_id: string
    instructions: AddressInstructions
}

export const updateAddressInstructions = (req: UpdateAddressInstructionsRequest) => {
    return api.put("/user/me/address/instructions", req)
}