import ReferIcon from '@/assets/icon/AddUserFilledIcon.svg'
import BackArrowIcon from '@/assets/icon/ArrowLeft.svg'
import BirthdayIcon from '@/assets/icon/CakeIcon.svg'
import ReviewIcon from '@/assets/icon/ChatFilledIcon.svg'
import CircleStarIcon from '@/assets/icon/CircleStarIcon.svg'
import CompassIcon from '@/assets/icon/CompassIcon.svg'
import CouponIcon from '@/assets/icon/CouponFilledIcon.svg'
import CrownIcon from '@/assets/icon/CrownIcon.svg'
import DateIcon from '@/assets/icon/DateFilledIcon.svg'
import DeliveryIcon from '@/assets/icon/DeliveryIcon.svg'
import DiamondIcon from '@/assets/icon/DiamondIcon.svg'
import LeafIcon from '@/assets/icon/LeafIcon.svg'
import ChallengeIcon from '@/assets/icon/MedalFilledIcon.svg'
import MoneyFilledIcon from '@/assets/icon/MoneyFilledIcon.svg'
import RefreshIcon from '@/assets/icon/RefundIcon.svg'
import RobotIcon from '@/assets/icon/RobotIcon.svg'
import PremiumBadgeIcon from '@/assets/icon/StarBadgeFilledIcon.svg'
import { default as FoodIcon, default as UtensilsIcon } from '@/assets/icon/UtensilIcon2.svg'
import SearchBar from '@/components/SearchBar'
import { Coupon, getAvailableCoupons, getCoupons, getMyRewardAccount, getMyRewardTransactions, RewardAccount, RewardTransaction, RewardTransactionType } from '@/Services/api-service'
import { useAuthStore } from '@/Stores/auth-store'
import { hexToRgba } from '@/utils/hexToRgba'
import * as Clipboard from "expo-clipboard"
import { Image } from 'expo-image'
import { router, useFocusEffect, useLocalSearchParams } from "expo-router"
import LottieView from 'lottie-react-native'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Pressable, ScrollView, StatusBar, Text, TouchableOpacity, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'
import { usePreventDoublePress } from '../hook/usePreventDoublePress'
import CouponCard, { CouponItem } from './Components/CouponCard'
import CouponRedeemPurchaseModal from './Components/CouponRedeemPurchaseModal '
import LoyaltyProgress from './Components/LoyaltyProgress'
import RewardActionsList from './Components/RewardActionsList'
import RewardAndCouponTabs from './Components/RewardAndCouponTabs'
import RewardCouponCard from './Components/RewardCouponCard'
import RewardStatsGrid from './Components/RewardStatsGrid'

const UPCOMING_EVENTS = [
    {
        id: "1",
        imageUrl: "https://res.cloudinary.com/dcdg3s1pf/image/upload/v1788079370/UpcomingEvent01_yawg59.png"
    },
    {
        id: "2",
        imageUrl: "https://res.cloudinary.com/dcdg3s1pf/image/upload/v1788079368/UpcomingEvent02_tzp5cp.png"
    },
    {
        id: "3",
        imageUrl: "https://res.cloudinary.com/dcdg3s1pf/image/upload/v1788079368/UpcomingEvent03_xhzele.png"
    },
    {
        id: "4",
        imageUrl: "https://res.cloudinary.com/dcdg3s1pf/image/upload/v1788079368/ChatGPT_Image_Aug_30_2026_02_07_06_PM_ukhbqw.png"
    }
]

const brothersPlus = {
    id: "brothers_plus",
    title: "Brothers Plus",
    description: "Earn 2x points on all",
    icon: PremiumBadgeIcon,
}

const COUPONS_CATEGORIES = [
    {
        id: "1",
        title: "All",
        icon: null
    },
    {
        id: "2",
        title: "Food",
        icon: FoodIcon
    },
    {
        id: "3",
        title: "Delivery",
        icon: DeliveryIcon
    },
    {
        id: "4",
        title: "Cashback",
        icon: MoneyFilledIcon
    }
]

const LOYALTY_TIERS = [
    {
        id: "1",
        title: "Bronze",
        subtitle: "Foodie",
        points: 1000,
        icon: LeafIcon,

        iconColor: "#FF6B1A",
        borderColor: "rgba(255, 107, 26, 0.40)",
        backgroundColor: "rgba(255, 107, 26, 0.08)"
    },
    {
        id: "2",
        title: "Silver",
        subtitle: "Explorer",
        points: 2500,
        icon: CompassIcon,

        iconColor: "#6E7F99",
        borderColor: "rgba(110, 127, 153, 0.40)",
        backgroundColor: "rgba(110, 127, 153, 0.08)"
    },
    {
        id: "3",
        title: "Gold",
        subtitle: "Gourmet",
        points: 5000,
        icon: UtensilsIcon,

        iconColor: "#C58A00",
        borderColor: "rgba(197, 138, 0, 0.40)",
        backgroundColor: "rgba(197, 138, 0, 0.08)"
    },
    {
        id: "4",
        title: "Platinum",
        subtitle: "VIP",
        points: 8000,
        icon: DiamondIcon,

        iconColor: "#B889E8",
        borderColor: "rgba(184, 137, 232, 0.40)",
        backgroundColor: "rgba(184, 137, 232, 0.08)"
    }
] as const

