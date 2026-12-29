import api from "./api-client"

export type OTPPurpose = "LOGIN" | "VERIFY"

export type SendOtpRequest = {
    phone: string
    purpose: OTPPurpose
}

export type VerifyOtpRequest = {
    phone: string
    otp: string
    role: "USER"
    purpose: OTPPurpose
}

type GoogleSignInRequest = {
    id_token: string,
    role: "USER"
}

export type UserProfile = {
    id: string
    name: string
    email: string
    phone: string | null
    picture_url: string | null
    is_active: boolean
    updated_at: string
    created_at: string
    date_of_birth: string | null
    role: "USER"
    google_id: string | null
}

export type EditUserRequest = {
    name?: string
    email?: string
    phone?: string
    picture_url?: string
    dob?: string | null
}

export const sendOtp = (req: SendOtpRequest) => {
    return api.post("/auth/send-otp", req)
}

export const verifyOtp = (req: VerifyOtpRequest) => {
    return api.post("/auth/verify-otp", req)
}

export const googleSignIn = (req: GoogleSignInRequest) => {
    return api.post('auth/google', req)
}

export const getUserProfile = () => {
    return api.get("/user/me")
}

export const editUserProfile = (req: FormData) => {
    return api.patch("/user/edit-user", req, {
        headers: {
            "Content-Type": "multipart/form-data"
        }
    })
}

export interface Category {
    id: string
    name: string
    restaurant_id: string
    description: string
    is_active: boolean
    created_at: string
    updated_at: string
}

export const getCategories = () => {
    return api.get("/categories")
}

export interface Advertisement {
    id: string
    image_url: string[]
    navigate_url?: string | null
}

export const getAdvertisements = () => {
    return api.get("/advertisements")
}

export interface PopularRestaurant {
    id: string

    name: string
    description: string

    logo_url: string | null
    cover_image_url: string | null

    is_open: boolean

    rating?: string | null
    distance?: number | null
    discount?: string | null
    price_for_two?: number | null

    latitude: number
    longitude: number

    opening_time: string
    closing_time: string

    estimated_time_minutes: number | null
    delivery_fee: string | null
}

export const getPopularRestaurants = () => {
    return api.get("/restaurants/popular")
}

export interface PopularMenuRestaurant {
    id: string
    name: string
    logo_url: string | null
    is_open: boolean
}

export interface PopularMenu {
    id: string

    restaurant: PopularMenuRestaurant

    name: string
    description: string
    image_url: string | null

    category_name: string

    is_available: boolean
    is_veg: boolean

    price: string

    estimated_time_minutes: number

    latitude: number
    longitude: number

    delivery_fee: string
}

export const getPopularMenu = () => {
    return api.get("/menu/popular")
}

export interface NearbyRestaurant {
    id: string

    name: string
    description: string

    latitude: number
    longitude: number

    opening_time: string
    closing_time: string

    logo_url: string
    cover_image_url: string

    is_open: boolean

    rating?: string | null
    distance?: string | null
    discount?: string | null
    price_for_two?: number | null
}

export const getNearbyRestaurants = () => {
    return api.get("/restaurants/nearby")
}

export type OrderPaymentMethod = "COD" | "ONLINE" | "WALLET"

export type CreateOrderItem = {
    menu_id: string
    quantity: number
}

export type CreateOrderRequest = {
    restaurant_id: string
    address_id: string
    items: CreateOrderItem[]
    payment_method: OrderPaymentMethod
    coupon_id?: string | null
    note?: string | null
}

export const createCheckoutOrder = (payload: CreateOrderRequest) => {
    return api.post("/order/create", payload)
}

export type VerifyPaymentRequest = {
    order_id: string
}

export const verifyCashfreePayment = (payload: VerifyPaymentRequest) => {
    return api.post("/payments/verify", payload)
}

export interface RestaurantDetails {
    id: string
    owner_id: string

    name: string
    description: string

    phone: string
    email: string

    address: string
    area: string
    city: string
    state: string
    pincode: string

