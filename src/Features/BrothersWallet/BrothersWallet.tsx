import BackArrowIcon from '@/assets/icon/ArrowLeft.svg'
import ArrowRightIcon from '@/assets/icon/ArrowRight.svg'
import BankIcon from '@/assets/icon/BankOutlineIcon.svg'
import CircleStarIcon from '@/assets/icon/CircleStarIcon.svg'
import PlusIcon from '@/assets/icon/PlusIcon.svg'
import RefundIcon from '@/assets/icon/RefundIcon.svg'
import SendIcon from '@/assets/icon/SendHorizontalIcon.svg'
import TransactionHistoryIcon from '@/assets/icon/TransactionHistoryIcon.svg'
import WalletIcon from '@/assets/icon/WalletFilledIcon.svg'
import { hexToRgba } from '@/utils/hexToRgba'
import { Image } from 'expo-image'
import { router, useFocusEffect } from "expo-router"
import LottieView from 'lottie-react-native'
import { useCallback, useMemo, useState } from 'react'
import { FlatList, ScrollView, StatusBar, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { getMyWallet, getMyWalletTransactions, Wallet, WalletTransaction } from '../../Services/wallet-service'
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'
import { usePreventDoublePress } from '../hook/usePreventDoublePress'
import { TransactionHistory, TransactionHistoryItem } from './Components/TransactionHistoryItem'

const WALLET_ACTIONS = [
    {
        id: "add",
        title: "Add Money",
        icon: PlusIcon,
        strokeWidth: 1.8,
        route: "/add-money"
    },
    {
        id: "send",
        title: "Send",
        icon: SendIcon,
        strokeWidth: 1.5,
        marginLeft: true
    },
    {
        id: "withdraw",
        title: "Withdraw",
        icon: BankIcon,
        strokeWidth: 1.5
    },
    {
        id: "history",
        title: "History",
        icon: TransactionHistoryIcon,
        strokeWidth: 1.5,
        route: "/transaction-history"
    }
]

const TRANSACTIONS_CATEGORIES = [
    {
        id: "1",
        title: "All"
    },
    {
        id: "2",
        title: "Order"
    },
    {
        id: "3",
        title: "Refunds"
    },
    {
        id: "4",
        title: "Cashback"
    }
]

export default function BrothersWalletScreen(){
    const { COLORS, isDark } = useAppTheme()

    const {showToast} = useToast()
    const preventDoublePress = usePreventDoublePress()
    
    const [loading, setLoading] = useState(true)
    const [selectedCategory, setSelectedCategory] = useState("1")
    const [wallet, setWallet] = useState<Wallet | null>(null)

    const fetchWallet = useCallback(async () => {
        try {
            setLoading(true)

            const res = await getMyWallet()

            console.log("Wallet response:", res.data)

            setWallet(res.data.data)
        } catch (error: any) {
            console.log("Fetch wallet error:", error)

            showToast(
                error?.message || "Unable to fetch wallet",
                "warning"
            )
        } finally {
            setLoading(false)
        }
    }, [])

    useFocusEffect(
        useCallback(() => {
            fetchWallet()
        }, [])
    )

    const formatWalletId = (walletId?: string) => {
        if (!walletId) return ""

        let hash = 0

        for (let i = 0; i < walletId.length; i++) {
            hash =
                (hash * 31 + walletId.charCodeAt(i)) %
                10000
        }

        return `BFD-WALLET-${String(hash).padStart(4, "0")}`
    }

    const displayWalletId = formatWalletId(wallet?.wallet_id)

    const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>([])
    
    const [loadingTransactions, setLoadingTransactions] = useState(false)

    const fetchWalletTransactions = useCallback(async (walletId: string) => {
        if (!walletId) {
            return
        }

        try {
            setLoadingTransactions(true)

            const res = await getMyWalletTransactions({wallet_id: walletId})

            console.log("Wallet transactions response:", res.data)

            if (!res.data.success) {
                showToast(res.data.message || "Unable to fetch wallet transactions", "warning")

                return
            }

            setWalletTransactions(res.data.data ?? [])
        } catch (error: any) {
            console.log("Wallet transactions error:", error?.response?.data ?? error)

            showToast(error?.response?.data?.message || error?.message || "Unable to fetch wallet transactions", "warning")
        } finally {
            setLoadingTransactions(false)
        }
    },[wallet?.wallet_id])

    useFocusEffect(
        useCallback(() => {
            if (!wallet?.wallet_id) {
                return
            }

            fetchWalletTransactions(wallet.wallet_id)
        }, [wallet?.wallet_id, fetchWalletTransactions])
    )

    const mapWalletTransaction = (transaction: WalletTransaction): TransactionHistory => {
        switch (transaction.transaction_type) {
            case "CREDIT":
                return {
                    id: transaction.id,
                    title: "Money Added",
                    description: transaction.description,
                    createdAt: transaction.created_at,
                    amount: Number(transaction.amount),
                    type: "credit",
                    status: "completed",
                    category: "addMoney"
                }

            case "DEBIT":
                return {
                    id: transaction.id,
                    title: "Order Payment",
                    description: transaction.description,
                    createdAt: transaction.created_at,
                    amount: Number(transaction.amount),
                    type: "debit",
                    status: "completed",
                    category: "order"
                }

            case "REFUND":
                return {
                    id: transaction.id,
                    title: "Refund Received",
                    description: transaction.description,
                    createdAt: transaction.created_at,
                    amount: Number(transaction.amount),
                    type: "credit",
                    status: "refunded",
                    category: "refund"
                }

            case "CASHBACK":
                return {
                    id: transaction.id,
                    title: "Cashback Received",
                    description: transaction.description,
                    createdAt: transaction.created_at,
                    amount: Number(transaction.amount),
                    type: "credit",
                    status: "completed",
                    category: "cashback"
                }

            default:
                return {
                    id: transaction.id,
                    title: "Wallet Transaction",
                    description: transaction.description,
                    createdAt: transaction.created_at,
                    amount: Number(transaction.amount),
                    type: "debit",
                    status: "completed",
                    category: "addMoney"
                }
        }
    }

    const transactions = useMemo(() => {
        return walletTransactions.map(
            mapWalletTransaction
        )
    }, [walletTransactions])

    const currentPoints = 2450
    const currentTierPoints = 2000
    const nextTierPoints = 3000
    const currentTier = "Gold"
    const nextTier = "Platinum"

    const progress =
        ((currentPoints - currentTierPoints) /
            (nextTierPoints - currentTierPoints)) *
        100

    const safeProgress = Math.min(
        Math.max(progress, 0),
        100
    )

    const handleTransactionPress = useCallback(
        (transaction: TransactionHistory) => {
            console.log("Transaction:", transaction)
        },
        []
    )

    const renderTransaction = useCallback(
        ({ item }: { item: TransactionHistory }) => {
            return (
                <TransactionHistoryItem
                    item={item}
                    onPress={handleTransactionPress}
                />
            )
        },
        [handleTransactionPress]
    )

    const filteredTransactions = useMemo(() => {
        switch (selectedCategory) {
            case "2":
                return transactions.filter(
                    transaction =>
                        transaction.category === "order"
                )

            case "3":
                return transactions.filter(
                    transaction =>
                        transaction.category === "refund"
                )

            case "4":
                return transactions.filter(
                    transaction =>
                        transaction.category === "cashback"
                )

            case "1":
            default:
                return transactions
        }
    }, [transactions, selectedCategory])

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
                        borderWidth: moderateScale(0.7),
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
                        Brothers Wallet
                    </Text>
                                        
                    <Text
                        className="font-medium"
                        style={{
                            fontSize: moderateScale(11),
                            color: hexToRgba(COLORS.primaryTextColor, 0.65)
                        }}
                    >
                        Manage your balance, rewards, and transactions
                    </Text>
                </View>
            </View>

            <FlatList
                data={transactions}
                renderItem={renderTransaction}
                keyExtractor={item => item.id}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="none"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: scale(14),
                    paddingBottom: verticalScale(25),
                    gap: verticalScale(8)
                }}
                ListEmptyComponent={
                    loadingTransactions ? (
                        <View
                            className="flex-1 items-center justify-center"
                            style={{
                                minHeight: verticalScale(250)
                            }}
                        >
                            <LottieView
                                source={
                                    isDark ? require("@/assets/animations/Loading.json") : require("@/assets/animations/Loading3.json")
                                }
                                autoPlay
                                loop
                                style={{
                                    width: isDark ? moderateScale(80) : moderateScale(50),
                                    height: isDark ? moderateScale(80) :moderateScale(50)
                                }}
                            />
                        </View>
                    ) : (
                        <View
                            className="items-center justify-center mx-2"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderWidth: moderateScale(0.5),
                                marginTop: verticalScale(10),
                                paddingHorizontal: scale(20),
                                paddingVertical: verticalScale(22),
                                borderRadius: moderateScale(20)
                            }}
                        >
                            <View
                                className='rounded-full items-center justify-center'
                                style={{
                                    backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                    width: moderateScale(44),
                                    height: moderateScale(44)
                                }}
                            >
                                <TransactionHistoryIcon width={moderateScale(24)} height={moderateScale(24)} color={COLORS.secondaryColor} strokeWidth={1.5} />
                            </View>

                            <Text
                                className="font-semibold"
                                style={{
                                    color: COLORS.primaryTextColor,
                                    fontSize: moderateScale(14),
                                    marginTop: verticalScale(8)
                                }}
                            >
                                No Transactions Found
                            </Text>

                            <Text
                                className="font-medium text-center"
                                style={{
                                    color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                    fontSize: moderateScale(11),
                                    marginTop: verticalScale(3)
                                }}
                            >
                                {selectedCategory === "1"
                                    ? "Your wallet transactions will appear here."
                                    : "No transactions found in this category."
                                }
                            </Text>
                        </View>
                    )
                }
                ListHeaderComponent={
                    <>
                        <View
                            className="flex-row items-center overflow-hidden"
                            style={{
                                backgroundColor: COLORS.primaryColor,
                                borderRadius: moderateScale(22),
                                marginTop: verticalScale(10),
                                paddingHorizontal: scale(18),
                                paddingVertical: verticalScale(18)
                            }}
                        >
                            <View
                                className="flex-1 mt-1"
                                style={{ minWidth: 0 }}
                            >
                                <Text
                                    className="font-normal"
                                    style={{
                                        fontSize: moderateScale(12.5),
                                        color: hexToRgba(COLORS.primaryBackgroundColor, 0.8)
                                    }}
                                >
                                    Available Balance
                                </Text>

                                <View
                                    className="justify-center"
                                    style={{
                                        height: verticalScale(42),
                                        overflow: "hidden"
                                    }}
                                >
                                    {loading ? (
                                        <LottieView
                                            source={
                                                isDark ? require("@/assets/animations/Loading4.json") : require("@/assets/animations/Loading2.json")
                                            }
                                            autoPlay
                                            loop
                                            style={{
                                                width: moderateScale(90),
                                                height: verticalScale(40),
                                                transform: [
                                                    {
                                                        translateX: -moderateScale(10)
                                                    },
                                                    {
                                                        scale: 3.15
                                                    }
                                                ]
                                            }}
                                        />
                                    ) : (
                                        <Text
                                            className="tracking-wider font-black"
                                            numberOfLines={1}
                                            style={{
                                                fontSize: moderateScale(28.5),
                                                color: COLORS.primaryBackgroundColor
                                            }}
                                        >
                                            ₹{Number(wallet?.balance ?? 0).toFixed(2)}
                                        </Text>
                                    )}
                                </View>

                                <Text
                                    className="font-normal"
                                    style={{
                                        color: hexToRgba(COLORS.primaryBackgroundColor, 0.65),
                                        fontSize: moderateScale(11.5),
                                        marginTop: verticalScale(4)
                                    }}
                                >
                                    Wallet ID
                                </Text>

                                <Text
                                    className="font-semibold uppercase"
                                    numberOfLines={1}
                                    style={{
                                        color: isDark ? hexToRgba(COLORS.primaryBackgroundColor, 0.75) : COLORS.accentColor,
                                        fontSize: moderateScale(12.5),
                                        marginTop: verticalScale(3)
                                    }}
                                >
                                    {displayWalletId || "BFD-WALLET-000000"}
                                </Text>
                            </View>

                            <View
                                className="items-end justify-center"
                                style={{
                                    width: moderateScale(125),
                                    marginLeft: scale(6),
                                    marginRight: -moderateScale(15)
                                }}
                            >
                                <Image
                                    source={require("@/assets/images/BrotherWalletIllustration.png")}
                                    contentFit="contain"
                                    cachePolicy="memory-disk"
                                    style={{
                                        width: moderateScale(145),
                                        height: moderateScale(95)
                                    }}
                                />
                            </View>
                        </View>

                        <View className="flex-row items-start mt-5">
                            {WALLET_ACTIONS.map((item) => {
                                const Icon = item.icon

                                return (
                                    <View
                                        key={item.id}
                                        className="flex-1 items-center"
                                    >
                                        <TouchableOpacity
                                            activeOpacity={0.95}
                                            onPress={() =>
                                                preventDoublePress(() => {
                                                    if (!item.route) {
                                                        return
                                                    }

                                                    if (item.id === "history") {
                                                        router.push({
                                                            pathname: "/transaction-history",
                                                            params: {
                                                                walletId: wallet?.wallet_id ?? ""
                                                            }
                                                        })

                                                        return
                                                    }

                                                    router.push(item.route as any)
                                                })
                                            }
                                            className="rounded-full items-center justify-center"
                                            style={{
                                                backgroundColor: COLORS.secondaryBackgroundColor,
                                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                borderWidth: moderateScale(0.5),
                                                width: moderateScale(52),
                                                height: moderateScale(52)
                                            }}
                                        >
                                            <Icon width={moderateScale(24)} height={moderateScale(24)} color={COLORS.primaryColor} strokeWidth={item.strokeWidth}
                                                style={{ marginLeft: item.marginLeft ? moderateScale(4) : moderateScale(0) }}
                                            />
                                        </TouchableOpacity>

                                        <Text
                                            numberOfLines={1}
                                            className="font-semibold text-center"
                                            style={{
                                                color: COLORS.primaryTextColor,
                                                fontSize: moderateScale(12),
                                                marginTop: verticalScale(6)
                                            }}
                                        >
                                            {item.title}
                                        </Text>
                                    </View>
                                )
                            })}
                        </View>

                        <View
                            className="mt-6 p-3"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <View className='flex-row gap-3 items-center'>
                                <View
                                    className="items-center justify-center"
                                    style={{
                                        backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                        width: moderateScale(42),
                                        height: moderateScale(42),
                                        borderRadius: moderateScale(12)
                                    }}
                                >
                                    <CircleStarIcon width={scale(28)} height={scale(28)} color={COLORS.primaryColor} strokeWidth={1.5} /> 
                                </View>

                                <View className='justify-center flex-1'>
                                    <Text
                                        className='font-medium'
                                        style={{
                                            fontSize: moderateScale(12),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        Reward Points
                                    </Text>

                                    <Text
                                        className='font-extrabold'
                                        style={{
                                            fontSize: moderateScale(16),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        2,450
                                    </Text>
                                </View>

                                <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color={hexToRgba(COLORS.primaryTextColor, 0.75)} strokeWidth={2} />
                            </View>
                        </View>

                        <View
                            className="mt-3 p-3"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <View className='flex-row gap-3 items-center'>
                                <View
                                    className="items-center justify-center"
                                    style={{
                                        backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                        width: moderateScale(42),
                                        height: moderateScale(42),
                                        borderRadius: moderateScale(12)
                                    }}
                                >
                                    <WalletIcon width={scale(25)} height={scale(25)} color={COLORS.primaryColor} strokeWidth={1.5} /> 
                                </View>

                                <View className='justify-center flex-1'>
                                    <Text
                                        className='font-medium'
                                        style={{
                                            fontSize: moderateScale(12),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        Total Cashback
                                    </Text>

                                    <Text
                                        className='font-extrabold'
                                        style={{
                                            fontSize: moderateScale(16),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        ₹1,280
                                    </Text>
                                </View>

                                <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color={hexToRgba(COLORS.primaryTextColor, 0.75)} strokeWidth={2} />
                            </View>
                        </View>

                        <View
                            className="mt-3 p-3"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <View className='flex-row gap-3 items-center'>
                                <View
                                    className="items-center justify-center"
                                    style={{
                                        backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                        width: moderateScale(42),
                                        height: moderateScale(42),
                                        borderRadius: moderateScale(12)
                                    }}
                                >
                                    <RefundIcon width={scale(23)} height={scale(23)} color={COLORS.primaryColor} strokeWidth={1.5} /> 
                                </View>

                                <View className='justify-center flex-1'>
                                    <Text
                                        className='font-medium'
                                        style={{
                                            fontSize: moderateScale(12),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        Pending Refunds
                                    </Text>

                                    <Text
                                        className='font-extrabold'
                                        style={{
                                            fontSize: moderateScale(16),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        ₹380
                                    </Text>
                                </View>

                                <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color={hexToRgba(COLORS.primaryTextColor, 0.75)} strokeWidth={2} />
                            </View>
                        </View>

                        {/* <View
                            className="px-4 py-4 justify-center"
                            style={{
                                backgroundColor: COLORS.primaryColor,
                                borderRadius: moderateScale(22),
                                marginTop: verticalScale(18)
                            }}
                        >
                            <View className="flex-row items-center justify-between">
                                <View
                                    className="flex-row items-center justify-center gap-1"
                                    style={{
                                        backgroundColor: COLORS.accentLightColor,
                                        borderRadius: moderateScale(18),
                                        paddingRight: scale(6),
                                        paddingLeft: scale(4),
                                        paddingVertical: verticalScale(1)
                                    }}
                                >
                                    <CircleStarIcon width={moderateScale(18)} height={moderateScale(18)} color={COLORS.primaryColor} />

                                    <Text
                                        className="font-semibold uppercase"
                                        style={{
                                            fontSize: moderateScale(9),
                                            color: COLORS.primaryColor
                                        }}
                                    >
                                        Brothers Rewards
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    activeOpacity={0.95}
                                    onPress={() => 
                                        preventDoublePress(() => {
                                            router.push('/rewards-coupons')
                                        })
                                    }
                                    className="items-center justify-center"
                                    style={{
                                        backgroundColor: COLORS.accentLightColor,
                                        borderRadius: moderateScale(18),
                                        paddingHorizontal: scale(12),
                                        paddingVertical: verticalScale(5)
                                    }}
                                >
                                    <Text
                                        className="font-semibold uppercase"
                                        style={{
                                            fontSize: moderateScale(10),
                                            color: COLORS.primaryColor
                                        }}
                                    >
                                        Redeem
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            <Text
                                className='font-medium leading-5'
                                style={{
                                    color: hexToRgba(COLORS.primaryBackgroundColor, 0.85),
                                    fontSize: moderateScale(12),
                                    marginTop: verticalScale(10)
                                }}
                            >
                                You're
                                <Text
                                    className='font-medium'
                                    style={{
                                        fontSize: moderateScale(12),
                                        color: COLORS.accentColor
                                    }}
                                >
                                    {" "}550 points away{" "}
                                </Text>
                                from Platinum.
                            </Text>

                            <View
                                className="w-full justify-center"
                                style={{
                                    marginTop: verticalScale(14),
                                    height: moderateScale(8)
                                }}
                            >
                                <View
                                    className="absolute w-full"
                                    style={{
                                        backgroundColor: hexToRgba(COLORS.primaryBackgroundColor, 0.1),
                                        height: moderateScale(6),
                                        borderRadius: moderateScale(18)
                                    }}
                                />

                                <View
                                    className="absolute"
                                    style={{
                                        backgroundColor: COLORS.accentColor,
                                        width: `${safeProgress}%`,
                                        height: moderateScale(6),
                                        borderRadius: moderateScale(18)
                                    }}
                                />

                                <View
                                    className="absolute"
                                    style={{
                                        borderWidth: moderateScale(0.7),
                                        backgroundColor: COLORS.accentColor,
                                        borderColor: hexToRgba(COLORS.primaryBackgroundColor, 0.65),
                                        width: moderateScale(14),
                                        height: moderateScale(14),
                                        borderRadius: moderateScale(14),

                                        left: `${safeProgress}%`,

                                        transform: [
                                            {
                                                translateX: -moderateScale(6.5)
                                            }
                                        ]
                                    }}
                                />
                            </View>

                            <View
                                className="flex-row items-center justify-between"
                                style={{ marginTop: verticalScale(8) }}
                            >
                                <View className="flex-row items-center">
                                    <CircleStarIcon width={moderateScale(20)} height={moderateScale(20)} color={COLORS.accentColor} />

                                    <Text
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(11),
                                            color: COLORS.primaryBackgroundColor
                                        }}
                                    >
                                        {currentTier}{" "}
                                    </Text>

                                    <Text
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(9.5),
                                            color: hexToRgba(COLORS.primaryBackgroundColor, 0.65)
                                        }}
                                    >
                                        ({currentTierPoints.toLocaleString()})
                                    </Text>
                                </View>

                                <View className="flex-row items-center">
                                    <CircleStarIcon width={moderateScale(20)} height={moderateScale(20)} color="rgba(184, 137, 232, 0.90)" />

                                    <Text
                                        className="font-medium"
                                        style={{
                                            color: COLORS.primaryBackgroundColor,
                                            fontSize: moderateScale(11)
                                        }}
                                    >
                                        {nextTier}{" "}
                                    </Text>

                                    <Text
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(9.5),
                                            color: hexToRgba(COLORS.primaryBackgroundColor, 0.65)
                                        }}
                                    >
                                        ({nextTierPoints.toLocaleString()})
                                    </Text>
                                </View>
                            </View>
                        </View> */}

                        <View
                            className="flex-row items-center w-full"
                            style={{ marginTop: verticalScale(18) }}
                        >
                            <Text
                                className="font-semibold flex-1"
                                style={{
                                    fontSize: moderateScale(15),
                                    color: COLORS.primaryTextColor
                                }}
                            >
                                Recent Transactions
                            </Text>

                            <TouchableOpacity
                                activeOpacity={0.95}
                                onPress={() => 
                                    preventDoublePress(() => {
                                        router.push({
                                            pathname: "/transaction-history",
                                            params: {
                                                walletId: wallet?.wallet_id ?? ""
                                            }
                                        })
                                    })
                                }
                                className="items-center"
                            >
                                <Text
                                    className="font-medium"
                                    style={{
                                        fontSize: moderateScale(13),
                                        color: COLORS.primaryColor
                                    }}
                                >
                                    View All
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            horizontal
                            nestedScrollEnabled
                            directionalLockEnabled
                            showsHorizontalScrollIndicator={false}
                            className="-mx-5 mt-5 mb-2"
                            contentContainerStyle={{
                                paddingHorizontal: scale(14),
                                gap: scale(10)
                            }}
                        >
                            {TRANSACTIONS_CATEGORIES.map((category) => {
                                const isSelected = selectedCategory === category.id
                        
                                return (
                                    <TouchableOpacity
                                        key={category.id}
                                        activeOpacity={0.85}
                                        onPress={() => {
                                            setSelectedCategory(category.id)
                                        }}
                                        className="items-center justify-center"
                                        style={{
                                            backgroundColor: isSelected
                                                ? COLORS.primaryColor
                                                : hexToRgba(COLORS.softBackgroundColor, 0.75),
                                            borderRadius: moderateScale(18),
                                            paddingHorizontal: category.title === "All" ? scale(18) : scale(14),
                                            paddingVertical: verticalScale(7),
                                            borderWidth: 0.7,
                                            borderColor: isSelected ? COLORS.primaryColor : COLORS.softBackgroundColor
                                        }}
                                    >
                                        <Text
                                            className="font-semibold"
                                            style={{
                                                fontSize: moderateScale(13),
                                                color: isSelected ? COLORS.primaryBackgroundColor : COLORS.secondaryColor
                                            }}
                                        >
                                            {category.title}
                                        </Text>
                                    </TouchableOpacity>
                                )
                            })}
                        </ScrollView>
                    </>
                }
            />
        </SafeAreaView>
    )
}