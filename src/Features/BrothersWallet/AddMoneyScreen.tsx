import { verifyCashfreePayment } from '@/Services/api-service'
import { hideLoader, showLoader } from '@/Services/loader-service'
import { topupWallet } from '@/Services/wallet-service'
import { SavedPaymentMethod, usePaymentMethodStore } from '@/Stores/usePaymentMethodStore'
import BackArrowIcon from '@/assets/icon/ArrowLeft.svg'
import BHIMUpiIcon from '@/assets/icon/BHIMUpiIcon.svg'
import GooglePayIcon from '@/assets/icon/GooglePayIcon.svg'
import PaytmIcon from '@/assets/icon/PaytmLogo.svg'
import PhonePeIcon from '@/assets/icon/PhonePe.svg'
import SuperMoneyIcon from '@/assets/icon/SuperMoneyLogo.svg'
import UpiIcon from '@/assets/icon/upi.svg'
import GradientButton from '@/components/GradientButton'
import { hexToRgba } from '@/utils/hexToRgba'
import { router } from "expo-router"
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Keyboard, Pressable, StatusBar, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'
import { CashfreePaymentError, useCashfreeUpi } from '../hook/useCashfreeUpi'

const AMOUNTS = [
    500,
    1000,
    2000,
    5000,
    10000,
    20000
]