    latitude: number
    longitude: number

    logo_url: string | null
    cover_image_url: string | null
    gallery: string[] | null

    opening_time: string
    closing_time: string

    average_preparation_time: number

    is_open: boolean
    is_active: boolean
    accepts_cod: boolean

    approval_status: "APPROVED" | "PENDING" | "REJECTED"

    created_at: string
    updated_at: string

    // Add these later if API starts returning them
    rating?: number | string | null
    review_count?: number | null
    distance?: number | null
    price_for_two?: number | null
}

export const getRestaurantById = (restaurantId: string) => {
    return api.get(`/restaurants/${restaurantId}`)
}

export const getRestaurantMenu = async (restaurantId: string) => {
    return api.get(`/menu/restaurant/${restaurantId}`)
}

export type RestaurantCategory = {
    id: string
    restaurant_id: string
    name: string
    description: string
    is_active: boolean
    created_at: string
    updated_at: string
}

export const getRestaurantCategories = async (restaurantId: string) => {
    return api.get(`/categories/restaurant/${restaurantId}`)
}

export const getMenuByCategory = async (categoryId: string) => {
    return api.get(`/menu/${categoryId}`)
}

export interface MenuDetails {
    id: string
    category_id: string
    restaurant: PopularMenuRestaurant
    delivery_fee: string

    name: string
    description: string
    rating: string
    review_count: string
    calories: string

    image_url: string | null

    price: number

    is_available: boolean
    is_vegetarian: boolean

    preparation_time: number
    display_order: number

    created_at: string
    updated_at: string
}

export const getMenuById = (menuId: string) => {
    return api.get(`/menu/${menuId}`)
}

export type CartPreviewItem = {
    menu_id: string
    name: string
    unit_price: string
    quantity: number
    total: string
    is_available: boolean
}

export type CartPreviewAddress = {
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

    created_at: string
    updated_at: string
}

export type CartPreview = {
    restaurant_id: string
    restaurant_name: string
    restaurant_is_open: boolean

    distance: string

    address: CartPreviewAddress | null

    items: CartPreviewItem[]

    subtotal: string
    delivery_fee: string
    taxes: string
    discount: string
    final_total: string
}

export type CartItemRequest = {
    menu_id: string
    quantity: number
}

export type CartPreviewRequest = {
    restaurant_id: string
    address_id?: string | null

    coupon_id?: string | null
    items: CartItemRequest[]
}

export const getCartPreview = (payload: CartPreviewRequest) => {
    return api.post("/cart/preview",payload)
}

export type OrderStatusType =
    | "PENDING_PAYMENT"
    | "PENDING"
    | "CONFIRMED"
    | "PREPARING"
    | "READY_FOR_PICKUP"
    | "RIDER_ASSIGNED"
    | "PICKED_UP"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "CANCELLED_BY_CUSTOMER"
    | "CANCELLED_BY_RESTAURANT"
    | "REJECTED_BY_RESTAURANT"
    | "CANCELLED_TIMEOUT"

export interface OrderPaymentRetry {
    // Add exact fields here once backend sends them
    [key: string]: any
}

export interface OrderListItem {
    id: string
    restaurant_name: string
    restaurant_logo: string | null
    items: {
        name: string
        quantity: number
    }[]
    status: OrderStatusType
    is_active: boolean
    estimated_delivery_at: string | null
    remaining_minutes: number | null
    payment_deadline : number | null
    canpay: boolean
    iscancellable: boolean
}

export type OrderListStatus = "ACTIVE" | "PAST"

export interface GetUserOrdersParams {
    status: OrderListStatus
    offset?: number
    limit?: number
}

export const getUserOrders = ({ status, offset = 0, limit = 10 }: GetUserOrdersParams) => {
    return api.get("/order/me", {
        params: {
            status,
            offset,
            limit
        }
    })
}

export const cancelOrder = (orderId: string) => {
    return api.post(`/order/${orderId}/cancel`)
}

export const retryOrderPayment = (orderId: string) => {
    return api.post("/payments/retry",
        null,
        {
            params: {
                order_id: orderId
            }
        }
    )
}