export default function RewardsAndCouponsScreen(){
    const {showToast} = useToast()
    const { COLORS, isDark } = useAppTheme()
    const preventDoublePress = usePreventDoublePress()
    const user = useAuthStore(state => state.user)

    const rewardActions = [
        {
            id: "order_food",
            title: "Order Food",
            description: "+10 pts per ₹100 spent",
            badge: "Always Active",
            icon: FoodIcon,
        },
        {
            id: "write_review",
            title: "Write Review",
            description: "+50 pts per review",
            icon: ReviewIcon,
        },
        {
            id: "refer_friend",
            title: "Refer Friend",
            description: "+100 pts per referral",
            icon: ReferIcon,
        },
        {
            id: "birthday_bonus",
            title: "Birthday Bonus",
            description: user?.dateOfBirth
                ? "+250 pts on your day"
                : "Add your date of birth to unlock +250 bonus points",
            icon: BirthdayIcon,
        },
        {
            id: "complete_challenges",
            title: "Complete Challenges",
            description: "+500 pts for milestones",
            icon: ChallengeIcon,
        }
    ]

    const [search, setsearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [selectedCategory, setSelectedCategory] = useState("1")

    const params = useLocalSearchParams<{
        tab?: "rewards" | "coupons"
        section?: "redeem" | "purchase"
    }>()
    
    const [activeTab, setActiveTab] = useState<"rewards" | "coupons">(
        params.tab === "coupons" ? "coupons" : "rewards"
    )

    const [rewardAccount, setRewardAccount] = useState<RewardAccount | null>(null)
    const [loadingRewards, setLoadingRewards] = useState(false)

    const fetchRewardAccount = useCallback(async () => {
        try {
            setLoadingRewards(true)

            const res = await getMyRewardAccount()

            console.log("Reward account response:", res.data)

            if (!res.data.success) {
                showToast(res.data.message || "Unable to fetch reward account", "warning")

                return
            }

            setRewardAccount(res.data.data ?? null)
        } catch (error: any) {
            console.log("Reward account error:", error)

            showToast(error?.response?.data?.message || error?.message ||
                "Unable to fetch reward account", "warning"
            )
        } finally {
            setLoadingRewards(false)
        }
    }, [])

    const rewardStats = useMemo(() => {
        const lifetimePoints = rewardAccount?.total_earning ?? 0
        const availablePoints = rewardAccount?.balance ?? 0
        const redeemedPoints = Math.max(lifetimePoints - availablePoints, 0)

        return [
            {
                id: "2",
                title: "Lifetime Points",
                value: lifetimePoints.toLocaleString(),
                icon: CircleStarIcon,
                size: 25
            },
            {
                id: "3",
                title: "Points Redeemed",
                value: redeemedPoints.toLocaleString(),
                icon: RefreshIcon,
                size: 21
            }
        ]
    }, [rewardAccount])

    const [transactions, setTransactions] = useState<RewardTransaction[]>([])
    const [loadingTransactions, setLoadingTransactions] = useState(false)

    const fetchRewardTransactions = useCallback(async () => {
        try {
            setLoadingTransactions(true)

            const res = await getMyRewardTransactions({
                skip: 0,
                limit: 10
            })

            //console.log("Reward transactions response:", res.data)

            const {transactions: newTransactions } = res.data.data

            setTransactions((newTransactions ?? []).slice(0, 10))
        } catch (error: any) {
            console.log("Reward transactions error:", error)

            showToast(error?.response?.data?.message || error?.message ||
                "Unable to fetch reward transactions", "warning"
            )
        } finally {
            setLoadingTransactions(false)
        }
    }, [])

    useFocusEffect(
        useCallback(() => {
            Promise.allSettled([
                fetchRewardAccount(),
                fetchRewardTransactions()
            ])
        }, [
            fetchRewardAccount,
            fetchRewardTransactions
        ])
    )
    const getTransactionTitle = (type: RewardTransactionType) => {
        switch (type) {
            case "EARN":
                return "Points Earned"

            case "COUPON_PURCHASE":
                return "Coupon Redeemed"

            case "REFUND":
                return "Points Refunded"

            case "ADJUSTMENT":
                return "Points Adjustment"

            default:
                return "Reward Transaction"
        }
    }

    const isCreditTransaction = (item: RewardTransaction) => {
        if (item.transaction_type === "COUPON_PURCHASE") {
            return false
        }

        return item.points >= 0
    }

    const formatTransactionDate = (date: string) => {
        return new Date(date).toLocaleString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            }
        )
    }

    const rewardsListRef = useRef<FlatList>(null)
    const [redeemSectionY, setRedeemSectionY] = useState<number | null>(null)
    const [purchaseSectionY, setPurchaseSectionY] = useState<number | null>(null)

    useEffect(() => {
        if (params.tab !== "rewards" || activeTab !== "rewards") {
            return
        }

        let sectionY: number | null = null

        if (params.section === "redeem") {
            sectionY = redeemSectionY
        }

        if (params.section === "purchase") {
            sectionY = purchaseSectionY
        }

        if (sectionY === null) {
            return
        }

        requestAnimationFrame(() => {
            rewardsListRef.current?.scrollToOffset({
                offset: Math.max(0, sectionY - verticalScale(12)),
                animated: true
            })
        })
    }, [
        params.tab,
        params.section,
        activeTab,
        redeemSectionY,
        purchaseSectionY
    ])

    const [rewardCoupons, setRewardCoupons] = useState<Coupon[]>([])
    const [moneyCoupons, setMoneyCoupons] = useState<Coupon[]>([])
    const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([])

    const [loadingRewardCoupons, setLoadingRewardCoupons] = useState(false)
    const [loadingAvailableCoupons, setLoadingAvailableCoupons] = useState(false)

    const [rewardCouponsLoaded, setRewardCouponsLoaded] = useState(false)
    const [availableCouponsLoaded, setAvailableCouponsLoaded] = useState(false)

    const fetchingRewardsRef = useRef(false)
    const fetchingAvailableRef = useRef(false)

    const fetchCouponsByTab = useCallback(async (tab: "rewards" | "coupons") => {
        if (tab === "rewards") {
            if (fetchingRewardsRef.current) {
                return
            }

            try {
                fetchingRewardsRef.current = true
                setLoadingRewardCoupons(true)

                const res = await getCoupons(0, 50)

                console.log("Reward coupons response:", res.data)

                if (!res.data.success) {
                    showToast(res.data.message || "Unable to fetch reward coupons", "warning")

                    return
                }

                const data: Coupon[] = res.data.data ?? []

                const rewards = data.filter(item => item.purchase_method === "REWARD_POINTS")

                const money = data.filter(item => item.purchase_method === "MONEY")

                setRewardCoupons(rewards)
                setMoneyCoupons(money)

                setRewardCouponsLoaded(true)
            } catch (error: any) {
                console.log("Reward coupons error:", error)

                showToast(error?.response?.data?.message || error?.message ||
                    "Unable to fetch reward coupons",
                    "warning"
                )
            } finally {
                fetchingRewardsRef.current = false
                setLoadingRewardCoupons(false)
            }

            return
        }

        if (fetchingAvailableRef.current) {
            return
        }

        try {
            fetchingAvailableRef.current = true
            setLoadingAvailableCoupons(true)

            const res = await getAvailableCoupons()

            console.log("Available coupons response:", res.data)

            if (!res.data.success) {
                showToast(res.data.message || "Unable to fetch available coupons", "warning")

                return
            }

            setAvailableCoupons(res.data.data ?? [])

            setAvailableCouponsLoaded(true)
        } catch (error: any) {
            console.log("Available coupons error:", error)

            showToast(error?.response?.data?.message || error?.message ||
                "Unable to fetch available coupons",
                "warning"
            )
        } finally {
            fetchingAvailableRef.current = false
            setLoadingAvailableCoupons(false)
        }
    },[])

    const mapAvailableCoupon = (coupon: Coupon): CouponItem => {
        const validTo = new Date(coupon.valid_to) 
        const isExpired = validTo.getTime() < Date.now()

        const formattedExpiry =
            validTo.toLocaleDateString(
                "en-IN",
                {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                }
            )

        return {
            id: coupon.id,
            code: coupon.code,
            title: coupon.title,
            description: coupon.description,
            note: isExpired
                ? `Expired on ${formattedExpiry}`
                : `Valid until ${formattedExpiry}`,
            noteType: "expiry",
            featured: coupon.purchase_method === "REWARD_POINTS",
            purchaseMethod: coupon.purchase_method,
            pointsRequired: coupon.points_required,
            moneyPrice: Number(coupon.money_price),
            isActive: coupon.is_active,
            isExpired
        }
    }

    useEffect(() => {
        fetchCouponsByTab(activeTab)
    }, [activeTab, fetchCouponsByTab])

    const handleCouponAction = useCallback((coupon: Coupon) => {
        setSelectedCoupon(coupon)
        setShowCouponModal(true)
    }, [])

    const handleCopyCoupon = useCallback(async (code: string) => {
        try {
            await Clipboard.setStringAsync(code)

            showToast(`Coupon code copied`, "success")
        } catch (error) {
            console.log("Copy coupon error:", error)

            showToast("Unable to copy coupon code", "warning")
        }
    },[])

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search)
        }, 400)

        return () => clearTimeout(timer)
    }, [search])
    
    const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null)
    const [showCouponModal, setShowCouponModal] = useState(false)

    const currentLoyaltyTier = [...LOYALTY_TIERS]
        .reverse()
        .find((tier) => rewardAccount?.highest_points ?? 0 >= tier.points) ?? null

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
                        Rewards & Coupons
                    </Text>
                                        
                    <Text
                        className="font-medium"
                        style={{
                            fontSize: moderateScale(11),
                            color: hexToRgba(COLORS.primaryTextColor, 0.65)
                        }}
                    >
                        Explore your rewards and available coupons.
                    </Text>
                </View>
            </View>

            <FlatList
                ref={rewardsListRef}
                data={[{}]}
                renderItem={null}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="none"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: scale(14),
                    paddingBottom: verticalScale(25)
                }}
                ListHeaderComponent={
                    <>
                        <View
                            className="px-4 py-4 items-center flex-row gap-2"
                            style={{
                                backgroundColor: COLORS.primaryColor,
                                borderRadius: moderateScale(22),
                                marginTop: verticalScale(10)
                            }}
                        >
                            <View className='justify-center flex-1 items-start'>
                                <View
                                    className='flex-row items-center justify-center'
                                    style={{
                                        backgroundColor: COLORS.accentLightColor,
                                        borderRadius: moderateScale(18),
                                        paddingRight: scale(8),
                                        paddingLeft: scale(4),
                                        paddingVertical: verticalScale(1)
                                    }}
                                >
                                    <CircleStarIcon
                                        width={moderateScale(19)}
                                        height={moderateScale(19)}
                                        color={isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor}
                                    />

                                    <Text
                                        className='font-semibold uppercase'
                                        style={{
                                            fontSize: moderateScale(9),
                                            color: isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor
                                        }}
                                    >
                                        Brothers rewards
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    activeOpacity={0.95}
                                    onPress={() => 
                                        preventDoublePress(() => {
                                            router.push('/reward-points-purchase')
                                        })
                                    }
                                    className=" absolute flex-row items-center justify-center gap-1"
                                    style={{
                                        top: moderateScale(1),
                                        right: moderateScale(1),
                                        backgroundColor: COLORS.accentLightColor,
                                        paddingRight: scale(10),
                                        paddingLeft: scale(10),
                                        paddingVertical: verticalScale(6),
                                        borderRadius: moderateScale(18)
                                    }}
                                >
                                    {/* <PlusIcon
                                        width={moderateScale(15)}
                                        height={moderateScale(15)}
                                        color={isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor}
                                        strokeWidth={2}
                                    /> */}

                                    <Text
                                        className="font-semibold"
                                        style={{
                                            color: isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor,
                                            fontSize: moderateScale(11)
                                        }}
                                    >
                                        Buy Points
                                    </Text>
                                </TouchableOpacity>

                                <Text
                                    className='font-normal ml-2'
                                    style={{
                                        color: hexToRgba(COLORS.primaryBackgroundColor, 0.8),
                                        fontSize: moderateScale(14),
                                        marginTop: verticalScale(10)
                                    }}
                                >
                                    Current Balance
                                </Text>

                                <View
                                    className="justify-center"
                                    style={{
                                        height: verticalScale(42),
                                        overflow: "hidden"
                                    }}
                                >
                                    {loadingRewards ? (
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
                                                        scale: 2.75
                                                    }
                                                ]
                                            }}
                                        />
                                    ) : (
                                        <Text
                                            className='tracking-wider font-black ml-2'
                                            style={{
                                                color: COLORS.primaryBackgroundColor,
                                                fontSize: moderateScale(28)
                                            }}
                                        >
                                            {rewardAccount?.balance ?? 0}

                                            <Text
                                                className='font-medium self-end'
                                                style={{
                                                    fontSize: moderateScale(16),
                                                    color: isDark ? hexToRgba(COLORS.primaryBackgroundColor, 0.75) : COLORS.accentColor
                                                }}
                                            >
                                                {" "}Points
                                            </Text>
                                        </Text>
                                    )}
                                </View>
                                
                                <View className='flex-row justify-center gap-3'>
                                    <View
                                        className='flex-row items-center justify-center gap-1'
                                        style={{
                                            backgroundColor: hexToRgba(COLORS.primaryBackgroundColor, 0.15),
                                            borderRadius: moderateScale(18),
                                            paddingRight: scale(8),
                                            paddingLeft: scale(6),
                                            paddingVertical: verticalScale(1)
                                        }}
                                    >
                                        <CrownIcon
                                            width={moderateScale(19)}
                                            height={moderateScale(19)}
                                            color={isDark ? hexToRgba(COLORS.primaryBackgroundColor, 0.55) : COLORS.accentLightColor}
                                        />

                                        <Text
                                            className='font-semibold'
                                            style={{
                                                fontSize: moderateScale(9),
                                                color: COLORS.primaryBackgroundColor
                                            }}
                                        >
                                            {currentLoyaltyTier
                                                ? `${currentLoyaltyTier.title} Member`
                                                : "New Member"
                                            }
                                        </Text>
                                    </View>

                                    <View
                                        className='flex-row items-center justify-center'
                                        style={{
                                            backgroundColor: hexToRgba(COLORS.primaryBackgroundColor, 0.15),
                                            gap: moderateScale(4),
                                            borderRadius: moderateScale(18),
                                            paddingRight: scale(8),
                                            paddingLeft: scale(6),
                                            paddingVertical: verticalScale(1)
                                        }}
                                    >
                                        <DateIcon
                                            width={moderateScale(16)}
                                            height={moderateScale(16)}
                                            color={isDark ? hexToRgba(COLORS.primaryBackgroundColor, 0.55) : COLORS.accentLightColor}
                                        />

                                        <Text
                                            className='font-semibold'
                                            style={{
                                                fontSize: moderateScale(9),
                                                color: COLORS.primaryBackgroundColor
                                            }}
                                        >
                                            Member Since, July 2026
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        </View>

                        <LoyaltyProgress
                            currentPoints={rewardAccount?.balance ?? 0}
                            highestPoints={rewardAccount?.highest_points ?? 0}
                        />

                        <View
                            className="px-5 py-5 mb-5"
                            style={{
                                backgroundColor: COLORS.primaryColor,
                                borderRadius: moderateScale(22),
                                marginTop: verticalScale(14)
                            }}
                        >
                            <View className='flex-row gap-2 items-center '>
                                <RobotIcon
                                    width={moderateScale(21)}
                                    height={moderateScale(21)}
                                    color={isDark ? COLORS.primaryBackgroundColor : COLORS.accentColor}
                                />

                                <Text 
                                    className='font-semibold'
                                    style={{
                                        fontSize: moderateScale(12.5),
                                        color: isDark ? COLORS.primaryBackgroundColor : COLORS.accentColor
                                    }}    
                                >
                                    AI Smart Goal
                                </Text>
                            </View>

                            <Text
                                className='font-medium leading-5'
                                style={{
                                    color: hexToRgba(COLORS.primaryBackgroundColor, 0.75),
                                    fontSize: moderateScale(11),
                                    marginTop: verticalScale(6)
                                }}
                            >
                                You're only
                                <Text
                                    className='font-medium'
                                    style={{
                                        fontSize: moderateScale(11),
                                        color: isDark ? COLORS.primaryBackgroundColor : COLORS.accentColor
                                    }}
                                >
                                    {" "}550 points away{" "}
                                </Text>
                                from
                                Platinum. Order ₹800 this week to
                                unlock Premium Benefits.
                            </Text>
                        </View>

                        <RewardAndCouponTabs activeTab={activeTab} onChange={setActiveTab} />

                        {activeTab === "rewards" ? (
                            <>
                                <View
                                    style={{ marginTop: verticalScale(14) }}
                                >
                                    <RewardStatsGrid data={rewardStats} loading={loadingRewards} />
                                </View>
        
                                <Text
                                    className="font-semibold mt-3 mb-3"
                                    style={{
                                        fontSize: moderateScale(15),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    How to Earn
                                </Text>
        
                                <RewardActionsList
                                    data={rewardActions}
                                    brothersPlus={brothersPlus}
                                    hasDateOfBirth={!!user?.dateOfBirth}
                                    onPress={item => {
                                        console.log("Pressed:", item.id)
                                    }}
                                    onUnlockBirthday={() => {
                                        router.push("/edit-profile")
                                    }}
                                />

                                <View
                                    onLayout={(event) => {
                                        setRedeemSectionY(event.nativeEvent.layout.y)
                                    }}
                                >
                                    <Text
                                        className="font-semibold mt-6 mb-3"
                                        style={{
                                            fontSize: moderateScale(15),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        Redeem Points
                                    </Text>

                                    {loadingRewardCoupons ? (
                                        <View
                                            className="items-center justify-center"
                                            style={{ height: verticalScale(150) }}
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
                                    ) : rewardCouponsLoaded && rewardCoupons.length === 0 ? (
                                        <View
                                            className="items-center justify-center"
                                            style={{
                                                backgroundColor: COLORS.secondaryBackgroundColor,
                                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                borderWidth: moderateScale(0.5),
                                                borderRadius: moderateScale(20),
                                                paddingHorizontal: scale(20),
                                                paddingVertical: verticalScale(24),
                                                marginTop: verticalScale(12)
                                            }}
                                        >
                                            <View
                                                className='rounded-full items-center justify-center'
                                                style={{
                                                    backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                                    width: moderateScale(46),
                                                    height: moderateScale(46)
                                                }}
                                            >
                                                <CircleStarIcon width={moderateScale(30)} height={moderateScale(30)} color={COLORS.secondaryColor} />
                                            </View>

                                            <Text
                                                className="font-semibold"
                                                style={{
                                                    color: COLORS.primaryTextColor,
                                                    fontSize: moderateScale(14),
                                                    marginTop: verticalScale(8)
                                                }}
                                            >
                                                No Rewards Available
                                            </Text>

                                            <Text
                                                className="font-medium text-center"
                                                style={{
                                                    color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                                    fontSize: moderateScale(11),
                                                    marginTop: verticalScale(3)
                                                }}
                                            >
                                                New reward coupons will appear here.
                                            </Text>
                                        </View>
                                    ) : (
                                        <View style={{ gap: verticalScale(12) }}>
                                            {rewardCoupons.map((coupon) => {
                                                const mappedCoupon = mapAvailableCoupon(coupon)

                                                return (
                                                    <RewardCouponCard
                                                        key={coupon.id}
                                                        item={mappedCoupon}
                                                        onRedeem={() => {
                                                            handleCouponAction(coupon)
                                                        }}
                                                    />
                                                )
                                            })}
                                        </View>
                                    )}
                                </View>

                                <View
                                    onLayout={(event) => {
                                        setPurchaseSectionY(event.nativeEvent.layout.y)
                                    }}
                                    style={{ marginTop: verticalScale(20) }}
                                >
                                    {!loadingRewardCoupons && moneyCoupons.length > 0 && (
                                        <>
                                            <Text
                                                className="font-semibold mb-3"
                                                style={{
                                                    fontSize: moderateScale(15),
                                                    color: COLORS.primaryTextColor
                                                }}
                                            >
                                                Purchase Coupons
                                            </Text>

                                            <View style={{ gap: verticalScale(12) }}>
                                                {moneyCoupons.map((coupon) => {
                                                    const mappedCoupon = mapAvailableCoupon(coupon)

                                                    return (
                                                        <RewardCouponCard
                                                            key={coupon.id}
                                                            item={mappedCoupon}
                                                            onPurchase={() => {
                                                                handleCouponAction(coupon)
                                                            }}
                                                        />
                                                    )
                                                })}
                                            </View>
                                        </>
                                    )}
                                </View>

                                <View
                                    style={{ marginTop: verticalScale(20) }}
                                >
                                    <View className="flex-row items-center">
                                        <Text
                                            className="font-semibold flex-1"
                                            style={{
                                                fontSize: moderateScale(15),
                                                color: COLORS.primaryTextColor
                                            }}
                                        >
                                            Reward History
                                        </Text>

                                        {transactions.length > 0 && (
                                            <Pressable
                                                onPress={() => 
                                                    preventDoublePress(() => {
                                                        router.push('/rewards-transaction')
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
                                            </Pressable>
                                        )}
                                    </View>

                                    {loadingTransactions ? (
                                        <View
                                            className="items-center justify-center"
                                            style={{ height: verticalScale(150) }}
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
                                    ) : transactions.length === 0 ? (
                                        <View
                                            className="items-center justify-center"
                                            style={{
                                                backgroundColor: COLORS.secondaryBackgroundColor,
                                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                borderWidth: moderateScale(0.5),
                                                borderRadius: moderateScale(20),
                                                paddingHorizontal: scale(20),
                                                paddingVertical: verticalScale(24),
                                                marginTop: verticalScale(12)
                                            }}
                                        >
                                            <View
                                                className="items-center justify-center rounded-full"
                                                style={{
                                                    width: moderateScale(46),
                                                    height: moderateScale(46),
                                                    backgroundColor: hexToRgba(COLORS.accentColor, 0.15)
                                                }}
                                            >
                                                <CircleStarIcon width={moderateScale(28)} height={moderateScale(28)} color={COLORS.secondaryColor} />
                                            </View>

                                            <Text
                                                className="font-semibold"
                                                style={{
                                                    fontSize: moderateScale(14),
                                                    color: COLORS.primaryTextColor,
                                                    marginTop: verticalScale(8)
                                                }}
                                            >
                                                No Reward History
                                            </Text>

                                            <Text
                                                className="font-medium text-center"
                                                style={{
                                                    fontSize: moderateScale(11),
                                                    color: hexToRgba(COLORS.primaryTextColor, 0.7),
                                                    marginTop: verticalScale(3)
                                                }}
                                            >
                                                Your reward transactions will appear here.
                                            </Text>
                                        </View>
                                    ) : (
                                        <View
                                            style={{
                                                marginTop: verticalScale(12),
                                                gap: verticalScale(10)
                                            }}
                                        >
                                            {transactions.map((item) => {
                                                const isCredit = isCreditTransaction(item)

                                                return (
                                                    <View
                                                        key={item.id}
                                                        className="flex-row items-center"
                                                        style={{
                                                            backgroundColor: COLORS.secondaryBackgroundColor,
                                                            borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                            borderWidth: moderateScale(0.5),
                                                            borderRadius: moderateScale(18),
                                                            paddingHorizontal: scale(12),
                                                            paddingVertical: verticalScale(11),
                                                            gap: scale(10)
                                                        }}
                                                    >
                                                        <View
                                                            className="items-center justify-center rounded-full"
                                                            style={{
                                                                width: moderateScale(42),
                                                                height: moderateScale(42),
                                                                backgroundColor: hexToRgba(COLORS.accentColor, 0.15)
                                                            }}
                                                        >
                                                            <CircleStarIcon
                                                                width={moderateScale(26)}
                                                                height={moderateScale(26)}
                                                                color={COLORS.secondaryColor}
                                                            />
                                                        </View>

                                                        <View className="flex-1">
                                                            <Text
                                                                numberOfLines={1}
                                                                className="font-semibold"
                                                                style={{
                                                                    fontSize: moderateScale(13),
                                                                    color: COLORS.primaryTextColor
                                                                }}
                                                            >
                                                                {getTransactionTitle(item.transaction_type)}
                                                            </Text>

                                                            <Text
                                                                numberOfLines={2}
                                                                className="font-medium"
                                                                style={{
                                                                    fontSize: moderateScale(10),
                                                                    color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                                                    marginTop: verticalScale(2)
                                                                }}
                                                            >
                                                                {item.description.trim()}
                                                            </Text>

                                                            <Text
                                                                className="font-medium"
                                                                style={{
                                                                    fontSize: moderateScale(9),
                                                                    color: hexToRgba(COLORS.primaryTextColor, 0.65),
                                                                    marginTop: verticalScale(3)
                                                                }}
                                                            >
                                                                {formatTransactionDate(item.created_at)}
                                                            </Text>
                                                        </View>

                                                        <Text
                                                            className="font-bold"
                                                            style={{
                                                                fontSize: moderateScale(13),
                                                                color: isCredit
                                                                    ? COLORS.activeStatusTextColor
                                                                    : COLORS.dangerTextColor
                                                            }}
                                                        >
                                                            {isCredit ? "+" : "-"}
                                                            {Math.abs(item.points)} pts
                                                        </Text>
                                                    </View>
                                                )
                                            })}
                                        </View>
                                    )}
                                </View>

                                <Text
                                    className="font-semibold mt-5"
                                    style={{
                                        fontSize: moderateScale(15),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    Achievement Badges
                                </Text>

                                <ScrollView
                                    horizontal
                                    nestedScrollEnabled
                                    directionalLockEnabled
                                    showsHorizontalScrollIndicator={false}
                                    className="-mx-5 mt-2"
                                    contentContainerStyle={{
                                        paddingHorizontal: scale(14),
                                        gap: scale(6),
                                        paddingTop: verticalScale(10)
                                    }}
                                >
                                    {LOYALTY_TIERS.map((item) => {
                                        const Icon = item.icon
                                        const isUnlocked = rewardAccount?.highest_points ?? 0 >= item.points
                                        const isCurrentTier = currentLoyaltyTier?.id === item.id
                                        const isLocked = !isUnlocked

                                        return (
                                            <View
                                                key={item.id}
                                                className="items-center"
                                                style={{
                                                    width: moderateScale(78),
                                                    opacity: isLocked ? 0.45 : 1
                                                }}
                                            >
                                                <View className="relative">
                                                    <View
                                                        className="items-center justify-center"
                                                        style={{
                                                            width: moderateScale(62),
                                                            height: moderateScale(62),
                                                            borderRadius: moderateScale(31),
                                                            borderWidth: isCurrentTier ? moderateScale(2.5) : moderateScale(2),
                                                            borderColor: isLocked
                                                                ? hexToRgba(COLORS.primaryTextColor, 0.15)
                                                                : item.borderColor,
                                                            backgroundColor: isLocked
                                                                ? hexToRgba(COLORS.primaryTextColor, 0.05)
                                                                : item.backgroundColor
                                                        }}
                                                    >
                                                        <Icon
                                                            width={moderateScale(25)}
                                                            height={moderateScale(25)}
                                                            color={
                                                                isLocked
                                                                    ? hexToRgba(COLORS.primaryTextColor, 0.35)
                                                                    : item.iconColor
                                                            }
                                                            strokeWidth={1.8}
                                                        />
                                                    </View>

                                                    {isCurrentTier && (
                                                        <View
                                                            className="absolute items-center justify-center"
                                                            style={{
                                                                backgroundColor: item.iconColor,
                                                                top: -verticalScale(4),
                                                                alignSelf: "center",
                                                                paddingHorizontal: scale(7),
                                                                paddingVertical: verticalScale(2),
                                                                borderRadius: moderateScale(10)
                                                            }}
                                                        >
                                                            <Text
                                                                className="font-bold uppercase"
                                                                style={{
                                                                    color: "#FFFFFF",
                                                                    fontSize: moderateScale(7.5)
                                                                }}
                                                            >
                                                                Current
                                                            </Text>
                                                        </View>
                                                    )}
                                                </View>

                                                <Text
                                                    className="font-semibold text-center"
                                                    style={{
                                                        color: isLocked
                                                            ? hexToRgba(COLORS.primaryTextColor, 0.45)
                                                            : COLORS.primaryTextColor,
                                                        fontSize: moderateScale(12),
                                                        marginTop: verticalScale(4)
                                                    }}
                                                >
                                                    {item.title}
                                                </Text>

                                                <Text
                                                    numberOfLines={1}
                                                    className="font-medium text-center"
                                                    style={{
                                                        color: isLocked
                                                            ? hexToRgba(COLORS.primaryTextColor, 0.35)
                                                            : hexToRgba(COLORS.primaryTextColor, 0.75),
                                                        fontSize: moderateScale(10),
                                                        marginTop: verticalScale(2)
                                                    }}
                                                >
                                                    {item.subtitle}
                                                </Text>

                                                <Text
                                                    className="font-medium text-center"
                                                    style={{
                                                        color: isLocked
                                                            ? hexToRgba(COLORS.primaryTextColor, 0.35)
                                                            : item.iconColor,

                                                        fontSize: moderateScale(8.5),
                                                        marginTop: verticalScale(2)
                                                    }}
                                                >
                                                    {item.points.toLocaleString()} pts
                                                </Text>
                                            </View>
                                        )
                                    })}
                                </ScrollView>
                            </>
                        ) : (
                            <>
                                <View
                                    style={{
                                        marginTop: verticalScale(14),
                                        marginBottom: verticalScale(10)
                                    }}
                                >
                                    <SearchBar
                                        value={search}
                                        onChangeText={setsearch}
                                        placeholder="Search coupon code"
                                    />
                                </View>

                                <ScrollView
                                    horizontal
                                    nestedScrollEnabled
                                    directionalLockEnabled
                                    showsHorizontalScrollIndicator={false}
                                    className="-mx-5 mt-1"
                                    contentContainerStyle={{
                                        paddingHorizontal: scale(14),
                                        gap: scale(10)
                                    }}
                                >
                                    {COUPONS_CATEGORIES.map((category) => {
                                        const isSelected = selectedCategory === category.id
                                        const Icon = category.icon
                                
                                        return (
                                            <TouchableOpacity
                                                key={category.id}
                                                activeOpacity={0.85}
                                                onPress={() => setSelectedCategory(category.id)}
                                                className="flex-row gap-2 items-center justify-center"
                                                style={{
                                                    backgroundColor: isSelected
                                                        ? COLORS.primaryColor
                                                        : hexToRgba(COLORS.softBackgroundColor, 0.75),
                                                    borderRadius: moderateScale(18),
                                                    paddingHorizontal: scale(14),
                                                    paddingVertical: verticalScale(7),
                                                    borderWidth: 0.7,
                                                    borderColor: isSelected ? COLORS.primaryColor : COLORS.softBackgroundColor
                                                }}
                                            >
                                                {Icon && (
                                                    <Icon width={moderateScale(17)} height={moderateScale(17)} color={isSelected ? COLORS.primaryBackgroundColor : COLORS.secondaryColor} />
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
                                            </TouchableOpacity>
                                        )
                                    })}
                                </ScrollView>

                                <Text
                                    className="font-semibold mt-5 mb-4"
                                    style={{
                                        fontSize: moderateScale(15),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    Active Coupons
                                </Text>

                                {loadingAvailableCoupons ? (
                                    <View
                                        className="items-center justify-center"
                                        style={{ height: verticalScale(150) }}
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
                                ) : availableCouponsLoaded && availableCoupons.length === 0 ? (
                                    <View
                                        className="items-center justify-center"
                                        style={{
                                            backgroundColor: COLORS.secondaryBackgroundColor,
                                            borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                            borderWidth: moderateScale(0.5),
                                            borderRadius: moderateScale(20),
                                            paddingHorizontal: scale(20),
                                            paddingVertical: verticalScale(24)
                                        }}
                                    >
                                        <View
                                            className='rounded-full items-center justify-center'
                                            style={{
                                                backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                                width: moderateScale(46),
                                                height: moderateScale(46)
                                            }}
                                        >
                                            <CouponIcon width={moderateScale(28)} height={moderateScale(28)} color={COLORS.secondaryColor} />
                                        </View>

                                        <Text
                                            className="font-semibold"
                                            style={{
                                                color: COLORS.primaryTextColor,
                                                fontSize: moderateScale(14),
                                                marginTop: verticalScale(8)
                                            }}
                                        >
                                            No Coupons Available
                                        </Text>

                                        <Text
                                            className="font-medium text-center"
                                            style={{
                                                color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                                fontSize: moderateScale(11),
                                                marginTop: verticalScale(3)
                                            }}
                                        >
                                            New offers and coupons will appear here.
                                        </Text>
                                    </View>
                                ) : (
                                    <View style={{ gap: verticalScale(12) }}>
                                        {availableCoupons.map(coupon => {
                                            const item = mapAvailableCoupon(coupon)

                                            return (
                                                <CouponCard
                                                    key={coupon.id}
                                                    item={item}
                                                    onApply={item => {
                                                        console.log("Apply:", item.code)
                                                    }}
                                                    onCopy={(coupon) => {handleCopyCoupon(coupon.id)}}
                                                />
                                            )
                                        })}
                                    </View>
                                )}

                                <View
                                    className="px-5 py-5"
                                    style={{
                                        backgroundColor: COLORS.primaryColor,
                                        borderRadius: moderateScale(22),
                                        marginTop: verticalScale(18)
                                    }}
                                >
                                    <View className='flex-row gap-2 items-center '>
                                        <RobotIcon
                                            width={moderateScale(21)}
                                            height={moderateScale(21)}
                                            color={isDark ? COLORS.primaryBackgroundColor : COLORS.accentColor}
                                        />

                                        <Text 
                                            className='font-semibold'
                                            style={{
                                                fontSize: moderateScale(12.5),
                                                color: isDark ? COLORS.primaryBackgroundColor : COLORS.accentColor
                                            }}    
                                        >
                                            Smart Recommendation
                                        </Text>
                                    </View>

                                    <Text
                                        className='font-medium leading-5'
                                        style={{
                                            color: hexToRgba(COLORS.primaryBackgroundColor, 0.75),
                                            fontSize: moderateScale(11),
                                            marginTop: verticalScale(6)
                                        }}
                                    >
                                        Use
                                        <Text
                                            className='font-medium'
                                            style={{
                                                fontSize: moderateScale(11),
                                                color: isDark ? COLORS.primaryBackgroundColor : COLORS.accentColor
                                            }}
                                        >
                                            {" "}SAVE100{" "}
                                        </Text>
                                            today. You'll save ₹100 on your current cart.
                                    </Text>
                                </View>

                                <Text
                                    className="font-semibold mt-5 mb-2"
                                    style={{
                                        fontSize: moderateScale(15),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    Upcoming Events
                                </Text>

                                <FlatList
                                    data={UPCOMING_EVENTS}
                                    keyExtractor={(item) => item.id}
                                    horizontal
                                    nestedScrollEnabled
                                    directionalLockEnabled
                                    showsHorizontalScrollIndicator={false}
                                    className="-mx-5"
                                    contentContainerStyle={{
                                        paddingHorizontal: scale(14),
                                        gap: scale(12),
                                        paddingVertical: verticalScale(4)
                                    }}
                                    renderItem={({ item }) => (
                                        <TouchableOpacity
                                            key={item.id}
                                            activeOpacity={0.95}
                                            onPress={() => {}}
                                            className='overflow-hidden'
                                            style={{
                                                width: moderateScale(280),
                                                height: moderateScale(175),
                                                borderRadius: moderateScale(20)
                                            }}
                                        >
                                            <Image
                                                source={{
                                                    uri: item.imageUrl
                                                }}
                                                cachePolicy={'memory-disk'}
                                                contentFit='cover'
                                                style={{
                                                    width: "100%",
                                                    height: "100%"
                                                }}
                                            />
                                        </TouchableOpacity>
                                    )}
                                />
                            </>
                        )}     
                    </>
                }
            />

            {showCouponModal && (
                <CouponRedeemPurchaseModal
                    visible={showCouponModal}
                    coupon={selectedCoupon}
                    rewardBalance={rewardAccount?.balance ?? 0}
                    onCancel={() => {
                        setShowCouponModal(false)
                        setSelectedCoupon(null)
                    }}
                    onSuccess={async () => {
                        setShowCouponModal(false)
                        setSelectedCoupon(null)

                        await Promise.all([
                            fetchRewardAccount(),
                            fetchCouponsByTab(activeTab)
                        ])
                    }}
                />
            )}
        </SafeAreaView>
    )
}