export default function AddMoneyScreen(){
    const { COLORS, isDark } = useAppTheme()
    const { width } = useWindowDimensions()
    const {showToast} = useToast()

    const [loading, setLoading] = useState(false)
    const [selectedAmount, setSelectedAmount] = useState<number | null>(500)
    const [amount, setAmount] = useState("")
    const [amountError, setAmountError] = useState(false)
    const [selectedPayment, setSelectedPayment] = useState<string | null>(null)

    const {savedPaymentMethods, addPaymentMethod, removePaymentMethod} = usePaymentMethodStore()
    const currentPaymentUpiRef = useRef<SavedPaymentMethod | null>(null)
    const amountRef = useRef<TextInput>(null)

    const horizontalPadding = scale(14)
    const gap = scale(8)

    const cardWidth = useMemo(() => {
        return (width - horizontalPadding * 2 - gap * 2) / 3
    }, [width, horizontalPadding, gap])

    const [creatingOrder, setCreatingOrder] = useState(false)
    const [verifyingPayment, setVerifyingPayment] = useState(false)
    const [processingUpiApp, setProcessingUpiApp] = useState<string | null>(null)

    const paymentHandledRef = useRef(false)
    const paymentVerifyingRef = useRef(false)

    const handleVerifyPayment = useCallback(async (cashfreeOrderId: string) => {
        if (paymentHandledRef.current || paymentVerifyingRef.current) {
            return
        }

        try {
            paymentVerifyingRef.current = true

            setVerifyingPayment(true)
            showLoader()

            console.log("Verifying payment:", cashfreeOrderId)

            const res = await verifyCashfreePayment({order_id: cashfreeOrderId})

            console.log("Verify response:", res.data)

            const message = res?.data.message?.trim().toLowerCase() ?? ""
            const paymentStatus = res?.data?.status?.trim().toLowerCase() ?? ""

            if (res?.data.success &&
                (
                    paymentStatus === "success" ||
                    message === "payment is completed" ||
                    message === "payment verified successfully"
                )
            ) {
                paymentHandledRef.current = true

                if (currentPaymentUpiRef.current) {
                    console.log(
                        "Saving payment method:",
                        currentPaymentUpiRef.current
                    )

                    addPaymentMethod(
                        currentPaymentUpiRef.current
                    )

                    currentPaymentUpiRef.current = null
                }

                setProcessingUpiApp(null)

                showToast("Money added to wallet", "success")

                router.back()

                return
            }

            if (
                paymentStatus === "pending" ||
                paymentStatus === "incomplete" ||
                message === "payment is still incomplete"
            ) {
                setProcessingUpiApp(null)

                showToast("Payment is incomplete", "warning")

                return
            }

            setProcessingUpiApp(null)

            showToast(res.data.message || "Payment is being verified.", "warning")
        } catch (error: any) {
            console.log("Payment verification error:", error)

            currentPaymentUpiRef.current = null

            setProcessingUpiApp(null)

            showToast(error?.message || "Unable to verify payment.", "warning")
        } finally {
            paymentVerifyingRef.current = false

            setVerifyingPayment(false)
            hideLoader()
        }
    },[router])

    const handlePaymentError = useCallback(
        async (error: CashfreePaymentError) => {
            console.log("Cashfree payment error:", {
                message: error.message,
                orderId: error.orderId,
                code: error.code,
                type: error.type,
                status: error.status,
                originalError: error.originalError
            })

            // Payment already handled successfully
            if (paymentHandledRef.current) {
                return
            }

            // Verification already running
            if (paymentVerifyingRef.current) {
                return
            }

            // Cashfree may call onError when user returns
            // from its payment result screen.
            // Verify with backend before treating it as failed.
            if (error.orderId) {
                await handleVerifyPayment(
                    error.orderId
                )

                return
            }

            currentPaymentUpiRef.current = null
            setCreatingOrder(false)
            setVerifyingPayment(false)
            setProcessingUpiApp(null)

            hideLoader()

            showToast(error.message || "Payment was not completed", "warning")
        },
        [
            handleVerifyPayment,
            hideLoader,
            showToast
        ]
    )

    const {
        upiApps,
        loadingApps,
        fetchUpiApps,
        startUpiPayment
    } = useCashfreeUpi({
        onVerify: handleVerifyPayment,

        onError: handlePaymentError
    })
    
    useEffect(() => {
        fetchUpiApps()
    }, [fetchUpiApps])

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

    const deviceUpiMethods = useMemo(() => {
        return upiApps.map((app) => ({
            id: `upi-${app.appPackage}`,
            title: app.appName || getUpiAppName(app.appPackage),
            description: "Pay securely using UPI",
            paymentType: "UPI" as const,
            packageName: app.appPackage,
            icon: getUpiAppIcon(app.appPackage),
            size: 23
        }))
    }, [upiApps])

    const defaultPaymentMethod = useMemo(() => {
        return (
            savedPaymentMethods.find((item) => item.isDefault) ?? null
        )
    }, [savedPaymentMethods])

    useEffect(() => {
        if (selectedPayment) {
            return
        }

        if (!defaultPaymentMethod) {
            return
        }

        if (defaultPaymentMethod.type === "UPI") {
            const isAvailable = deviceUpiMethods.some((item) => item.id === defaultPaymentMethod.id)

            if (!isAvailable) {
                return
            }
        }

        setSelectedPayment(defaultPaymentMethod.id)
    }, [defaultPaymentMethod, deviceUpiMethods, selectedPayment])

    const savedUpiMethods = useMemo(() => {
        return savedPaymentMethods.filter(
            (item) =>
                item.type === "UPI" &&
                !!item.packageName
        )
    }, [savedPaymentMethods])

    const savedDeviceUpiMethods = useMemo(() => {
        return savedUpiMethods
            .map((savedMethod) => {
                return (
                    deviceUpiMethods.find((item) => item.packageName === savedMethod.packageName) ?? null
                )
            })
            .filter((item): item is NonNullable<typeof item> => item !== null)
    }, [savedUpiMethods, deviceUpiMethods])

    const selectedUpiMethod = useMemo(() => {
        return (
            deviceUpiMethods.find((item) => item.id === selectedPayment) ?? null
        )
    }, [deviceUpiMethods, selectedPayment])

    const otherUpiMethods = useMemo(() => {
        const savedPackages = new Set(
            savedUpiMethods
                .map((item) => item.packageName)
                .filter(Boolean)
        )

        return deviceUpiMethods.filter((item) => !savedPackages.has(item.packageName))
    }, [deviceUpiMethods, savedUpiMethods])

    const handleAddMoney = useCallback(async () => {
        if (loading || creatingOrder || verifyingPayment) {
            return
        }

        const finalAmount = amount.trim() ? Number(amount) : selectedAmount ?? 0

        if (!finalAmount || Number.isNaN(finalAmount)) {
            setAmountError(true)

            showToast("Please enter a valid amount", "info")

            return
        }

        if (finalAmount < 100) {
            setAmountError(true)

            showToast("Minimum amount is ₹100", "info")

            return
        }

        if (finalAmount > 50000) {
            setAmountError(true)

            showToast("Maximum amount is ₹50,000", "info")

            return
        }

        if (!selectedPayment) {
            showToast("Please select a payment method", "info")

            return
        }

        if (!selectedUpiMethod) {
            showToast("Please select a UPI app", "info")

            return
        }

        try {
            setLoading(true)
            setCreatingOrder(true)

            showLoader()

            paymentHandledRef.current = false
            paymentVerifyingRef.current = false
            
            currentPaymentUpiRef.current = {
                id: selectedUpiMethod.id,
                type: "UPI",
                name: selectedUpiMethod.title,
                packageName: selectedUpiMethod.packageName
            }

            console.log("Wallet topup amount:", finalAmount)

            const res = await topupWallet({
                amount: finalAmount
            })

            console.log("Wallet topup response:", res.data)

            if (!res.data.success) {
                showToast(res.data.message || "Unable to initiate wallet topup", "warning")

                return
            }

            const data = res.data.data ?? res.data
            const orderId = data?.payment_id
            const paymentSessionId = data?.payment_session_id

            if (!orderId || !paymentSessionId) {
                showToast("Unable to start payment", "warning")

                return
            }

            setProcessingUpiApp(selectedUpiMethod.packageName)

            setLoading(false)
            setCreatingOrder(false)

            hideLoader()

            await startUpiPayment({
                orderId,
                paymentSessionId,
                appPackage: selectedUpiMethod.packageName
            })
        } catch (error: any) {
            console.log("Wallet topup error:", error)

            setProcessingUpiApp(null)

            showToast(error?.message || "Unable to add money", "warning")
        } finally {
            setLoading(false)
            setCreatingOrder(false)

            hideLoader()
        }
    }, [
        amount,
        selectedAmount,
        selectedPayment,
        selectedUpiMethod,
        loading,
        creatingOrder,
        verifyingPayment,
        startUpiPayment
    ])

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
                        Add Money
                    </Text>
                                        
                    <Text
                        className="font-medium"
                        style={{
                            fontSize: moderateScale(11),
                            color: hexToRgba(COLORS.primaryTextColor, 0.65)
                        }}
                    >
                        Top up your Brothers Wallet
                    </Text>
                </View>
            </View>

            <FlatList
                data={[{}]}
                renderItem={null}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="none"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: scale(14),
                    paddingBottom: verticalScale(25),
                    gap: verticalScale(8)
                }}
                ListHeaderComponent={
                    <>
                        <Text
                            className='font-semibold'
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Select Amount
                        </Text>

                        <View
                            className="flex-row flex-wrap mt-3"
                            style={{ gap }}
                        >
                            {AMOUNTS.map((amount) => {
                                const isSelected = selectedAmount === amount

                                return (
                                    <TouchableOpacity
                                        key={amount}
                                        activeOpacity={0.95}
                                        onPress={() => {
                                            setSelectedAmount(amount)

                                            setAmount("")
                                            setAmountError(false)
                                        }}
                                        className="items-center justify-center"
                                        style={{
                                            width: cardWidth,
                                            height: verticalScale(38),
                                            borderRadius: moderateScale(14),
                                            backgroundColor: isSelected ? COLORS.primaryColor : COLORS.secondaryBackgroundColor,
                                            borderWidth: 0.5,
                                            borderColor: hexToRgba(COLORS.primaryTextColor, 0.1)
                                        }}
                                    >
                                        <Text
                                            className="font-bold"
                                            style={{
                                                fontSize: moderateScale(14),
                                                color: isSelected ? COLORS.primaryBackgroundColor : COLORS.primaryTextColor
                                            }}
                                        >
                                            ₹{amount.toLocaleString("en-IN")}
                                        </Text>
                                    </TouchableOpacity>
                                )
                            })}
                        </View>

                        <View
                            className="flex-row items-center mx-5"
                            style={{ marginTop: verticalScale(18) }}
                        >
                            <View
                                className="flex-1"
                                style={{
                                    height: 1,
                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1)
                                }}
                            />

                            <Text
                                className="font-semibold"
                                style={{
                                    color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                    fontSize: moderateScale(11),
                                    marginHorizontal: scale(15)
                                }}
                            >
                                OR
                            </Text>

                            <View
                                className="flex-1"
                                style={{
                                    height: 1,
                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1)
                                }}
                            />
                        </View>

                        <Text
                            className='font-semibold'
                            style={{
                                color: hexToRgba(COLORS.primaryTextColor, 0.85),
                                fontSize: moderateScale(14),
                                marginTop: moderateScale(18)
                            }}
                        >
                            Enter Amount
                        </Text>

                        <Pressable
                            onPress={() => {
                                if (!loading) {
                                    amountRef.current?.focus()
                                }
                            }}
                            className="flex-row items-center overflow-hidden"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: amountError ? COLORS.errorBorderColor : hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderWidth: moderateScale(0.7),
                                marginTop: verticalScale(6),
                                paddingRight: scale(10),
                                paddingLeft: scale(9),
                                height: verticalScale(46),
                                borderRadius: moderateScale(18)
                            }}
                        >
                            <View
                                className="items-center justify-center"
                                style={{
                                    backgroundColor: hexToRgba(COLORS.neutralSurfaceColor, 0.65),
                                    width: moderateScale(36),
                                    height: moderateScale(36),
                                    borderRadius: moderateScale(10)
                                }}
                            >
                                <Text
                                    className="font-bold"
                                    style={{
                                        fontSize: moderateScale(18),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    ₹
                                </Text>
                            </View>

                            <View
                                className="flex-1 justify-center"
                                style={{ paddingHorizontal: scale(10) }}
                            >
                                <TextInput
                                    ref={amountRef}
                                    className="p-0 tracking-wide font-medium"
                                    style={{
                                        color: loading ? COLORS.disabledTextColor : COLORS.inputTextColor,
                                        height: verticalScale(40),
                                        fontSize: moderateScale(13),
                                        textAlignVertical: "center",
                                        includeFontPadding: false
                                    }}
                                    value={amount}
                                    onChangeText={(text) => {
                                        const cleaned = text.replace(/[^0-9]/g, "")

                                        setAmount(cleaned)
                                        setSelectedAmount(null)
                                        setAmountError(false)
                                    }}
                                    placeholder="Enter amount"
                                    placeholderTextColor={COLORS.placeholderTextColor}
                                    keyboardType="number-pad"
                                    returnKeyType="done"
                                    maxLength={7}
                                    selectionColor={COLORS.selectionColor}
                                    editable={!loading}
                                    onSubmitEditing={() => {
                                        Keyboard.dismiss()
                                    }}
                                />
                            </View>
                        </Pressable>

                        {amountError && (
                            <Text
                                className="self-start font-medium"
                                style={{
                                    color: COLORS.errorTextColor,
                                    marginTop: verticalScale(4),
                                    marginLeft: scale(8),
                                    fontSize: moderateScale(11)
                                }}
                            >
                                Please enter a valid amount
                            </Text>
                        )}

                        <Text
                            className='font-medium'
                            style={{
                                color: hexToRgba(COLORS.primaryTextColor, 0.65),
                                marginTop: verticalScale(5),
                                marginLeft: scale(8),
                                fontSize: moderateScale(11)
                            }}
                        >
                            Min ₹100  •  Max ₹50,000
                        </Text>

                         <View
                            className="flex-row items-end justify-between"
                            style={{ marginTop: verticalScale(14) }}
                        >
                            <View>
                                <Text
                                    className="font-bold"
                                    style={{
                                        color: COLORS.primaryTextColor,
                                        fontSize: moderateScale(14)
                                    }}
                                >
                                    Payment Method
                                </Text>

                                <Text
                                    className="font-medium"
                                    style={{
                                        color: hexToRgba(COLORS.primaryTextColor, 0.65),
                                        fontSize: moderateScale(11),
                                        marginTop: verticalScale(2)
                                    }}
                                >
                                    Choose how you'd like to pay
                                </Text>
                            </View>
                        </View>

                        {savedDeviceUpiMethods.length > 0 && (
                            <>
                                <Text
                                    className="font-medium mt-3 mb-2"
                                    style={{
                                        fontSize: moderateScale(12),
                                        color: hexToRgba(COLORS.primaryTextColor, 0.65),
                                    }}
                                >
                                    SAVED
                                </Text>
        
                                <View
                                    className="overflow-hidden"
                                    style={{
                                        backgroundColor: COLORS.secondaryBackgroundColor,
                                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                        borderRadius: moderateScale(20),
                                        borderWidth: moderateScale(0.5)
                                    }}
                                >
                                    {savedDeviceUpiMethods.map((item, index) => {
                                        const isSelected = selectedPayment === item.id
                                        const isLast = index === savedDeviceUpiMethods.length - 1
                                        const isProcessing = processingUpiApp === item.packageName
                                        const Icon = item.icon
        
                                        return (
                                            <React.Fragment key={item.id}>
                                                <TouchableOpacity
                                                    activeOpacity={0.95}
                                                    onPress={() => {
                                                        setSelectedPayment(item.id)
                                                    }}
                                                    className="flex-row items-center"
                                                    style={{
                                                        paddingHorizontal: scale(14),
                                                        paddingVertical: verticalScale(11),
                                                        opacity: processingUpiApp !== null && !isProcessing ? 0.5 : 1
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
                                                        <Icon width={moderateScale(item.size)} height={moderateScale(item.size)} color={COLORS.primaryTextColor} />
                                                    </View>
        
                                                    <View className="flex-1 ml-3">
                                                        <Text
                                                            className="font-semibold"
                                                            style={{
                                                                fontSize: moderateScale(14),
                                                                color: COLORS.primaryTextColor
                                                            }}
                                                        >
                                                            {item.title}
                                                        </Text>
        
                                                        {item.description && (
                                                            <Text
                                                                className="font-medium mt-1"
                                                                style={{
                                                                    fontSize: moderateScale(11),
                                                                    color: hexToRgba(COLORS.primaryTextColor, 0.65)    
                                                                }}
                                                            >
                                                                {item.description}
                                                            </Text>
                                                        )}
                                                    </View>
        
                                                    <View
                                                        className='items-center justify-center'
                                                        style={{
                                                            borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                            borderWidth: moderateScale(0.7),
                                                            borderRadius: moderateScale(8),
                                                            paddingHorizontal: scale(8),
                                                            paddingVertical: verticalScale(3)
                                                        }}
                                                    >
                                                        <Text 
                                                            className='font-medium uppercase'
                                                            style={{
                                                                fontSize: moderateScale(10),
                                                                color: COLORS.primaryTextColor
                                                            }}
                                                        >
                                                            {item.paymentType}
                                                        </Text>
                                                    </View>
        
                                                    <View
                                                        className="items-center justify-center ml-3"
                                                        style={{
                                                            width: moderateScale(22),
                                                            height: moderateScale(22),
                                                            borderRadius: "100%",
                                                            borderWidth: moderateScale(2),
                                                            borderColor: isSelected
                                                                ? COLORS.secondaryColor
                                                                : hexToRgba(COLORS.neutralSurfaceColor, 0.85),
                                                        }}
                                                    >
                                                        {isSelected && (
                                                            <View
                                                                style={{
                                                                    width: moderateScale(14),
                                                                    height: moderateScale(14),
                                                                    borderRadius: "100%",
                                                                    backgroundColor: COLORS.secondaryColor
                                                                }}
                                                            />
                                                        )}
                                                    </View>
                                                </TouchableOpacity>
        
                                                {!isLast && (
                                                    <View
                                                        style={{
                                                            backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                            height: moderateScale(0.5),
                                                            marginHorizontal: scale(14)
                                                        }}
                                                    />
                                                )}
                                            </React.Fragment>
                                        )
                                    })}
                                </View>
                            </>
                        )}

                        {otherUpiMethods.length > 0 && (
                            <>
                                <Text
                                    className="font-medium mt-3 mb-2"
                                    style={{
                                        fontSize: moderateScale(12),
                                        color: hexToRgba(COLORS.primaryTextColor, 0.65)
                                    }}
                                >
                                    {savedPaymentMethods.length > 0 ? "Other UPI Apps" : "UPI Apps"}
                                </Text>

                                <View
                                    className="overflow-hidden"
                                    style={{
                                        backgroundColor: COLORS.secondaryBackgroundColor,
                                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                        borderRadius: moderateScale(20),
                                        borderWidth: moderateScale(0.5)
                                    }}
                                >
                                    {otherUpiMethods.map((item, index) => {
                                        const Icon = item.icon
                                        const isLast = index === otherUpiMethods.length - 1
                                        const isProcessing = processingUpiApp === item.packageName
                                        const isSelected = selectedPayment === item.id

                                        return (
                                            <React.Fragment
                                                key={item.id}
                                            >
                                                <TouchableOpacity
                                                    activeOpacity={0.95}
                                                    disabled={processingUpiApp !== null}
                                                    onPress={() => {
                                                        setSelectedPayment(item.id)
                                                    }}
                                                    className="flex-row items-center"
                                                    style={{
                                                        paddingHorizontal: scale(14),
                                                        paddingVertical: verticalScale(11),
                                                        opacity:  processingUpiApp !== null && !isProcessing ? 0.5 : 1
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
                                                        <Icon width={moderateScale(item.size)} height={moderateScale(item.size)} />
                                                    </View>

                                                    <View className="flex-1 ml-3">
                                                        <Text
                                                            className="font-semibold"
                                                            style={{
                                                                fontSize: moderateScale(14),
                                                                color: COLORS.primaryTextColor
                                                            }}
                                                        >
                                                            {item.title}
                                                        </Text>

                                                        <Text
                                                            className="font-medium mt-1"
                                                            style={{
                                                                fontSize: moderateScale(11),
                                                                color: hexToRgba(COLORS.primaryTextColor, 0.65)
                                                            }}
                                                        >
                                                            {item.description}
                                                        </Text>
                                                    </View>

                                                    <View
                                                        className="items-center justify-center ml-3"
                                                        style={{
                                                            width: moderateScale(22),
                                                            height: moderateScale(22),
                                                            borderRadius: "100%",
                                                            borderWidth: moderateScale(2),
                                                            borderColor: isSelected
                                                                ? COLORS.secondaryColor
                                                                : hexToRgba(COLORS.neutralSurfaceColor, 0.85)
                                                        }}
                                                    >
                                                        {isSelected && (
                                                            <View
                                                                style={{
                                                                    width: moderateScale(14),
                                                                    height: moderateScale(14),
                                                                    borderRadius: "100%",
                                                                    backgroundColor: COLORS.secondaryColor
                                                                }}
                                                            />
                                                        )}
                                                    </View>
                                                </TouchableOpacity>

                                                {!isLast && (
                                                    <View
                                                        style={{
                                                            backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                            height: moderateScale(0.5),
                                                            marginHorizontal: scale(14)
                                                        }}
                                                    />
                                                )}
                                            </React.Fragment>
                                        )
                                    })}
                                </View>
                            </>
                        )}

                        <GradientButton
                            title="Add Money"
                            onPress={handleAddMoney}
                            loading={loading || creatingOrder || verifyingPayment}
                        />
                    </>
                }
            />
        </SafeAreaView>
    )
}