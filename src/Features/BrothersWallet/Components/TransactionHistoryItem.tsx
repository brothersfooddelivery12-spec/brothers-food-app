import TransactionHistoryIcon from '@/assets/icon/MoneyFilledIcon.svg'
import RefundIcon from '@/assets/icon/RefundIcon.svg'
import UtensilsIcon from '@/assets/icon/UtensilIcon2.svg'
import BankIcon from '@/assets/icon/WalletFilledIcon.svg'
import { useAppTheme } from '@/Features/hook/use-app-theme'
import { hexToRgba } from '@/utils/hexToRgba'
import { memo } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { moderateScale, scale, verticalScale } from 'react-native-size-matters'

export type TransactionHistory = {
    id: string
    title: string
    description: string
    createdAt: string
    amount: number
    type: "debit" | "credit"
    status: "completed" | "processing" | "refunded"
    category: "order" | "cashback" | "addMoney" | "refund"
}

const CATEGORY_CONFIG = {
    order: {
        icon: UtensilsIcon
    },
    cashback: {
        icon: TransactionHistoryIcon
    },
    addMoney: {
        icon: BankIcon
    },
    refund: {
        icon: RefundIcon
    }
}

type TransactionHistoryItemProps = {
    item: TransactionHistory
    onPress?: (item: TransactionHistory) => void
}

export const TransactionHistoryItem = memo(({ item, onPress }: TransactionHistoryItemProps) => {
    const { COLORS } = useAppTheme()

    const config = CATEGORY_CONFIG[item.category]
    const Icon = config.icon

    const isCredit = item.type === "credit"
    const isProcessing = item.status === "processing"
    const isRefunded = item.status === "refunded"

    const transactionStatus = isProcessing
        ? "Processing"
        : isRefunded
            ? "Refunded"
            : isCredit
                ? "Credited"
                : "Debited"

    const formatTransactionTime = (createdAt: string) => {
        return new Date(createdAt).toLocaleTimeString("en-IN", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true
        })
    }

    // const formatTransactionDateTime = (createdAt: string) => {
    //     const date = new Date(createdAt)

    //     const formattedDate =
    //         date.toLocaleDateString("en-IN", {
    //             day: "2-digit",
    //             month: "short",
    //             year: "numeric"
    //         })

    //     const formattedTime =
    //         date.toLocaleTimeString("en-IN", {
    //             hour: "numeric",
    //             minute: "2-digit",
    //             hour12: true
    //         })

    //     return `${formattedDate} • ${formattedTime}`
    // }

    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => onPress?.(item)}
            className="flex-row items-center"
            style={{
                backgroundColor: COLORS.secondaryBackgroundColor,
                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                borderWidth: moderateScale(0.5),
                borderRadius: moderateScale(18),
                paddingHorizontal: scale(12),
                paddingVertical: verticalScale(9)
            }}
        >
            <View
                className="items-center justify-center rounded-full"
                style={{
                    backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                    width: moderateScale(42),
                    height: moderateScale(42)
                }}
            >
                <Icon width={moderateScale(22)} height={moderateScale(22)} color={COLORS.primaryColor} />
            </View>

            <View
                className="flex-1"
                style={{ marginLeft: scale(11) }}
            >
                <Text
                    numberOfLines={1}
                    className="font-semibold"
                    style={{
                        fontSize: moderateScale(13),
                        color: COLORS.primaryTextColor
                    }}
                >
                    {item.title}
                </Text>

                <Text
                    numberOfLines={1}
                    className="font-medium"
                    style={{
                        color: hexToRgba(COLORS.primaryTextColor, 0.75),
                        fontSize: moderateScale(10.5),
                        marginTop: verticalScale(2)
                    }}
                >
                    {item.description}
                </Text>

                <Text
                    numberOfLines={1}
                    className="font-medium"
                    style={{
                        color: hexToRgba(COLORS.primaryTextColor, 0.65),
                        fontSize: moderateScale(9.5),
                        marginTop: verticalScale(3)
                    }}
                >
                    {formatTransactionTime(item.createdAt)}
                </Text>
            </View>

            <View
                className="items-end"
                style={{ marginLeft: scale(8),marginRight: scale(6) }}
            >
                <Text
                    className="font-extrabold tracking-wide"
                    style={{
                        fontSize: moderateScale(14),
                        color: COLORS.primaryTextColor
                    }}
                >
                    {isCredit ? "+" : "-"}₹{item.amount.toLocaleString("en-IN")}
                </Text>

                <Text
                    className="font-semibold"
                    style={{
                        color: isProcessing ? COLORS.warningTextColor : isCredit
                            ? COLORS.successColor
                            : COLORS.dangerTextColor,
                        fontSize: moderateScale(10.5),
                        marginTop: verticalScale(2)
                    }}
                >
                    {transactionStatus}
                </Text>
            </View>
        </TouchableOpacity>
    )
})