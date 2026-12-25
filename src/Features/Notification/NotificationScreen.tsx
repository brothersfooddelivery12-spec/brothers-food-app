import BackArrowIcon from '@/assets/icon/ArrowLeft.svg'
import BagIcon from '@/assets/icon/CartIcon.svg'
import TrashIcon from '@/assets/icon/DeleteIcon.svg'
import CardIcon from '@/assets/icon/MoneyIcon.svg'
import NotificationIcon from '@/assets/icon/NotificationIcon.svg'
import TagIcon from '@/assets/icon/OfferIcon.svg'
import SettingIcon from '@/assets/icon/SettingIcon.svg'
import CheckIcon from '@/assets/icon/SuccessIcon2.svg'
import { initializeFCM } from '@/Services/fcm-service'
import { hideLoader, showLoader } from '@/Services/loader-service'
import { Notification, notificationAPI } from '@/Services/notification-api'
import { hexToRgba } from '@/utils/hexToRgba'
import * as Notifications from "expo-notifications"
import { router } from "expo-router"
import LottieView from 'lottie-react-native'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, AppState, Linking, ScrollView, SectionList, StatusBar, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native'
import { RefreshControl } from 'react-native-gesture-handler'
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'
import { usePreventDoublePress } from '../hook/usePreventDoublePress'
import AccountActionDialog from '../Profile/Components/AccountActionDialog'
import NotificationCardContent, { NotificationItem } from './Components/NotificationCard'

const NOTIFICATION_CATEGORIES = [
    {
        id: "all",
        title: "All",
        count: 13,
        icon: null
    },
    {
        id: "orders",
        title: "Orders",
        icon: BagIcon
    },
    {
        id: "offers",
        title: "Offers",
        icon: TagIcon
    },
    {
        id: "payments",
        title: "Payments",
        icon: CardIcon
    }
]

const LIMIT = 20

