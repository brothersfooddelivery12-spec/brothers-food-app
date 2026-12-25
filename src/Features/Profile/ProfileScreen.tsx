import ArrowRightIcon from '@/assets/icon/ArrowRight.svg'
import BubbleChatQuestionIcon from '@/assets/icon/BubbleChatQuestionIcon.svg'
import CameraIcon from '@/assets/icon/CameraIcon.svg'
import ChatIcon from '@/assets/icon/ChatIcon.svg'
import CouponIcon from '@/assets/icon/CouponFilledIcon.svg'
import DeleteIcon from '@/assets/icon/DeleteIcon.svg'
import EditIcon from '@/assets/icon/EditIcon.svg'
import HeartIcon from '@/assets/icon/FavouriteIconOutline.svg'
import FoodIcon from '@/assets/icon/FoodIcon.svg'
import HelpCircleIcon from '@/assets/icon/HelpCircleIcon.svg'
import InformationCircleIcon from '@/assets/icon/InformationCircleIcon.svg'
import LocationIcon from '@/assets/icon/LocationIcon2.svg'
import LogoutIcon from '@/assets/icon/LogoutIcon.svg'
import MedalIcon from '@/assets/icon/MedalIcon.svg'
import MoneyIcon from '@/assets/icon/MoneyIcon.svg'
import NotepadTextIcon from '@/assets/icon/NotepadTextIcon.svg'
import OrderIcon from '@/assets/icon/OrderIcon.svg'
import PaintBoardIcon from '@/assets/icon/PaintBoardIcon.svg'
import PrivacyIcon from '@/assets/icon/SecurityIcon2.svg'
import ShareIcon from '@/assets/icon/ShareIcon.svg'
import SecurityIcon from '@/assets/icon/ShieldCheckIcon.svg'
import PremiumBadgeIcon from '@/assets/icon/StarBadgeFilledIcon.svg'
import StarBadgeIcon from '@/assets/icon/StarBadgeIcon.svg'
import VegIcon from '@/assets/icon/VeganIcon.svg'
import WalletFilledIcon from '@/assets/icon/WalletFilledIcon.svg'
import ToggleSwitch from '@/components/ToggleSwitch'
import { ThemeMode } from '@/constant/colors'
import { getMyRewardAccount, RewardAccount } from '@/Services/api-service'
import { logoutUser } from '@/Services/logout-service'
import { hexToRgba } from '@/utils/hexToRgba'
import { measureApi } from '@/utils/measureApiRes'
import * as Application from "expo-application"
import { Image } from "expo-image"
import { router, useFocusEffect } from 'expo-router'
import LottieView from 'lottie-react-native'
import React, { useCallback, useRef, useState } from "react"
import { Dimensions, Modal, Pressable, StatusBar, Text, TouchableOpacity, useWindowDimensions, View } from "react-native"
import Animated, { Extrapolation, interpolate, scrollTo, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { getMyWallet, Wallet } from '../../Services/wallet-service'
import { useAuthStore } from '../../Stores/auth-store'
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'
import { usePreventDoublePress } from '../hook/usePreventDoublePress'
import AccountActionDialog from './Components/AccountActionDialog'
import ProfileMenuItem from './Components/ProfileMenuItem'

const TITLE_HEIGHT_FALLBACK  = verticalScale(48)

const APPEARANCE_OPTIONS = [
    "System Default",
    "Light",
    "Dark"
]

const LANGUAGE_OPTIONS = [
    "English",
    "Hindi"
]

type OpenMenu = "appearance" | "language" | null

export default function ProfileScreen() {
    const insets = useSafeAreaInsets()
    const { width: SCREEN_WIDTH } = useWindowDimensions()
    const preventDoublePress = usePreventDoublePress()
    const {showToast} = useToast()
    const { COLORS, isDark, themeMode, setThemeMode } = useAppTheme()
    
    type AccountAction = "logout" | "delete" | null

    const [loading, setLoading] = useState(true)
    const [accountAction, setAccountAction] = useState<AccountAction>(null)
    const [accountActionLoading, setAccountActionLoading] = useState(false)
    const [openMenu, setOpenMenu] = useState<OpenMenu>(null)
    const [selectedLanguage, setSelectedLanguage] = useState("English")
    const [wallet, setWallet] = useState<Wallet | null>(null)

    const vegMode = useAuthStore((state) => state.user?.vegMode ?? false)

    const user = useAuthStore((state) => state.user)
    const updateUser = useAuthStore((state) => state.updateUser)

    const menuRefs = useRef<{appearance: View | null, language: View | null}>({
        appearance: null,
        language: null
    })

    const [menuPosition, setMenuPosition] = useState({
        top: 0,
        left: 0
    })

    const MENU_WIDTH = moderateScale(145)

    const activeOptions = openMenu === "appearance"
        ? APPEARANCE_OPTIONS
        : openMenu === "language"
            ? LANGUAGE_OPTIONS
            : []

    const selectedMenuValue = openMenu === "appearance"
        ? themeMode === "system"
            ? "System Default"
            : themeMode === "light"
                ? "Light"
                : "Dark"
        : selectedLanguage

    const horizontalPadding = scale(28)
    const gap = scale(12)
    const cardWidth = (SCREEN_WIDTH - horizontalPadding - gap) / 2

    const animatedRef = useAnimatedRef<Animated.FlatList<any>>()
    const [titleHeight, setTitleHeight] = useState(TITLE_HEIGHT_FALLBACK)
    const scrollY = useSharedValue(0)

    const handleOpenMenu = (menu: Exclude<OpenMenu, null>) => {
        const ref = menuRefs.current[menu]

        if (!ref) return

        ref.measureInWindow((x, y, width, height) => {
            const screenHeight = Dimensions.get("window").height

            const options =
                menu === "appearance"
                    ? APPEARANCE_OPTIONS
                    : LANGUAGE_OPTIONS

            const menuHeight = options.length * verticalScale(38) + verticalScale(14)

            const spaceBelow = screenHeight - (y + height)

            const openUp = spaceBelow < menuHeight + verticalScale(16)

            setMenuPosition({
                left: Math.max(
                    scale(12),
                    x + width - MENU_WIDTH
                ),

                top: openUp
                    ? y - menuHeight - verticalScale(5)
                    : y + height + verticalScale(5)
            })

            setOpenMenu(menu)
        })
    }

    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y
        },
        onMomentumEnd: (event) => {
            const y = event.contentOffset.y
            if (y > 0 && y < titleHeight) {
                const shouldOpen = y < titleHeight / 2
                scrollTo(animatedRef, 0, shouldOpen ? 0 : titleHeight, true)
            }
        }
    })

    const headerContainerStyle = useAnimatedStyle(() => {
        const translateY = interpolate(
            scrollY.value,
            [0, titleHeight],
            [0, -titleHeight],
               Extrapolation.CLAMP
        )
        return { transform: [{ translateY }] }
    })

    const headerTitleStyle = useAnimatedStyle(() => ({
        opacity: interpolate(
            scrollY.value,
            [0, titleHeight * 0.6],
            [1, 0],
            Extrapolation.CLAMP
        )
    }))

    const fetchWallet = useCallback(async () => {
        try {
            setLoading(true)

            const res = await measureApi(
                "Fetch Wallet",
                getMyWallet
            )

            //console.log("Wallet response:", res.data)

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

    const [rewardAccount, setRewardAccount] = useState<RewardAccount | null>(null)
    const [loadingRewards, setLoadingRewards] = useState(false)

    const fetchRewardAccount = useCallback(async () => {
        try {
            setLoadingRewards(true)

            const res = await measureApi(
                "Fetch Reward Account",
                getMyRewardAccount
            )

            //console.log("Reward account response:", res.data)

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

    useFocusEffect(
        useCallback(() => {
            fetchRewardAccount()
        }, [])
    )

    const handleLogout = async () => {
        if (accountActionLoading) {
            return
        }

        try {
            setAccountActionLoading(true)

            await logoutUser()

            setAccountAction(null)

            router.replace("/login")

        } catch (error: any) {
            console.error("Logout failed:", error)

            showToast(error?.message || "Unable to logout", "warning")
        } finally {
            setAccountActionLoading(false)
        }
    }

    // const handleDeleteAccount = async () => {
    //     if (accountActionLoading) {
    //         return
    //     }

    //     try {
    //         setAccountActionLoading(true)

    //         const res = await deleteAccount()

    //         if (!res.data.success) {
    //             showToast(res.data.message || "Unable to delete account", "warning")

    //             return
    //         }

    //         await logout()

    //         setAccountAction(null)

    //         showToast(res.data.message || "Account deleted successfully", "success")

    //         router.replace("/login")
    //     } catch (error: any) {
    //         console.error("Delete account failed:", error)

    //         showToast(error?.message || "Unable to delete account","warning")
    //     } finally {
    //         setAccountActionLoading(false)
    //     }
    // }

    const formatPhoneNumber = (phone: string | null | undefined) => {
        if (!phone) {
            return "Phone not available"
        }

        const cleaned = phone.replace(/\D/g, "")

        if (cleaned.length === 10) {
            return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`
        }

        return phone
    }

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

            <Animated.View
                className="w-full absolute left-0 right-0"
                style={[
                    {
                        paddingHorizontal: scale(14),
                        top: insets.top,
                        zIndex: 10,
                        backgroundColor: COLORS.primaryBackgroundColor
                    },
                    headerContainerStyle
                ]}
            >
                <Animated.View
                    style={headerTitleStyle}
                    onLayout={(e) => {
                        const h = e.nativeEvent.layout.height
                        if (h > 0 && Math.abs(h - titleHeight) > 1) {
                            setTitleHeight(h)
                        }
                    }}
                >
                    <View className="gap-1">
                        <Text
                            className="font-extrabold self-start"
                            style={{
                                color: COLORS.primaryTextColor,
                                fontSize: moderateScale(18),
                                marginTop: verticalScale(10)
                            }}
                        >
                            My Profile
                        </Text>

                        <Text
                            className="font-medium self-start"
                            style={{
                                fontSize: moderateScale(12),
                                color: hexToRgba(COLORS.primaryTextColor, 0.65)
                            }}
                        >
                            Personalize your account and experience
                        </Text>
                    </View>
                </Animated.View>
            </Animated.View>

            <Animated.FlatList
                ref={animatedRef}
                data={[{}]}
                renderItem={null}
                onScroll={scrollHandler}
                onScrollBeginDrag={() => {
                    setOpenMenu(null)
                }}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="none"
                contentContainerStyle={{
                    paddingHorizontal: scale(14),
                    paddingTop: TITLE_HEIGHT_FALLBACK,
                    paddingBottom: verticalScale(88)
                }}
                ListHeaderComponent={
                    <View>
                        <View
                            className="relative p-4"
                            style={{
                                backgroundColor: COLORS.primaryColor,
                                borderRadius: moderateScale(22),
                                marginTop: verticalScale(14)
                            }}
                        >
                            <TouchableOpacity
                                activeOpacity={0.95}
                                onPress={() => 
                                    preventDoublePress(() => {
                                        router.push('/edit-profile')
                                    })
                                }
                                className="absolute flex-row items-center justify-center gap-1.5"
                                style={{
                                    backgroundColor: COLORS.accentLightColor,
                                    top: verticalScale(12),
                                    right: scale(12),
                                    paddingRight: scale(9),
                                    paddingLeft: scale(7),
                                    paddingVertical: verticalScale(5),
                                    borderRadius: moderateScale(12),
                                    zIndex: 10
                                }}
                            >
                                <EditIcon
                                    width={moderateScale(12)}
                                    height={moderateScale(12)}
                                    color={isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor}
                                    strokeWidth={2}
                                />

                                <Text
                                    className="font-semibold"
                                    style={{
                                        fontSize: moderateScale(10),
                                        color: isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor
                                    }}
                                >
                                    Edit Profile
                                </Text>
                            </TouchableOpacity>

                            <View className="flex-row items-center gap-3">
                                <View
                                    className="items-center justify-center"
                                    style={{
                                        width: moderateScale(74),
                                        height: moderateScale(74)
                                    }}
                                >
                                    <Image
                                        source={
                                            user?.profileImage
                                                ? { uri: user.profileImage }
                                                : require("@/assets/images/profile-placeholder.jpg")
                                        }
                                        contentFit="cover"
                                        transition={200}
                                        style={{
                                            width: moderateScale(68),
                                            height: moderateScale(68),
                                            borderRadius: moderateScale(37),
                                            borderWidth: moderateScale(2),
                                            borderColor: COLORS.primaryBackgroundColor
                                        }}
                                    />

                                    <Pressable
                                        onPress={() => {}}
                                        className="absolute items-center justify-center rounded-full"
                                        style={{
                                            backgroundColor: COLORS.primaryBackgroundColor,
                                            right: moderateScale(5),
                                            bottom: moderateScale(3),
                                            width: moderateScale(23),
                                            height: moderateScale(23)
                                        }}
                                    >
                                        <CameraIcon width={moderateScale(16)} height={moderateScale(16)} color={COLORS.primaryColor} strokeWidth={2} />
                                    </Pressable>
                                </View>

                                <View
                                    className="flex-1 justify-center"
                                    style={{ paddingRight: scale(4) }}
                                >
                                    <Text
                                        numberOfLines={1}
                                        className="font-bold tracking-wide"
                                        style={{
                                            color: COLORS.primaryBackgroundColor,
                                            fontSize: moderateScale(16),
                                            paddingRight: scale(70)
                                        }}
                                    >
                                        {user?.name || "User"}
                                    </Text>

                                    <Text
                                        numberOfLines={1}
                                        className="font-medium"
                                        style={{
                                            color: hexToRgba(COLORS.primaryBackgroundColor, 0.75),
                                            fontSize: moderateScale(11),
                                            marginTop: verticalScale(7)
                                        }}
                                    >
                                        {formatPhoneNumber(user?.phone)}
                                    </Text>

                                    <Text
                                        numberOfLines={1}
                                        className="font-medium"
                                        style={{
                                            color: hexToRgba(COLORS.primaryBackgroundColor, 0.75),
                                            fontSize: moderateScale(11),
                                            marginTop: verticalScale(2)
                                        }}
                                    >
                                        {user?.email || "No email available"}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View
                            className="flex-row items-center gap-3 p-4"
                            style={{
                                backgroundColor: COLORS.primaryColor,
                                borderRadius: moderateScale(22),
                                marginTop: verticalScale(12)
                            }}
                        >
                            <View
                                className="items-center justify-center rounded-full"
                                style={{
                                    backgroundColor: COLORS.accentLightColor,
                                    width: moderateScale(40),
                                    height: moderateScale(40)
                                }}
                            >
                                <PremiumBadgeIcon
                                    width={moderateScale(24)}
                                    height={moderateScale(24)}
                                    color={isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor} 
                                />
                            </View>

                            <View
                                className="flex-1 justify-center"
                                style={{ paddingRight: scale(4) }}
                            >
                                <Text
                                    numberOfLines={1}
                                    className="font-semibold"
                                    style={{
                                        color: COLORS.primaryBackgroundColor,
                                        fontSize: moderateScale(14),
                                        paddingRight: scale(70)
                                    }}
                                >
                                    Brothers Plus
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    className="font-medium"
                                    style={{
                                        color: isDark ? hexToRgba(COLORS.primaryBackgroundColor, 0.85) : COLORS.accentLightColor,
                                        fontSize: moderateScale(10),
                                        marginTop: verticalScale(2)
                                    }}
                                >
                                    PREMIUM DELIVERY BENEFITS
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    className="font-medium"
                                    style={{
                                        color: hexToRgba(COLORS.primaryBackgroundColor, 0.75),
                                        fontSize: moderateScale(9),
                                        marginTop: verticalScale(4)
                                    }}
                                >
                                    Exclusive offers, priority support & more
                                </Text>
                            </View>

                            <TouchableOpacity
                                activeOpacity={0.9}
                                onPress={() => 
                                    preventDoublePress(() => {
                                        router.push('/brothers-plus')
                                    })
                                }
                                className="flex-row items-center justify-center"
                                style={{
                                    backgroundColor: COLORS.accentLightColor,
                                    paddingStart: scale(9),
                                    paddingEnd: scale(4),
                                    paddingVertical: verticalScale(5),
                                    borderRadius: moderateScale(12)
                                }}
                            >
                                <Text
                                    className="font-semibold"
                                    style={{
                                        fontSize: moderateScale(10),
                                        color: isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor
                                    }}
                                >
                                    Join Now
                                </Text>

                                <ArrowRightIcon
                                    width={moderateScale(13)}
                                    height={moderateScale(13)}
                                    color={isDark ? COLORS.primaryBackgroundColor : COLORS.primaryColor}
                                    strokeWidth={2.5}
                                />
                            </TouchableOpacity>
                        </View>

                        <View className="flex-row items-center gap-3 mt-5">
                            <TouchableOpacity
                                activeOpacity={0.95}
                                onPress={() => 
                                    preventDoublePress(() => {
                                        router.push('/brothers-wallet')
                                    })
                                }
                                className="flex-row items-center py-4 px-3 gap-2"
                                style={{
                                    backgroundColor: COLORS.secondaryBackgroundColor,
                                    borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                    borderWidth: moderateScale(0.5),
                                    width: cardWidth,
                                    height: moderateScale(60),
                                    borderRadius: moderateScale(18)
                                }}
                            >
                                <View
                                    className="items-center justify-center rounded-full"
                                    style={{
                                        backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                        width: moderateScale(38),
                                        height: moderateScale(38)
                                    }}
                                >
                                    <WalletFilledIcon width={moderateScale(22)} height={moderateScale(22)} color={COLORS.primaryColor} />
                                </View>

                                <View className='items-center gap-1'>
                                    <Text
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(12),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        Brothers Wallet
                                    </Text>

                                    {loading ? (
                                        <LottieView
                                            source={
                                                isDark ? require("@/assets/animations/Loading2.json") : require("@/assets/animations/Loading4.json")
                                            }
                                            autoPlay
                                            loop
                                            style={{
                                                width: moderateScale(60),
                                                height: verticalScale(15),
                                                transform: [
                                                    {
                                                        translateX: -moderateScale(24)
                                                    },
                                                    {
                                                        scale: 3.5
                                                    }
                                                ]
                                            }}
                                        />
                                    ) : (
                                        <Text
                                            className="font-semibold self-start"
                                            style={{
                                                fontSize: moderateScale(14),
                                                color: COLORS.primaryTextColor
                                            }}
                                        >
                                            ₹{Number(wallet?.balance ?? 0).toFixed(2)}
                                        </Text>
                                    )}
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity
                                activeOpacity={0.95}
                                onPress={() => 
                                    preventDoublePress(() => {
                                        router.push({
                                            pathname: "/rewards-coupons",
                                            params: {
                                                tab: "coupons"
                                            }
                                        })
                                    })
                                }
                                className="flex-row items-center  py-4 px-3 gap-2"
                                style={{
                                    backgroundColor: COLORS.secondaryBackgroundColor,
                                    borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                    borderWidth: moderateScale(0.5),
                                    width: cardWidth,
                                    height: moderateScale(60),
                                    borderRadius: moderateScale(18)
                                }}
                            >
                                <View
                                    className="items-center justify-center rounded-full"
                                    style={{
                                        backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                        width: moderateScale(38),
                                        height: moderateScale(38)
                                    }}
                                >
                                    <CouponIcon width={moderateScale(22)} height={moderateScale(22)} color={COLORS.primaryColor} />
                                </View>

                                <View className='items-center gap-1'>
                                    <Text
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(12),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        Active Coupons
                                    </Text>

                                    <Text
                                        className="font-semibold self-start"
                                        style={{
                                            fontSize: moderateScale(12),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        8 Available
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        </View>

                        <Text
                            className="font-semibold mt-4"
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Preferences
                        </Text>

                        <View
                            className="mt-3 p-4"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <View className='flex-row items-center gap-2'>
                                <View
                                    className="items-center justify-center"
                                    style={{ width: moderateScale(24) }}
                                >
                                    <VegIcon width={moderateScale(20)} height={moderateScale(20)} color={COLORS.primaryTextColor} strokeWidth={1.5} />
                                </View>

                                <Text
                                    className='flex-1'
                                    style={{
                                        fontSize: moderateScale(14),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    Veg Mode
                                </Text>

                                <ToggleSwitch enabled={vegMode} 
                                    onPress={() => {
                                        updateUser({
                                            vegMode: !vegMode
                                        })
                                    }}
                                />
                            </View>

                            <View
                                style={{
                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                    height: 0.7,
                                    marginVertical: verticalScale(12),
                                    marginHorizontal: moderateScale(6)
                                }}
                            />

                            <View
                                ref={(ref) => {
                                    menuRefs.current.appearance = ref
                                }}
                                collapsable={false}
                            >
                                <TouchableOpacity
                                    activeOpacity={0.9}
                                    onPress={() => {
                                        if (openMenu === "appearance") {
                                            setOpenMenu(null)
                                            return
                                        }

                                        handleOpenMenu("appearance")
                                    }}
                                    className="flex-row items-center gap-2"
                                >
                                    <View
                                        className="items-center justify-center"
                                        style={{ width: moderateScale(24) }}
                                    >
                                        <PaintBoardIcon width={moderateScale(20)} height={moderateScale(20)} color={COLORS.primaryTextColor} strokeWidth={1.5} />
                                    </View>

                                    <Text
                                        className="flex-1"
                                        style={{
                                            fontSize: moderateScale(14),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        Appearance
                                    </Text>

                                    <Text
                                        className="font-medium -mr-1"
                                        style={{
                                            fontSize: moderateScale(12),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        {themeMode === "system"
                                            ? "System Default"
                                            : themeMode === "light"
                                                ? "Light"
                                                : "Dark"
                                        }
                                    </Text>

                                    <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color={hexToRgba(COLORS.primaryTextColor, 0.75)} strokeWidth={2} />
                                </TouchableOpacity>
                            </View>

                            {/* <View
                                style={{
                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                    height: 0.7,
                                    marginVertical: verticalScale(12),
                                    marginHorizontal: moderateScale(6)
                                }}
                            /> */}

                            {/* <View
                                ref={(ref) => {
                                    menuRefs.current.language = ref
                                }}
                                collapsable={false}
                            >
                                <TouchableOpacity
                                    activeOpacity={0.9}
                                    onPress={() => {
                                        if (openMenu === "language") {
                                            setOpenMenu(null)
                                            return
                                        }

                                        handleOpenMenu("language")
                                    }}
                                    className="flex-row items-center gap-2"
                                >
                                    <View
                                        className="items-center justify-center"
                                        style={{ width: moderateScale(24) }}
                                    >
                                        <LanguagesIcon width={moderateScale(20)} height={moderateScale(20)} color={COLORS.primaryTextColor} strokeWidth={1.5} />
                                    </View>

                                    <Text
                                        className="font-medium flex-1"
                                        style={{
                                            fontSize: moderateScale(14),
                                            color: COLORS.primaryTextColor
                                        }}
                                    >
                                        Language
                                    </Text>

                                    <Text
                                        className="font-medium -mr-1"
                                        style={{
                                            fontSize: moderateScale(12),
                                            color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                        }}
                                    >
                                        {selectedLanguage}
                                    </Text>

                                    <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color={hexToRgba(COLORS.primaryTextColor, 0.75)} strokeWidth={2} />
                                </TouchableOpacity>
                            </View> */}
                        </View>

                        <Text
                            className="font-semibold mt-4"
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Food Delivery
                        </Text>

                        <View
                            className="mt-3 p-4"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <ProfileMenuItem label="My orders" icon={OrderIcon} showDivider={true}
                                onPress={()=> 
                                    preventDoublePress(() => {
                                        router.push('/(tabs)/order')
                                    })
                                }
                            />

                            <ProfileMenuItem label="Saved Addresses" icon={LocationIcon} showDivider={true}
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/saved-address')
                                    })
                                }
                            />

                            <ProfileMenuItem label="Favorite Restaurants" icon={HeartIcon} showDivider={true}
                                onPress={()=> 
                                    preventDoublePress(() => {
                                        router.push({
                                            pathname: "/(tabs)/favourite",
                                            params: {
                                                tab: "restaurants"
                                            }
                                        })
                                    })
                                }
                            />

                            <ProfileMenuItem label="Favorite Foods" icon={FoodIcon} showDivider={false}
                                onPress={()=> 
                                    preventDoublePress(() => {
                                        router.push({
                                            pathname: "/(tabs)/favourite",
                                            params: {
                                                tab: "food"
                                            }
                                        })
                                    })
                                }
                            />
                        </View>

                        <Text
                            className="font-semibold mt-4"
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Saved Information
                        </Text>

                        <View
                            className="mt-3 p-4"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <ProfileMenuItem label="Payment Methods" icon={MoneyIcon} showDivider={true}
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/payment-method')
                                    })
                                }
                            />

                            <ProfileMenuItem label="Delivery Instructions" icon={NotepadTextIcon} showDivider={false}
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/delivery-instruction')
                                    })
                                }
                            />
                        </View>

                        <Text
                            className="font-semibold mt-4"
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Rewards
                        </Text>

                        <View
                            className="mt-3 p-4"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <TouchableOpacity
                                activeOpacity={0.95}
                                onPress={() => 
                                    preventDoublePress(() => {
                                        router.push({
                                            pathname: "/rewards-coupons",
                                            params: {
                                                tab: "rewards"
                                            }
                                        })
                                    })
                                }
                                className='flex-row items-center gap-2'
                            >
                                <View
                                    className="items-center justify-center"
                                    style={{ width: moderateScale(24) }}
                                >
                                    <MedalIcon width={moderateScale(20)} height={moderateScale(20)} color={COLORS.primaryTextColor} strokeWidth={1.5} />
                                </View>

                                <Text
                                    className='flex-1'
                                    style={{
                                        color: COLORS.primaryTextColor,
                                        fontSize: moderateScale(14)
                                    }}
                                >
                                    Reward Points
                                </Text>

                                {loadingRewards ? (
                                        <LottieView
                                            source={
                                                isDark ? require("@/assets/animations/Loading2.json") : require("@/assets/animations/Loading4.json")
                                            }
                                            autoPlay
                                            loop
                                            style={{
                                                width: moderateScale(60),
                                                height: verticalScale(15),
                                                transform: [
                                                    {
                                                        translateX: moderateScale(14)
                                                    },
                                                    {
                                                        scale: 3.5
                                                    }
                                                ]
                                            }}
                                        />
                                    ) : (
                                        <Text
                                            className='tracking-wider font-semibold ml-2'
                                            style={{
                                                color: COLORS.primaryColor,
                                                fontSize: moderateScale(13)
                                            }}
                                        >
                                            {rewardAccount?.balance ?? 0}

                                            <Text
                                                className='font-medium self-end'
                                                style={{
                                                    fontSize: moderateScale(13),
                                                    color: COLORS.primaryColor
                                                }}
                                            >
                                                {" "}pts
                                            </Text>
                                        </Text>
                                    )}

                                <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color={hexToRgba(COLORS.primaryTextColor, 0.75)} strokeWidth={2} />
                            </TouchableOpacity>

                            <View
                                style={{
                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                    height: 1,
                                    marginVertical: verticalScale(12),
                                    marginHorizontal: moderateScale(6)
                                }}
                            />

                            <ProfileMenuItem label="Membership Status" icon={StarBadgeIcon} showDivider={true}
                                onPress={() => 
                                    preventDoublePress(() => {
                                        router.push('/membership-status')
                                    })
                                }
                            />

                            <ProfileMenuItem label="Referral Program" icon={ShareIcon} showDivider={false}
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/refferral')
                                    })
                                }
                            />
                        </View>

                        <Text
                            className="font-semibold mt-4"
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Support
                        </Text>

                        <View
                            className="mt-3 p-4"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <ProfileMenuItem label="Help Center" icon={HelpCircleIcon} showDivider={true}
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/help-center')
                                    })
                                }
                            />

                            <ProfileMenuItem label="Chat Support" icon={ChatIcon} showDivider={true}
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/chat-support')
                                    })
                                }
                            />

                            <ProfileMenuItem label="FAQs" icon={BubbleChatQuestionIcon} showDivider={false}
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/faq-screen')
                                    })
                                }
                            />
                        </View>

                        <Text
                            className="font-semibold mt-4"
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Settings
                        </Text>

                        <View
                            className="mt-3 p-4"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            <ProfileMenuItem label="Privacy" icon={PrivacyIcon} showDivider={true} 
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/privacy')
                                    })
                                }
                            />

                            <ProfileMenuItem label="Security" icon={SecurityIcon} showDivider={true}
                                onPress={()=>
                                    preventDoublePress(() => {
                                        router.push('/security')
                                    })
                                }
                            />

                            <View className='flex-row items-center gap-2'>
                                <View
                                    className="items-center justify-center"
                                    style={{ width: moderateScale(24) }}
                                >
                                    <InformationCircleIcon width={moderateScale(20)} height={moderateScale(20)} color={COLORS.primaryTextColor} strokeWidth={1.5} />
                                </View>

                                <Text
                                    className='flex-1'
                                    style={{
                                        fontSize: moderateScale(14),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    App Version
                                </Text>

                                <Text
                                    className='font-semibold -mr-1'
                                    style={{
                                        fontSize: moderateScale(13),
                                        color: COLORS.secondaryColor
                                    }}
                                >
                                    v{Application.nativeApplicationVersion ?? "1.0.0"}
                                </Text>

                                <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color={hexToRgba(COLORS.primaryTextColor, 0.75)} strokeWidth={2} />
                            </View>
                        </View>

                        <TouchableOpacity
                            activeOpacity={0.95}
                            onPress={() => {
                                setAccountAction("logout")
                            }}
                            className="flex-row gap-2 items-center justify-center mx-2"
                            style={{
                                backgroundColor: COLORS.primaryColor,
                                marginTop: verticalScale(16),
                                borderRadius: moderateScale(28),
                                paddingHorizontal: scale(12),
                                paddingVertical: verticalScale(14)
                            }}
                        >
                            <LogoutIcon width={moderateScale(18)} height={moderateScale(18)} color={COLORS.primaryBackgroundColor} strokeWidth={1.8} />

                            <Text
                                className="font-semibold"
                                style={{
                                    fontSize: moderateScale(14),
                                    color: COLORS.primaryBackgroundColor
                                }}
                            >
                                LogOut
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            activeOpacity={0.95}
                            onPress={() => {
                                setAccountAction("delete")
                            }}
                            className="flex-row gap-2 items-center justify-center mx-2"
                            style={{
                                backgroundColor: COLORS.dangerBackgroundColor,
                                marginTop: verticalScale(16),
                                borderRadius: moderateScale(28),
                                paddingHorizontal: scale(12),
                                paddingVertical: verticalScale(14)
                            }}
                        >
                            <DeleteIcon width={moderateScale(18)} height={moderateScale(18)} color={COLORS.dangerTextColor} strokeWidth={1.8} />

                            <Text
                                className="font-semibold"
                                style={{
                                    fontSize: moderateScale(14),
                                    color: COLORS.dangerTextColor
                                }}
                            >
                                Delete Account
                            </Text>
                        </TouchableOpacity>
                    </View>
                }
            />

            <Modal
                transparent
                visible={openMenu !== null}
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setOpenMenu(null)}
            >
                <View className="flex-1">
                    <Pressable
                        onPress={() => setOpenMenu(null)}
                        style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0
                        }}
                    />

                    {openMenu && (
                        <View
                            className="absolute"
                            style={{
                                backgroundColor: COLORS.primaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderWidth: moderateScale(0.7),
                                top: menuPosition.top,
                                left: menuPosition.left,
                                width: MENU_WIDTH,
                                borderRadius: moderateScale(16),
                                paddingVertical: verticalScale(5)
                            }}
                        >
                            {activeOptions.map((option, index) => {
                                const isSelected = selectedMenuValue === option

                                return (
                                    <React.Fragment key={option}>
                                        <TouchableOpacity
                                            activeOpacity={0.9}
                                            onPress={() => {
                                                if (openMenu === "appearance") {
                                                    const selectedMode: ThemeMode =
                                                        option === "System Default"
                                                            ? "system"
                                                            : option.toLowerCase() as ThemeMode

                                                    setThemeMode(selectedMode)
                                                }

                                                if (openMenu === "language") {
                                                    setSelectedLanguage(option)
                                                }

                                                setOpenMenu(null)
                                            }}
                                            style={{
                                                paddingHorizontal: scale(14),
                                                paddingVertical: verticalScale(8)
                                            }}
                                        >
                                            <Text
                                                className={isSelected ? "font-semibold" : "font-medium"}
                                                style={{
                                                    fontSize: moderateScale(13),
                                                    color: isSelected
                                                        ? COLORS.primaryColor
                                                        : hexToRgba(COLORS.primaryTextColor, 0.85)
                                                }}
                                            >
                                                {option}
                                            </Text>
                                        </TouchableOpacity>

                                        {index !==
                                            activeOptions.length - 1 && (
                                            <View
                                                style={{
                                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                    height: 1,
                                                    marginHorizontal: scale(10)
                                                }}
                                            />
                                        )}
                                    </React.Fragment>
                                )
                            })}
                        </View>
                    )}
                </View>
            </Modal>

            {accountAction && (
                <AccountActionDialog
                    visible={accountAction !== null}
                    type={accountAction}
                    loading={accountActionLoading}
                    onCancel={() => {
                        if (accountActionLoading) {
                            return
                        }

                        setAccountAction(null)
                    }}
                    onConfirm={() => {
                        if (accountAction === "logout") {
                            handleLogout()
                            return
                        }

                        if (accountAction === "delete") {
                            // handleDeleteAccount()
                        }
                    }}
                />
            )}
        </SafeAreaView>
    )
}