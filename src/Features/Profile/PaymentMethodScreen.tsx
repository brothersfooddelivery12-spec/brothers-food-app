import { usePaymentMethodStore } from '@/Stores/usePaymentMethodStore'
import BackArrowIcon from '@/assets/icon/ArrowLeft.svg'
import BHIMUpiIcon from '@/assets/icon/BHIMUpiIcon.svg'
import CardIcon from '@/assets/icon/DebitCardIcon.svg'
import EllipsisVerticalIcon from "@/assets/icon/EllipsisVerticalIcon.svg"
import GooglePayIcon from '@/assets/icon/GooglePayIcon.svg'
import PaytmIcon from '@/assets/icon/PaytmLogo.svg'
import PhonePeIcon from '@/assets/icon/PhonePe.svg'
import SuperMoneyIcon from '@/assets/icon/SuperMoneyLogo.svg'
import UpiIcon from '@/assets/icon/upi.svg'
import { hexToRgba } from '@/utils/hexToRgba'
import { Image } from 'expo-image'
import { router } from "expo-router"
import React, { useCallback, useMemo, useRef, useState } from 'react'
import { Dimensions, Modal, Pressable, ScrollView, StatusBar, Text, TouchableOpacity, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'

export default function PaymentMethodScreen(){
    const { COLORS, isDark } = useAppTheme()
    const { showToast } = useToast()

    const [openMenu, setOpenMenu] = useState<string | null>(null)
    const menuRefs = useRef<Record<string, View | null>>({})
    const { savedPaymentMethods, removePaymentMethod, setDefaultPaymentMethod } = usePaymentMethodStore()

    const getUpiAppIcon = (packageName: string) => {
        switch (packageName) {
            case "com.google.android.apps.nbu.paisa.user":
                return GooglePayIcon

            case "com.phonepe.app":
                return PhonePeIcon

            case "net.one97.paytm":
                return PaytmIcon

            case "in.org.npci.upiapp":
                return BHIMUpiIcon

            case "money.super.payments":
                return SuperMoneyIcon

            default:
                return UpiIcon
        }
    }

    const getUpiAppName = (packageName: string) => {
        switch (packageName) {
            case "com.google.android.apps.nbu.paisa.user":
                return "Google Pay"

            case "com.phonepe.app":
                return "PhonePe"

            case "net.one97.paytm":
                return "Paytm"

            case "in.org.npci.upiapp":
                return "BHIM"

            case "money.super.payments":
                return "super.money"

            default:
                return "UPI App"
        }
    }

    const paymentMethods = useMemo(() => {
        return savedPaymentMethods.map((item) => {
            if (item.type === "UPI") {
                return {
                    id: item.id,
                    title: item.name || getUpiAppName(item.packageName ?? ""),
                    description: "Saved UPI payment method",
                    paymentType: "UPI" as const,
                    packageName: item.packageName,
                    icon: getUpiAppIcon(item.packageName ?? ""),
                    size: 23,
                    isDefault: item.isDefault ?? false
                }
            }

            return {
                id: item.id,
                title: item.name ?? "Payment Method",
                description: "Saved payment method",
                paymentType: item.type,
                icon: CardIcon,
                size: 23,
                isDefault: item.isDefault ?? false
            }
        })
    }, [savedPaymentMethods])

    const isEmpty = paymentMethods.length === 0

    const selectedMenuItem = paymentMethods.find((item) => item.id === openMenu)
    const [menuPosition, setMenuPosition] = useState({
        top: 0,
        left: 0
    })
    const MENU_WIDTH = moderateScale(155)
    const MENU_HEIGHT = moderateScale(90)

    const handleOpenMenu = (id: string) => {
        const ref = menuRefs.current[id]

        if (!ref) return

        ref.measureInWindow((x, y, width, height) => {
            const screenHeight = Dimensions.get("window").height

            const spaceBelow = screenHeight - (y + height)

            const openUp = spaceBelow < MENU_HEIGHT + verticalScale(20)

            setMenuPosition({
                left: Math.max(
                    scale(12),
                    x + width - MENU_WIDTH
                ),

                top: openUp
                    ? y - MENU_HEIGHT - verticalScale(5)
                    : y + height + verticalScale(5)
            })

            setOpenMenu(id)
        })
    }

    const handleSetDefault = useCallback((id: string) => {
        setDefaultPaymentMethod(id)

        setOpenMenu(null)

        showToast("Default payment method updated", "success")
    },[setDefaultPaymentMethod])

    const handleRemovePayment = useCallback((id: string) => {
        removePaymentMethod(id)

        setOpenMenu(null)

        showToast("Payment method removed", "success")
    }, [removePaymentMethod])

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
                        Payment Methods
                    </Text>
                                        
                    <Text
                        className="font-medium"
                        style={{
                            fontSize: moderateScale(11),
                            color: hexToRgba(COLORS.primaryTextColor, 0.65)
                        }}
                    >
                        Choose how you’d like to pay for your order
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    flexGrow: 1,
                    paddingHorizontal: scale(14),
                    paddingBottom: verticalScale(25),
                    justifyContent: isEmpty ? "center" : "flex-start"
                }}
                showsVerticalScrollIndicator={false}
            >
                {/* <Text
                    className='text-[#1F1F1F] font-semibold'
                    style={{ fontSize: moderateScale(15) }}
                >
                    Add New Method
                </Text>

                <View
                    className="bg-white border border-[#1F1F1F]/10 overflow-hidden mt-3"
                    style={{ borderRadius: moderateScale(20) }}
                >
                    <TouchableOpacity
                        activeOpacity={0.95}
                        onPress={() => {}}
                        className="flex-row items-center"
                        style={{
                            paddingHorizontal: scale(14),
                            paddingVertical: verticalScale(10)
                        }}
                    >
                        <View
                            className="items-center justify-center bg-[#E5E4E2]/55 rounded-full"
                            style={{
                                width: moderateScale(46),
                                height: moderateScale(46)
                            }}
                        >
                            <UpiIcon width={moderateScale(30)} height={moderateScale(30)} color="#3F2516" />
                        </View>

                        <View className="flex-1 ml-3">
                            <Text
                                className="text-[#1F1F1F] font-semibold"
                                style={{ fontSize: moderateScale(13) }}
                            >
                                UPI
                            </Text>

                            <Text
                                className="text-[#1F1F1F]/75 font-medium mt-1"
                                style={{ fontSize: moderateScale(10.5) }}
                            >
                                Pay using any UPI app 
                            </Text>

                            <Text
                                className="text-[#1F1F1F]/55 font-medium"
                                style={{ fontSize: moderateScale(9.5), marginTop: moderateScale(2) }}
                            >
                                Google Pay, PhonePe, Paytm, BHIM & more
                            </Text>
                        </View>

                        <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color="#3F2516" strokeWidth={1.5} />
                    </TouchableOpacity>
                </View>

                <View
                    className="bg-white border border-[#1F1F1F]/10 overflow-hidden mt-2"
                    style={{ borderRadius: moderateScale(20) }}
                >
                    <TouchableOpacity
                        activeOpacity={0.95}
                        onPress={() => {}}
                        className="flex-row items-center"
                        style={{
                            paddingHorizontal: scale(14),
                            paddingVertical: verticalScale(10)
                        }}
                    >
                        <View
                            className="items-center justify-center bg-[#E5E4E2]/55 rounded-full"
                            style={{
                                width: moderateScale(46),
                                height: moderateScale(46)
                            }}
                        >
                            <CardIcon width={moderateScale(26)} height={moderateScale(26)} color="#3F2516" />
                        </View>

                        <View className="flex-1 ml-3">
                            <Text
                                className="text-[#1F1F1F] font-semibold"
                                style={{ fontSize: moderateScale(13) }}
                            >
                                Credit/Debit Card
                            </Text>

                            <Text
                                className="text-[#1F1F1F]/75 font-medium mt-1"
                                style={{ fontSize: moderateScale(10.5) }}
                            >
                                Add and save your card details
                            </Text>

                            <Text
                                className="text-[#1F1F1F]/55 font-medium"
                                style={{ fontSize: moderateScale(9.5), marginTop: moderateScale(2) }}
                            >
                                Visa, MasterCard, Rupay & more
                            </Text>
                        </View>

                        <ArrowRightIcon width={moderateScale(18)} height={moderateScale(18)} color="#3F2516" strokeWidth={1.5} />
                    </TouchableOpacity>
                </View> */}

                {paymentMethods.length > 0 ? (
                    <>
                    
                        <Text
                            className='font-semibold mt-2'
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Saved Payment Methods
                        </Text>

                        <View
                            className="overflow-visible mt-3"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderRadius: moderateScale(20),
                                borderWidth: moderateScale(0.5)
                            }}
                        >
                            {paymentMethods.map((item, index) => {
                                const isLast = index === paymentMethods.length - 1
                                const Icon = item.icon

                                return (
                                    <React.Fragment key={item.id}>
                                        <View
                                            className="flex-row items-center relative"
                                            style={{
                                                paddingLeft: scale(14),
                                                paddingRight: scale(10),
                                                paddingVertical: verticalScale(11),
                                                zIndex: openMenu === item.id ? 100 : 1
                                            }}
                                        >
                                            <View
                                                className="items-center justify-center rounded-full"
                                                style={{
                                                    backgroundColor: hexToRgba(COLORS.neutralSurfaceColor, 0.65),
                                                    width: moderateScale(42),
                                                    height: moderateScale(42)
                                                }}
                                            >
                                                <Icon width={moderateScale(item.size)} height={moderateScale(item.size)} color={COLORS.primaryColor} />
                                            </View>

                                            <View
                                                className="flex-1"
                                                style={{ marginLeft: scale(11) }}
                                            >
                                                <View className="flex-row items-center gap-2">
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

                                                    {item.isDefault && (
                                                        <View
                                                            style={{
                                                                backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                                                borderRadius: moderateScale(10),
                                                                paddingHorizontal: scale(6),
                                                                paddingVertical: verticalScale(3)
                                                            }}
                                                        >
                                                            <Text
                                                                className="font-semibold uppercase"
                                                                style={{
                                                                    fontSize: moderateScale(7.5),
                                                                    color: COLORS.secondaryColor
                                                                }}
                                                            >
                                                                Default
                                                            </Text>
                                                        </View>
                                                    )}
                                                </View>

                                                {item.description && (
                                                    <Text
                                                        numberOfLines={1}
                                                        className="font-medium"
                                                        style={{
                                                            color: hexToRgba(COLORS.primaryTextColor, 0.65),
                                                            fontSize: moderateScale(11),
                                                            marginTop: verticalScale(4)
                                                        }}
                                                    >
                                                        {item.description}
                                                    </Text>
                                                )}
                                            </View>

                                            <View
                                                className="flex-row items-center"
                                                style={{
                                                    gap: scale(5),
                                                    marginLeft: scale(8)
                                                }}
                                            >
                                                {item.paymentType && (
                                                    <View
                                                        className="items-center justify-center"
                                                        style={{
                                                            borderWidth: moderateScale(0.7),
                                                            borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                            borderRadius: moderateScale(8),
                                                            paddingHorizontal: scale(7),
                                                            paddingVertical: verticalScale(3)
                                                        }}
                                                    >
                                                        <Text
                                                            numberOfLines={1}
                                                            className="font-semibold uppercase"
                                                            style={{
                                                                fontSize: moderateScale(8.5),
                                                                color: COLORS.primaryTextColor
                                                            }}
                                                        >
                                                            {item.paymentType}
                                                        </Text>
                                                    </View>
                                                )}

                                                <View
                                                    ref={(ref) => {
                                                        menuRefs.current[item.id] = ref
                                                    }}
                                                    collapsable={false}
                                                >
                                                    <TouchableOpacity
                                                        activeOpacity={0.95}
                                                        onPress={() => {
                                                            if (openMenu === item.id) {
                                                                setOpenMenu(null)
                                                                return
                                                            }

                                                            handleOpenMenu(item.id)
                                                        }}
                                                        className="items-center justify-center"
                                                        style={{
                                                            width: moderateScale(30),
                                                            height: moderateScale(30)
                                                        }}
                                                    >
                                                        <EllipsisVerticalIcon
                                                            width={moderateScale(19)}
                                                            height={moderateScale(19)}
                                                            color={hexToRgba(COLORS.primaryTextColor, 0.65)}
                                                            strokeWidth={1.8}
                                                        />
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        </View>

                                        {!isLast && (
                                            <View
                                                style={{
                                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                    height: 1,
                                                    marginHorizontal: scale(14)
                                                }}
                                            />
                                        )}
                                    </React.Fragment>
                                )
                            })}
                        </View>
                    </>
                ) : (
                    <View
                        className="items-center -mt-10"
                        style={{ paddingHorizontal: scale(30) }}
                    >
                        <Image
                            source={require("@/assets/images/EmptyPaymentMethodIllustration.png")}
                            contentFit="contain"
                            cachePolicy="memory-disk"
                            style={{
                                width: moderateScale(175),
                                height: moderateScale(175)
                            }}
                        />

                        <Text
                            className="font-extrabold text-center"
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            No saved payment methods yet
                        </Text>  

                        <Text
                            className="font-medium text-center"
                            style={{
                                color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                fontSize: moderateScale(11),
                                marginTop: verticalScale(4),
                                lineHeight: moderateScale(14),
                                paddingHorizontal: scale(20)
                            }}
                        >
                            Payment methods you use will be saved automatically for faster checkout.
                        </Text>  
                    </View>
                )}
            </ScrollView>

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

                    {selectedMenuItem && (
                        <View
                            className="absolute"
                            style={{
                                backgroundColor: COLORS.primaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                top: menuPosition.top,
                                left: menuPosition.left,
                                width: MENU_WIDTH,
                                borderRadius: moderateScale(16),
                                paddingVertical: verticalScale(5),
                                borderWidth: moderateScale(0.7)
                            }}
                        >
                            {!selectedMenuItem.isDefault && (
                                <>
                                    <TouchableOpacity
                                        activeOpacity={0.9}
                                        onPress={() => handleSetDefault(selectedMenuItem.id)}
                                        style={{
                                            paddingHorizontal: scale(14),
                                            paddingVertical: verticalScale(8)
                                        }}
                                    >
                                        <Text
                                            className="font-medium"
                                            style={{
                                                fontSize: moderateScale(13),
                                                color: hexToRgba(COLORS.primaryTextColor, 0.85)
                                            }}
                                        >
                                            Set as Default
                                        </Text>
                                    </TouchableOpacity>

                                    <View
                                        style={{
                                            backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                            height: 1,
                                            marginHorizontal: scale(10)
                                        }}
                                    />
                                </>
                            )}

                            <TouchableOpacity
                                activeOpacity={0.9}
                                onPress={() => handleRemovePayment(selectedMenuItem.id)}
                                style={{
                                    paddingHorizontal: scale(14),
                                    paddingVertical: verticalScale(8)
                                }}
                            >
                                <Text
                                    className="font-medium"
                                    style={{
                                        fontSize: moderateScale(13),
                                        color: COLORS.errorTextColor
                                    }}
                                >
                                    Remove
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </Modal>
        </SafeAreaView>
    )
}