export default function NotificationScreen(){
    const { COLORS, isDark } = useAppTheme()
    const {showToast} = useToast()
    const { width: SCREEN_WIDTH } = useWindowDimensions()
    const preventDoublePress = usePreventDoublePress()
    const [selectedCategory, setSelectedCategory] = useState("all")
    const [permissionGranted, setPermissionGranted] = useState(false)
    const [canAskAgain, setCanAskAgain] = useState(true)
    const [loading, setLoading] = useState(false)

    const [notifications, setNotifications] = useState<Notification[]>([])
    const [skip, setSkip] = useState(0)
    const [unreadCount, setUnreadCount] = useState(0)
    const [hasMore, setHasMore] = useState(true)
    const [actionLoading, setActionLoading] = useState(false)

    const [loadingNotifications, setLoadingNotifications] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [actionDialog, setActionDialog] = useState<{
        visible: boolean
        type: "mark-all-read" | "delete-all-notifications"
    }>({
        visible: false,
        type: "mark-all-read"
    })

    const fetchingRef = useRef(false)

    const checkNotificationPermission = useCallback(async () => {
        try {
            const permission = await Notifications.getPermissionsAsync()

            setPermissionGranted(permission.granted)
            setCanAskAgain(permission.canAskAgain)
        } catch (error) {
            console.log("[Notifications] Permission check failed:", error)
        }
    }, [])

    useEffect(() => {
        checkNotificationPermission()

        const subscription = AppState.addEventListener("change", state => {
            if (state === "active") {
                checkNotificationPermission()
            }
        })

        return () => subscription.remove()
    }, [checkNotificationPermission])

    const openAppSettings = async () => {
        try {
            await Linking.openSettings()
        } catch (error) {
            console.log("[Notifications] Unable to open settings:", error)
        }
    }

    const handleEnableNotifications = async () => {
        try {
            setLoading(true)

            const currentPermission = await Notifications.getPermissionsAsync()

            if (currentPermission.granted) {
                setPermissionGranted(true)
                await initializeFCM()
                return
            }

            // Permission cannot be requested again
            if (!currentPermission.canAskAgain) {
                Alert.alert(
                    "Enable Notifications",
                    "Notification permission is disabled. Please enable notifications from your device settings.",
                    [
                        { text: "Cancel", style: "cancel" },
                        {
                            text: "Open Settings",
                            onPress: openAppSettings
                        }
                    ]
                )
                return
            }

            // Request permission again
            const permission = await Notifications.requestPermissionsAsync()

            setPermissionGranted(permission.granted)
            setCanAskAgain(permission.canAskAgain)

            if (permission.granted) {
                const registered = await initializeFCM()

                if (!registered) {
                    Alert.alert(
                        "Registration Pending",
                        "Notification permission was granted, but device registration was unsuccessful. Please try again."
                    )
                }
            } else if (!permission.canAskAgain) {
                Alert.alert(
                    "Permission Required",
                    "Notifications are still disabled. Please enable them from your device settings.",
                    [
                        { text: "Cancel", style: "cancel" },
                        {
                            text: "Open Settings",
                            onPress: openAppSettings
                        }
                    ]
                )
            }
        } catch (error) {
            console.log("[Notifications] Permission request failed:", error)
        } finally {
            setLoading(false)
        }
    }

    const horizontalPadding = scale(42)
    const gap = scale(12)
    const cardWidth = (SCREEN_WIDTH - horizontalPadding - gap) / 3

    const fetchNotifications = useCallback(async (
        reset = false,
        isRefresh = false
    ) => {
        if (fetchingRef.current) return

        try {
            fetchingRef.current = true

            const offset = reset ? 0 : skip

            if (reset && !isRefresh) {
                setLoadingNotifications(true)
            } else if (!reset) {
                setLoadingMore(true)
            }

            const page = Math.floor(offset / LIMIT) + 1

            const res = await notificationAPI.getNotifications(page, LIMIT)

            console.log("Notifications response:", res)

            const responseData = res?.data?.data ?? res?.data ?? res

            const newNotifications: Notification[] = Array.isArray(
                responseData?.notifications
            ) ? responseData.notifications : []

            if (reset) {
                setNotifications(newNotifications)
            } else {
                setNotifications(prev => {
                    const existingIds = new Set(prev.map(item => item.id))

                    return [
                        ...prev,
                        ...newNotifications.filter(item => !existingIds.has(item.id))
                    ]
                })
            }

            setUnreadCount(responseData?.unread_count ?? 0)
            setSkip(offset + newNotifications.length)
            setHasMore(newNotifications.length === LIMIT)
        } catch (error: any) {
            console.log("[Notifications] Fetch error:", error?.response?.data ?? error)

            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to fetch notifications",
                "warning"
            )
        } finally {
            fetchingRef.current = false

            if (!isRefresh) {
                setLoadingNotifications(false)
            }

            setLoadingMore(false)
        }
    }, [skip])

    useEffect(() => {
        fetchNotifications(true)
    }, [])

    const handleRefresh = useCallback(async () => {
        if (refreshing || loadingNotifications) return

        try {
            setRefreshing(true)
            await fetchNotifications(true, true)
        } finally {
            setRefreshing(false)
        }
    }, [refreshing, loadingNotifications, fetchNotifications])

    const mapNotificationToCard = (notification: Notification): NotificationItem => {
        const type = notification.notification_type?.toUpperCase()

        let cardType: NotificationItem["type"] = "default"

        switch (type) {
            case "ORDER":
            case "ORDER_UPDATE":
            case "ORDER_STATUS":
                cardType = "order"
                break

            case "PAYMENT":
            case "PAYMENT_UPDATE":
                cardType = "payment"
                break

            case "RESTAURANT":
            case "RESTAURANT_UPDATE":
                cardType = "restaurant"
                break

            case "OFFER":
            case "PROMOTION":
            case "FLASH_SALE":
                cardType = "flash_sale"
                break

            default:
                cardType = "default"
        }

        return {
            id: notification.id,
            type: cardType,
            title: notification.title,
            description: notification.body,
            createdAt: notification.created_at,
            unread: !notification.is_read,
            restaurantId:
                notification.entity_type?.toUpperCase() === "RESTAURANT"
                    ? notification.entity_id ?? undefined
                    : undefined,
            offerId:
                notification.entity_type?.toUpperCase() === "OFFER"
                    ? notification.entity_id ?? undefined
                    : undefined
        }
    }

    const filteredNotifications = useMemo(() => {
        const mappedNotifications = notifications.map(mapNotificationToCard)

        if (selectedCategory === "all") {
            return mappedNotifications
        }

        return mappedNotifications.filter(notification =>
            notification.type === selectedCategory
        )
    }, [notifications, selectedCategory])

    const handleLoadMore = useCallback(() => {
        if (
            fetchingRef.current ||
            loadingNotifications ||
            loadingMore ||
            !hasMore
        ) return

        fetchNotifications(false)
    }, [
        loadingNotifications,
        loadingMore,
        hasMore,
        fetchNotifications
    ])

    const handleDeleteNotification = useCallback(async (item: NotificationItem) => {
        try {
            showLoader()

            const response = await notificationAPI.deleteNotification(item.id)

            if (response?.success) {
                setNotifications(prev =>
                    prev.filter(notification => notification.id !== item.id)
                )

                if (item.unread) {
                    setUnreadCount(prev => Math.max(0, prev - 1))
                }

                showToast("Notification deleted successfully", "success")
            } else {
                showToast(
                    response?.message || "Unable to delete notification",
                    "info"
                )
            }
        } catch (error: any) {
            console.log(
                "[Notifications] Delete error:",
                error?.response?.data || error
            )

            showToast(
                error?.response?.data?.message || "Unable to delete notification",
                "warning"
            )
        } finally {
            hideLoader()
        }
    }, [showLoader, hideLoader])

    const handleMarkAsRead = useCallback(async (item: NotificationItem) => {
        try {
            showLoader()

            const response = await notificationAPI.markAsRead(item.id)

            if (response?.success) {
                setNotifications(prev =>
                    prev.map(notification =>
                        notification.id === item.id
                            ? { ...notification, is_read: true }
                            : notification
                    )
                )

                setUnreadCount(prev => Math.max(0, prev - 1))

                showToast("Marked as read", "success")
            } else {
                showToast(
                    response?.message || "Unable to mark as read",
                    "warning"
                )
            }
        } catch (error: any) {
            console.log(
                "[Notifications] Mark read error:",
                error?.response?.data || error
            )

            showToast(
                error?.response?.data?.message || "Unable to mark as read",
                "warning"
            )
        } finally {
            hideLoader()
        }
    }, [showLoader, hideLoader])

    const handleDeleteAllNotifications = useCallback(() => {
        if (notifications.length === 0) {
            showToast("No notifications available to delete", "info")
            return
        }

        setActionDialog({
            visible: true,
            type: "delete-all-notifications"
        })
    }, [notifications.length])

    const handleMarkAllAsRead = useCallback(() => {
        if (unreadCount === 0) {
            showToast("All notifications are already read", "info")
            return
        }

        setActionDialog({
            visible: true,
            type: "mark-all-read"
        })
    }, [unreadCount])

    const handleConfirmBulkAction = useCallback(async () => {
        try {
            setActionLoading(true)

            if (actionDialog.type === "delete-all-notifications") {
                const response = await notificationAPI.deleteAllNotifications()

                if (response?.success) {
                    setNotifications([])
                    setUnreadCount(0)
                    setSkip(0)
                    setHasMore(false)

                    showToast("All notifications deleted", "success")
                } else {
                    showToast(
                        response?.message || "Unable to delete notifications",
                        "warning"
                    )
                    return
                }
            } else {
                const response = await notificationAPI.markAllAsRead()

                if (response?.success) {
                    setNotifications(prev =>
                        prev.map(notification => ({
                            ...notification,
                            is_read: true
                        }))
                    )

                    setUnreadCount(0)
                    showToast("All notifications marked as read", "success")
                } else {
                    showToast(
                        response?.message || "Unable to update notifications",
                        "warning"
                    )
                    return
                }
            }

            setActionDialog(prev => ({
                ...prev,
                visible: false
            }))
        } catch (error: any) {
            console.log("[Notifications] Bulk action error:", error?.response?.data || error)

            showToast(
                error?.response?.data?.message || "Unable to complete action",
                "warning"
            )

            setActionDialog(prev => ({
                ...prev,
                visible: false
            }))
        } finally {
            setActionLoading(false)
        }
    }, [actionDialog.type])

    const getNotificationSection = (createdAt: string) => {
        const notificationDate = new Date(createdAt)

        const today = new Date()
        const yesterday = new Date()

        yesterday.setDate(today.getDate() - 1)

        const isSameDay = (a: Date, b: Date) =>
            a.getFullYear() === b.getFullYear() &&
            a.getMonth() === b.getMonth() &&
            a.getDate() === b.getDate()

        if (isSameDay(notificationDate, today)) {
            return "Today"
        }

        if (isSameDay(notificationDate, yesterday)) {
            return "Yesterday"
        }

        return notificationDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        })
    }
    
    const notificationSections = useMemo(() => {
        const grouped: Record<string, NotificationItem[]> = {}

        filteredNotifications.forEach(notification => {
            const section = getNotificationSection(notification.createdAt)

            if (!grouped[section]) {
                grouped[section] = []
            }

            grouped[section].push(notification)
        })

        return Object.entries(grouped).map(([title, data]) => ({
            title,
            data
        }))
    }, [filteredNotifications])

    const todayCount = useMemo(() => {
        const today = new Date()

        return notifications.filter(notification => {
            const date = new Date(notification.created_at)

            return (
                date.getDate() === today.getDate() &&
                date.getMonth() === today.getMonth() &&
                date.getFullYear() === today.getFullYear()
            )
        }).length
    }, [notifications])

    const offersCount = useMemo(() => {
        return notifications.filter(notification =>
            notification.notification_type?.toUpperCase() === "OFFER" ||
            notification.notification_type?.toUpperCase() === "PROMOTION"
        ).length
    }, [notifications])

    const renderNotification = useCallback(
        ({ item }: { item: NotificationItem }) => (
            <NotificationCardContent
                item={item}
                onDelete={handleDeleteNotification}
                onMarkAsRead={handleMarkAsRead}
            />
        ),[handleDeleteNotification, handleMarkAsRead]
    )

    const renderNotificationSectionHeader = useCallback(
        ({ section }: {
            section: {
                title: string
                data: NotificationItem[]
            }
        }) => (
            <Text
                className="font-semibold"
                style={{
                    color: COLORS.primaryTextColor,
                    fontSize: moderateScale(15),
                    marginBottom: verticalScale(2),
                    marginLeft: scale(4)
                }}
            >
                {section.title}
            </Text>
        ),
        []
    )

    return(
        <SafeAreaView
            className="flex-1"
            style={{ backgroundColor: COLORS.primaryBackgroundColor }}
        >
            <StatusBar
                translucent
                backgroundColor={COLORS.primaryBackgroundColor}
                barStyle={isDark ? "light-content" : "dark-content"}
            />

            <View
                className="flex-row items-center w-full -mx-1"
                style={{
                    paddingHorizontal: scale(14),
                    marginTop: verticalScale(12),
                    marginBottom: verticalScale(8),
                    gap: scale(8)
                }}
            >
                <TouchableOpacity
                    activeOpacity={0.95}
                    onPress={() => router.back()}
                    className="items-center justify-center rounded-full"
                    style={{
                        backgroundColor: COLORS.secondaryBackgroundColor,
                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                        borderWidth: moderateScale(0.5),
                        width: moderateScale(40),
                        height: moderateScale(40)
                    }}
                >
                    <BackArrowIcon width={moderateScale(22)} height={moderateScale(22)} color={COLORS.primaryTextColor} strokeWidth={2} style={{ marginRight: moderateScale(4) }} />
                </TouchableOpacity>
                    
                <View className="items-start gap-1 flex-1">
                    <Text
                        className="font-extrabold"
                        style={{
                            fontSize: moderateScale(16),
                            color: COLORS.primaryTextColor
                        }}
                    >
                        Notifications
                    </Text>
                                        
                    <Text
                        className="font-medium"
                        style={{
                            fontSize: moderateScale(11),
                            color: hexToRgba(COLORS.primaryTextColor, 0.65)
                        }}
                    >
                        Stay updated on orders, offers, and more
                    </Text>
                </View>

                <TouchableOpacity
                    activeOpacity={0.95}
                    onPress={() => 
                        preventDoublePress(() => {
                            router.push('/notification-preferences')
                        })
                    }
                    className="items-center justify-center rounded-full"
                    style={{
                        backgroundColor: COLORS.secondaryBackgroundColor,
                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                        borderWidth: moderateScale(0.5),
                        width: moderateScale(40),
                        height: moderateScale(40)
                    }}
                >
                    <SettingIcon width={moderateScale(22)} height={moderateScale(22)} color={COLORS.primaryTextColor} strokeWidth={1.5} />
                </TouchableOpacity>
            </View>

            {loadingNotifications ? (
                <View className="flex-1 items-center justify-center">
                    <LottieView
                        source={
                            isDark ? require("@/assets/animations/Food_Loading.json") : require("@/assets/animations/Food_Loading2.json")
                        }
                        autoPlay
                        loop
                        style={{
                            width: moderateScale(125),
                            height: moderateScale(125)
                        }}
                    />
                </View>
            ) : (
                <SectionList
                    sections={notificationSections}
                    renderItem={renderNotification}
                    renderSectionHeader={renderNotificationSectionHeader}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                    stickySectionHeadersEnabled={false}
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.3}
                    contentContainerStyle={{
                        paddingHorizontal: scale(14),
                        paddingBottom: verticalScale(25),
                        gap: verticalScale(8),
                        flexGrow: 1
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                            tintColor={COLORS.primaryColor}
                            colors={[COLORS.primaryColor]}
                            progressBackgroundColor={COLORS.secondaryBackgroundColor}
                        />
                    }
                    ListEmptyComponent={
                        !loadingNotifications ? (
                            <View
                                className="flex-1 w-full items-center justify-center"
                                style={{ paddingVertical: verticalScale(20) }}
                            >
                                <View
                                    className="w-full items-center justify-center mx-2"
                                    style={{
                                        backgroundColor: COLORS.secondaryBackgroundColor,
                                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                        borderWidth: moderateScale(0.5),
                                        paddingHorizontal: scale(20),
                                        paddingVertical: verticalScale(24),
                                        borderRadius: moderateScale(20)
                                    }}
                                >
                                    <View
                                        className="rounded-full items-center justify-center"
                                        style={{
                                            backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                            width: moderateScale(46),
                                            height: moderateScale(46)
                                        }}
                                    >
                                        <NotificationIcon
                                            width={moderateScale(24)}
                                            height={moderateScale(24)}
                                            color={COLORS.secondaryColor}
                                            strokeWidth={1.5}
                                        />
                                    </View>
    
                                    <Text
                                        className="font-semibold"
                                        style={{
                                            color: COLORS.primaryTextColor,
                                            fontSize: moderateScale(14),
                                            marginTop: verticalScale(8)
                                        }}
                                    >
                                        {selectedCategory !== "all"
                                            ? "No Notifications Found"
                                            : "You're All Caught Up!"
                                        }
                                    </Text>
    
                                    <Text
                                        className="font-medium text-center"
                                        style={{
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                            fontSize: moderateScale(11),
                                            marginTop: verticalScale(3),
                                            lineHeight: moderateScale(17)
                                        }}
                                    >
                                        {selectedCategory !== "all"
                                            ? "There are no notifications in this category right now. Try selecting another category."
                                            : "You don't have any notifications yet. Order updates, offers, and important announcements will appear here."
                                        }
                                    </Text>
                                </View>
                            </View>
                        ) : null
                    }
                    ListFooterComponent={
                        loadingMore ? (
                            <View
                                className="items-center justify-center"
                                style={{ paddingTop: verticalScale(16) }}
                            >
                                <LottieView
                                    source={require('@/assets/animations/Loading3.json')}
                                    autoPlay
                                    loop
                                    style={{
                                        width: moderateScale(45),
                                        height: moderateScale(45)
                                    }}
                                />
                            </View>
                        ) : null
                    }
                    ListHeaderComponent={
                        <>
                            <ScrollView
                                horizontal
                                nestedScrollEnabled
                                directionalLockEnabled
                                showsHorizontalScrollIndicator={false}
                                className="-mx-5 mt-2"
                                contentContainerStyle={{
                                    paddingHorizontal: scale(14),
                                    gap: scale(10),
                                }}
                            >
                                {NOTIFICATION_CATEGORIES.map((category) => {
                                    const isSelected = selectedCategory === category.id
                                    const Icon = category.icon
    
                                    return (
                                        <TouchableOpacity
                                            key={category.id}
                                            activeOpacity={0.9}
                                            onPress={() => setSelectedCategory(category.id)}
                                            className="flex-row items-center justify-center"
                                            style={{
                                                backgroundColor: isSelected
                                                    ? COLORS.primaryColor
                                                    : hexToRgba(COLORS.softBackgroundColor, 0.75),
                                                borderRadius: moderateScale(22),
                                                paddingHorizontal: scale(14),
                                                paddingVertical: verticalScale(5),
                                                gap: scale(5),
    
                                                borderWidth: 0.7,
                                                borderColor: isSelected ? COLORS.primaryColor : COLORS.softBackgroundColor
                                            }}
                                        >
                                            {Icon && (
                                                <Icon
                                                    width={moderateScale(18)}
                                                    height={moderateScale(18)}
                                                    color={ isSelected ? COLORS.primaryBackgroundColor : COLORS.secondaryColor }
                                                    strokeWidth={1.5}
                                                />
                                            )}
    
                                            <Text
                                                className="font-semibold"
                                                style={{
                                                    fontSize: moderateScale(13),
                                                    color: isSelected ? COLORS.primaryBackgroundColor : COLORS.secondaryColor
                                                }}
                                            >
                                                {category.title}
                                            </Text>
    
                                            {category.count !== undefined && (
                                                <View
                                                    style={{
                                                        backgroundColor: isSelected
                                                            ? hexToRgba(COLORS.primaryBackgroundColor, 0.15)
                                                            : hexToRgba(COLORS.secondaryColor, 0.1),
                                                        minWidth: moderateScale(23),
                                                        height: moderateScale(23),
                                                        paddingHorizontal: scale(4),
                                                        borderRadius: moderateScale(13),
    
                                                        alignItems: "center",
                                                        justifyContent: "center"
                                                    }}
                                                >
                                                    <Text
                                                        className="font-bold"
                                                        style={{
                                                            fontSize: moderateScale(9),
                                                            color: isSelected ? COLORS.primaryBackgroundColor : COLORS.secondaryColor
                                                        }}
                                                    >
                                                        {category.count}
                                                    </Text>
                                                </View>
                                            )}
                                        </TouchableOpacity>
                                    )
                                })}
                            </ScrollView>
    
                            {!permissionGranted && (
                                <View
                                    className="mt-5 p-4"
                                    style={{
                                        borderRadius: moderateScale(18),
                                        backgroundColor: COLORS.secondaryBackgroundColor,
                                        borderWidth: moderateScale(0.5),
                                        borderColor: hexToRgba(COLORS.primaryColor, 0.1),
                                    }}
                                >
                                    <View className="flex-row items-center gap-3">
                                        <View
                                            className="items-center justify-center rounded-full"
                                            style={{
                                                width: moderateScale(44),
                                                height: moderateScale(44),
                                                backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                            }}
                                        >
                                            <NotificationIcon width={moderateScale(23)} height={moderateScale(23)} color={COLORS.secondaryColor} strokeWidth={1.5} />
                                        </View>
    
                                        <View className="flex-1">
                                            <Text
                                                className="font-bold"
                                                style={{
                                                    fontSize: moderateScale(14),
                                                    color: COLORS.primaryTextColor,
                                                }}
                                            >
                                                Notifications are turned off
                                            </Text>
    
                                            <Text
                                                className="mt-1"
                                                style={{
                                                    fontSize: moderateScale(11),
                                                    color: hexToRgba(COLORS.primaryTextColor, 0.65),
                                                    lineHeight: moderateScale(17),
                                                }}
                                            >
                                                Enable notifications to receive order updates, delivery
                                                alerts, exclusive offers and important announcements.
                                            </Text>
                                        </View>
                                    </View>
    
                                    <TouchableOpacity
                                        activeOpacity={0.95}
                                        disabled={loading}
                                        onPress={handleEnableNotifications}
                                        className="mt-4 items-center justify-center"
                                        style={{
                                            borderRadius: moderateScale(20),
                                            backgroundColor: COLORS.primaryColor,
                                            paddingVertical: verticalScale(11)
                                        }}
                                    >
                                        <Text
                                            className="font-bold"
                                            style={{
                                                fontSize: moderateScale(13),
                                                color: COLORS.primaryBackgroundColor,
                                            }}
                                        >
                                            {loading ? "Please wait..."
                                                : canAskAgain
                                                    ? "Enable Notifications"
                                                    : "Open Settings"
                                            }
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
    
                            <View className="flex-row items-center justify-center gap-3 mt-4 mb-2">
                                <View
                                    className="justify-center items-center py-4 px-5 gap-1"
                                    style={{
                                        backgroundColor: COLORS.secondaryBackgroundColor,
                                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                        borderWidth: moderateScale(0.5),
                                        width: cardWidth,
                                        height: moderateScale(75),
                                        borderRadius: moderateScale(22)
                                    }}
                                >
                                    <Text
                                        className="font-extrabold"
                                        style={{
                                            fontSize: moderateScale(22),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        {unreadCount}
                                    </Text>
    
                                    <Text
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(13),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        Unread
                                    </Text>
                                </View>
    
                                <View
                                    className="justify-center items-center py-4 px-5 gap-1"
                                    style={{
                                        backgroundColor: COLORS.secondaryBackgroundColor,
                                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                        borderWidth: moderateScale(0.5),
                                        width: cardWidth,
                                        height: moderateScale(75),
                                        borderRadius: moderateScale(22)
                                    }}
                                >
                                    <Text
                                        className="font-extrabold"
                                        style={{
                                            fontSize: moderateScale(22),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        {todayCount}
                                    </Text>
    
                                    <Text
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(13),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        Today
                                    </Text>
                                </View>
    
                                <View
                                    className="justify-center items-center py-4 px-5 gap-1"
                                    style={{
                                        backgroundColor: COLORS.secondaryBackgroundColor,
                                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                        borderWidth: moderateScale(0.5),
                                        width: cardWidth,
                                        height: moderateScale(75),
                                        borderRadius: moderateScale(22)
                                    }}
                                >
                                    <Text
                                        className="font-extrabold"
                                        style={{
                                            fontSize: moderateScale(22),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        {offersCount}
                                    </Text>
    
                                    <Text
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(13),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        Offers
                                    </Text>
                                </View>
                            </View>

                            <View
                                className="flex-row items-center justify-between"
                                style={{
                                    marginTop: verticalScale(8),
                                    marginBottom: verticalScale(8),
                                    gap: scale(10)
                                }}
                            >
                                <TouchableOpacity
                                    activeOpacity={0.95}
                                    onPress={handleMarkAllAsRead}
                                    className="flex-1 flex-row items-center justify-center"
                                    style={{
                                        backgroundColor: COLORS.primaryColor,
                                        borderWidth: moderateScale(0.5),
                                        borderColor: hexToRgba(COLORS.primaryColor, 0.2),
                                        borderRadius: moderateScale(18),
                                        paddingVertical: verticalScale(11),
                                        gap: scale(7)
                                    }}
                                >
                                    <CheckIcon
                                        width={moderateScale(17)}
                                        height={moderateScale(17)}
                                        color={COLORS.primaryBackgroundColor}
                                        strokeWidth={1.8}
                                    />

                                    <Text
                                        className="font-semibold"
                                        style={{
                                            color: COLORS.primaryBackgroundColor,
                                            fontSize: moderateScale(11)
                                        }}
                                    >
                                        Mark All Read
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    activeOpacity={0.95}
                                    onPress={handleDeleteAllNotifications}
                                    className="flex-1 flex-row items-center justify-center"
                                    style={{
                                        backgroundColor: hexToRgba(COLORS.errorTextColor, 0.1),
                                        borderWidth: moderateScale(0.5),
                                        borderColor: hexToRgba(COLORS.errorTextColor, 0.2),
                                        borderRadius: moderateScale(18),
                                        paddingVertical: verticalScale(11),
                                        gap: scale(7)
                                    }}
                                >
                                    <TrashIcon
                                        width={moderateScale(17)}
                                        height={moderateScale(17)}
                                        color={COLORS.errorTextColor}
                                        strokeWidth={1.8}
                                    />

                                    <Text
                                        className="font-semibold"
                                        style={{
                                            color: COLORS.errorTextColor,
                                            fontSize: moderateScale(11)
                                        }}
                                    >
                                        Delete All
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </>
                    }
                />
            )}

            {actionDialog.visible && (
                <AccountActionDialog
                    visible={actionDialog.visible}
                    type={actionDialog.type}
                    loading={actionLoading}
                    onCancel={() =>
                        setActionDialog(prev => ({
                            ...prev,
                            visible: false
                        }))
                    }
                    onConfirm={handleConfirmBulkAction}
                />
            )}
        </SafeAreaView>
    )
}