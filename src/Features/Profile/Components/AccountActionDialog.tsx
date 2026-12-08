import DeleteIcon from '@/assets/icon/DeleteIcon.svg'
import LocationIcon from '@/assets/icon/LocationIcon2.svg'
import LogoutIcon from '@/assets/icon/LogoutIcon.svg'
import { useAppTheme } from '@/Features/hook/use-app-theme'
import { hexToRgba } from '@/utils/hexToRgba'
import LottieView from 'lottie-react-native'
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native"
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { moderateScale, scale, verticalScale } from "react-native-size-matters"

type AccountActionDialogProps = {
    visible: boolean
    type:
        | "logout"
        | "delete"
        | "address-delete"
        | "set-default-address"
        | "cancel-order"
        | "mark-all-read"
        | "delete-all-notifications"
    loading?: boolean

    addressLabel?: string
    restaurantName?: string

    onCancel: () => void
    onConfirm: () => void
}

export default function AccountActionDialog({
    visible,
    type,
    loading = false,
    addressLabel,
    restaurantName,
    onCancel,
    onConfirm
}: AccountActionDialogProps) {
    const { COLORS, isDark } = useAppTheme()
    const insets = useSafeAreaInsets()

    const isLogout = type === "logout"
    const isDeleteAccount = type === "delete"
    const isAddressDelete = type === "address-delete"
    const isSetDefault = type === "set-default-address"
    const isCancelOrder = type === "cancel-order"
    const isMarkAllRead = type === "mark-all-read"
    const isDeleteAllNotifications = type === "delete-all-notifications"

    const isDanger = isDeleteAccount

    const title = isLogout
        ? "Log Out"
        : isAddressDelete
            ? "Delete Address"
            : isSetDefault
                ? "Set as Default"
                : isCancelOrder
                    ? "Cancel Order"
                    : isMarkAllRead
                        ? "Mark All as Read"
                        : isDeleteAllNotifications
                            ? "Delete All Notifications"
                            : "Delete Account"

    const description = isLogout
        ? "Are you sure you want to log out of your Brothers account?"
        : isAddressDelete
            ? `Are you sure you want to delete ${
                addressLabel
                    ? `"${addressLabel}"`
                    : "this address"
            }? This action cannot be undone.`
            : isSetDefault
                ? `Set ${
                    addressLabel
                        ? `"${addressLabel}"`
                        : "this address"
                } as your default delivery address? It will be automatically selected for future orders.`
                : isCancelOrder
                    ? `Are you sure you want to cancel ${
                        restaurantName
                            ? `your order from "${restaurantName}"`
                            : "this order"
                    }? Once cancelled, this order cannot be restored.`
                    : isMarkAllRead
                        ? "Are you sure you want to mark all your notifications as read?"
                        : isDeleteAllNotifications
                            ? "Are you sure you want to delete all your notifications? This action cannot be undone."
                    : "Are you sure you want to delete your account? All your account data will be permanently removed and this action cannot be undone."

    const confirmText = isLogout
        ? "Log Out"
        : isSetDefault
            ? "Set Default"
            : isCancelOrder
                ? "Cancel Order"
                : isMarkAllRead
                    ? "Mark All Read"
                    : isDeleteAllNotifications
                        ? "Delete All"
                        : "Delete"

    return (
        <Modal
            visible={visible}
            transparent
            statusBarTranslucent
            animationType="fade"
            onRequestClose={() => {
                if (!loading) {
                    onCancel()
                }
            }}
        >
            <View className="flex-1 justify-end">
                <Pressable
                    onPress={() => {
                        if (!loading) {
                            onCancel()
                        }
                    }}
                    className="absolute inset-0 bg-black/50"
                />

                <View
                    style={{
                        backgroundColor: COLORS.primaryBackgroundColor,
                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                        borderWidth: moderateScale(0.7),
                        marginHorizontal: scale(12),
                        marginBottom: insets.bottom + verticalScale(12),
                        borderRadius: moderateScale(24),
                        paddingHorizontal: scale(20),
                        paddingTop: verticalScale(14),
                        paddingBottom: verticalScale(14)
                    }}
                >
                    <View className="flex-row items-center gap-3 -ml-2">
                        <View
                            className='items-center justify-center'
                            style={{
                                borderRadius: moderateScale(12),
                                backgroundColor: isDanger
                                    ? COLORS.dangerBackgroundColor
                                    : hexToRgba(COLORS.neutralSurfaceColor, 0.75),
                                width: moderateScale(34),
                                height: moderateScale(34)
                            }}
                        >
                            {isLogout ? (
                                <LogoutIcon
                                    width={moderateScale(18)}
                                    height={moderateScale(18)}
                                    color={COLORS.primaryTextColor}
                                    strokeWidth={1.8}
                                />
                            ) : isAddressDelete || isSetDefault ? (
                                <LocationIcon
                                    width={moderateScale(20)}
                                    height={moderateScale(20)}
                                    color={isSetDefault ? COLORS.primaryColor : COLORS.primaryTextColor}
                                    strokeWidth={1.8}
                                />
                            ) : (
                                <DeleteIcon
                                    width={moderateScale(20)}
                                    height={moderateScale(20)}
                                    color= {isDanger ? "rgba(220, 38, 38, 0.9)" : COLORS.primaryColor}
                                    strokeWidth={1.8}
                                />
                            )}
                        </View>

                        <Text
                            className="font-bold"
                            style={{
                                color: isDanger ? hexToRgba(COLORS.errorTextColor, 0.95) : COLORS.primaryTextColor,
                                fontSize: moderateScale(17)
                            }}
                        >
                            {title}
                        </Text>
                    </View>

                    <Text
                        className="font-medium"
                        style={{
                            color: hexToRgba(COLORS.primaryTextColor, 0.75),
                            fontSize: moderateScale(12),
                            lineHeight: moderateScale(17),
                            marginTop: verticalScale(8)
                        }}
                    >
                        {description}
                    </Text>

                    <View
                        className="flex-row"
                        style={{
                            gap: scale(14),
                            marginTop: verticalScale(24)
                        }}
                    >
                        <TouchableOpacity
                            activeOpacity={0.95}
                            disabled={loading}
                            onPress={onCancel}
                            className="flex-1 items-center justify-center"
                            style={{
                                backgroundColor: hexToRgba(COLORS.neutralSurfaceColor, 0.75),
                                height: verticalScale(44),
                                borderRadius: moderateScale(20)
                            }}
                        >
                            <Text
                                className="font-medium"
                                style={{
                                    fontSize: moderateScale(13),
                                    color: COLORS.primaryTextColor
                                }}
                            >
                                Cancel
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            activeOpacity={0.95}
                            disabled={loading}
                            onPress={onConfirm}
                            className="flex-1 items-center justify-center"
                            style={{
                                backgroundColor: isDanger ? hexToRgba(COLORS.errorTextColor, 0.8) : COLORS.primaryColor,
                                height: verticalScale(44),
                                borderRadius: moderateScale(20)
                            }}
                        >
                            {loading ? (
                                <LottieView
                                    source={
                                        isDark ? require("@/assets/animations/Loading3.json") : require("@/assets/animations/Loading.json")
                                    }
                                    autoPlay
                                    loop
                                    style={{
                                        width: isDark ? moderateScale(32) : moderateScale(62),
                                        height: isDark ? moderateScale(32) : moderateScale(62)
                                    }}
                                />
                            ) : (
                                <Text
                                    className="font-medium"
                                    style={{
                                        fontSize: moderateScale(13),
                                        color: COLORS.primaryBackgroundColor
                                    }}
                                >
                                    {confirmText}
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    )
}