export const getOrderById = (orderId: string) => {
    return api.get(`/order/${orderId}`)
}

export type Coupon = {
    id: string
    code: string
    title: string
    description: string

    discount_type: "FLAT" | "PERCENTAGE" | "FREE_SHIPPING"
    discount_value: string
    max_discount: string | null
    min_order_amount: string

    audience: string

    purchase_method: "REWARD_POINTS" | "MONEY"

    money_price: string
    points_required: number | null

    valid_from: string
    valid_to: string

    is_active: boolean
}

export const getCoupons = async (skip = 0, limit = 50) => {
    return api.get("/coupons", {
        params: {
            skip,
            limit
        }
    })
}

export const getAvailableCoupons = async () => {
    return api.get("/coupons/available")
}

export interface RewardAccount {
    id: string
    user_id: string
    balance: number
    total_earning: number
    highest_points: number | null
    points_per_amount: number
    amount_unit: number
    created_at: string
    updated_at: string
}

export const getMyRewardAccount = async () => {
    return api.get("/rewards/me")
}

export type RewardTransactionType =
    | "EARN"
    | "COUPON_PURCHASE"
    | "REFUND"
    | "ADJUSTMENT"

export interface RewardTransaction {
    id: string
    user_id: string
    reward_account_id: string
    points: number
    transaction_type: RewardTransactionType
    order_id: string | null
    description: string
    created_at: string
}

export interface RewardTransactionsResponse {
    total: number
    skip: number
    limit: number
    transactions: RewardTransaction[]
}

export interface RewardTransactionParams {
    skip?: number
    limit?: number
    transaction_type?: RewardTransactionType
}

export const getMyRewardTransactions = async (params: RewardTransactionParams = {}) => {
    return api.get("/rewards/transactions",
        {
            params: {
                skip: params.skip ?? 0,
                limit: params.limit ?? 20,
                ...(params.transaction_type && {
                    transaction_type: params.transaction_type
                })
            }
        }
    )
}

export const redeemCoupon = (couponId: string, isWallet: boolean = false) => {
    return api.post(
        `/coupons/${couponId}/redeem`,
        null,
        {
            params: {
                is_wallet: isWallet
            }
        }
    )
}

export type MembershipCode =
    | "BASIC"
    | "BHAICHARA_PLUS"
    | "BHAICHARA_PLUS_VIP"

export type MembershipBenefitCode =
    | "DELIVERY_DISCOUNT"
    | "REWARD_MULTIPLIER"
    | "REDUCED_ADS"
    | "PRIORITY_SUPPORT"
    | "EARLY_COUPON_ACCESS"

export interface MembershipBenefitConfig {
    percentage?: number
    max_discount?: number | null
    minimum_order_amount?: number

    multiplier?: number

    enabled?: boolean
    reduction_percentage?: number
}

export interface MembershipBenefit {
    benefit_code: MembershipBenefitCode
    config: MembershipBenefitConfig
}

export interface MembershipPlan {
    id: string
    code: MembershipCode

    name: string
    description: string

    price: number
    duration_days: number | null

    is_active: boolean
    is_default: boolean

    created_at: string
    updated_at: string

    benefits: MembershipBenefit[]
}

export interface MembershipPlansResponse {
    success: boolean
    message: string
    data: MembershipPlan[]
}

export const getMembershipPlans = async () => {
    return api.get("/memberships/plans")
}

export interface UpgradeMembershipPayload {
    plan_id: string
    payment_method: "ONLINE"
}

export const upgradeMembership = (payload: UpgradeMembershipPayload) => {
    return api.post("/memberships/upgrade", payload)
}

export type MembershipStatus =
    | "ACTIVE"
    | "EXPIRED"
    | "CANCELLED"
    | "PENDING"

export interface MembershipBenefitsSnapshot {
    DELIVERY_DISCOUNT?: {
        percentage?: number
        max_discount?: number | null
        minimum_order_amount?: number
    }

    REWARD_MULTIPLIER?: {
        multiplier?: number
    }

    REDUCED_ADS?: {
        enabled?: boolean
        reduction_percentage?: number
    }

    PRIORITY_SUPPORT?: {
        enabled?: boolean
    }

    EARLY_COUPON_ACCESS?: {
        enabled?: boolean
    }
}

export interface UserMembership {
    id: string
    user_id: string
    plan_id: string

    status: MembershipStatus

    starts_at: string
    expires_at: string | null

    amount_paid: number

    benefits_snapshot: MembershipBenefitsSnapshot

    created_at: string
    updated_at: string
}

export interface MyMembershipResponse {
    plan: MembershipPlan
    membership: UserMembership
}

export const getMyMemberships = async () => {
    return api.get("/memberships/me")
}

export const purchaseRewardPoints = (points: number) => {
    return api.post("/rewards/purchase",
        null,
        {
            params: {
                points
            }
        }
    )
}

export interface RewardConfig {
    points_per_amount: number
    amount_unit: number
    points_purchase: number
    money_price: number
    is_active: boolean
}

export const getRewardsConfig = async () => {
    return api.get('/rewards/config')
}

export interface ReorderRestaurant {
    id: string
    restaurantName: string
    restaurantLogoUrl: string
    deliveryFee: number
    isOpen: boolean
}

export interface ReorderItem {
    id: string
    imageUrl: string
    name: string
    description: string
    price: number
    preparationTime: number
    isAvailable: boolean
    quantity: number
}

export interface PreviewReorderResponse {
    restaurant: ReorderRestaurant
    items: ReorderItem[]
}

export const previewReorder = async (orderId: string) => {
    const response = await api.post(`/cart/${orderId}/preview`)

    return response
}

export interface SearchRestaurant {
    id: string
    restaurantName: string
    restaurantLogoUrl: string
    deliveryFee: number
    isOpen: boolean
}

export interface SearchMenuItem {
    id: string
    imageUrl: string
    name: string
    description: string
    price: number
    preparationTime: number
    isAvailable: boolean
    isVeg: boolean
    rating: number
    isFavourite: boolean
}

export interface SearchMenuResult {
    restaurant: SearchRestaurant
    item: SearchMenuItem
}

export const searchMenuItems = async (
    query: string,
    limit: number = 20,
    offset: number = 0
) => {
    const response = await api.get('/search/menu_item', {
        params: {
            query,
            limit,
            offset
        }
    })

    return response.data
}

export type RestaurantSearchResult = PopularRestaurant

export const SearchRestaurants = async (
    query: string,
    limit: number = 20,
    offset: number = 0
) => {
    const response = await api.get('/search/restaurant', {
        params: {
            query,
            limit,
            offset
        }
    })

    return response.data
}

export interface GlobalSearchRestaurant {
    id: string
    name: string
    description: string
    logo_url: string | null
    cover_image_url: string | null
    is_open: boolean
    rating: string | null
    latitude: number
    longitude: number
    opening_time: string
    closing_time: string
    distance: string | null
    estimated_time_minutes: number | null
    delivery_fee: string | null
}

export interface GlobalSearchMenuRestaurant {
    id: string
    restaurantName: string
    restaurantLogoUrl: string
    deliveryFee: number
    isOpen: boolean
}

export interface GlobalSearchMenuItem {
    id: string
    imageUrl: string
    name: string
    description: string
    price: number
    preparationTime: number
    isAvailable: boolean
    isVeg: boolean
    rating: number
    isFavourite: boolean
}

export interface GlobalSearchMenu {
    restaurant: GlobalSearchMenuRestaurant
    item: GlobalSearchMenuItem
}

export interface GlobalSearchResponse {
    restaurant: GlobalSearchRestaurant[]
    menu: GlobalSearchMenu[]
}

export const Search = async (
    query: string,
    limit: number = 20,
    offset: number = 0
) => {
    const response = await api.get('/search', {
        params: {
            query,
            limit,
            offset
        }
    })

    return response.data
}