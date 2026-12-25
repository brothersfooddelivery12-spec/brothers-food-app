import RefreshIcon from '@/assets/icon/RefreshIcon.svg'
import GradientButton from "@/components/GradientButton"
import { hexToRgba } from '@/utils/hexToRgba'
import { Image } from 'expo-image'
import { LinearGradient } from "expo-linear-gradient"
import { router, useLocalSearchParams } from "expo-router"
import { useEffect, useRef, useState } from "react"
import { Animated, ImageBackground, Keyboard, Pressable, StatusBar, Text, TextInput, View } from "react-native"
import { KeyboardAwareScrollView } from "react-native-keyboard-controller"
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { sendOtp, verifyOtp } from "../../Services/api-service"
import { hideLoader, showLoader } from '../../Services/loader-service'
import { useAuthStore } from "../../Stores/auth-store"
import { tokenStorage } from '../../Stores/token-storage'
import { useToast } from "../hook/ToastContext"
import { useAppTheme } from '../hook/use-app-theme'

export default function VerifyOtpScreen() {
    const { COLORS } = useAppTheme()
    const {showToast} = useToast()
    const logoScale = useRef(new Animated.Value(0.8)).current
    const otpInputRef = useRef<TextInput>(null)
    const { mobileNumber, purpose } = useLocalSearchParams<{mobileNumber: string, purpose: "LOGIN" | "VERIFY"}>()

    const [otp, setOtp] = useState("")
    const [otpError, setOtpError] = useState("")
    const [loading, setLoading] = useState(false)
    const [resendTimer, setResendTimer] = useState(60)
    const [canResend, setCanResend] = useState(false)
    const [resending, setResending] = useState(false)
    const hasError = Boolean(otpError)

    const heroHeight = verticalScale(300)
    const logoSize = moderateScale(120)
    const logoTextSize = moderateScale(16)
    const taglineTextSize = moderateScale(7)
    const iconSize = moderateScale(15)

    const formattedNumber =
    typeof mobileNumber === "string"
        ? mobileNumber.replace(/(\d{5})(\d{5})/, "$1 $2")
        : ""

    const formatTimer = (seconds: number) => {
        const minutes = Math.floor(seconds / 60)
        const remainingSeconds = seconds % 60

        return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`
    }

    useEffect(() => {
        if(resendTimer <= 0) {
            setCanResend(true)
            return
        }

        const timer = setInterval(() => {
            setResendTimer((prev) => prev -1)
        }, 1000)

        return () => clearInterval(timer)
    }, [resendTimer])

    const handleOtpChange = (text: string) => {
        const numbersOnly = text.replace(/\D/g, "").slice(0, 6)

        setOtp(numbersOnly)

        if (otpError) {
            setOtpError("")
        }
    }

    const handleResend = async () => {
        if (!canResend || resending) {
            return
        }

        setResending(true)
        showLoader()

        try {
            const res = await sendOtp({
                phone: mobileNumber,
                purpose: purpose
            })

            console.log("Resend OTP Response:", res.data)

            if (!res.data.success) {
                showToast(res.data.message || "Failed to resend OTP.", "warning")

                return
            }

            setOtp("")
            setOtpError("")

            setResendTimer(60)
            setCanResend(false)

            showToast(res.data.message || "OTP sent successfully.", "success")
        } catch (error) {
            console.error("Resend OTP failed:", error)

            showToast("Unable to resend OTP. Please try again.", "warning")
        } finally {
            setResending(false)
            hideLoader()
        }
    }

    const handleVerify = async () => {
        if (otp.length === 0) {
            setOtpError("Please enter the OTP.")
            return
        }

        if (otp.length < 6) {
            setOtpError("Please enter the complete 6-digit OTP.")
            return
        }

        if (loading) return

        setOtpError("")
        setLoading(true)

        try {
            const res = await verifyOtp({
                phone: mobileNumber,
                otp,
                role: "USER",
                purpose
            })
            
            console.log("Verify OTP response:", res.data)

            if (res.data.success) {
                const authData = res.data.data

                await tokenStorage.setAccessToken(authData.access_token)

                await tokenStorage.setRefreshToken(authData.refresh_token)

                useAuthStore.getState().setAuthUser(
                    authData.user_id,
                    mobileNumber
                )

                showToast(res.data.message, "success")

                router.replace({
                    pathname: "/verification-success",
                    params: {
                        isExist: authData.is_exist,
                        UserMobileNumber: mobileNumber
                    }
                })

                return
            }

            setOtpError(res.data.message || "Invalid OTP. Please try again.")
        } catch (error: any) {
            console.error("Verify OTP error:", error?.message || error)

            showToast(error?.message || "Invalid OTP. Please try again.", "warning")

            setOtpError(error?.message || "Invalid OTP. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        Animated.sequence([
          Animated.parallel([
            Animated.spring(logoScale, {
              toValue: 1,
              friction: 7,
              tension: 50,
              useNativeDriver: true,
            }),
          ])
        ]).start()
    }, [])

    return(
        <View
            className="flex-1"
            style={{ backgroundColor: COLORS.primaryBackgroundColor }}
        >
            <StatusBar
                translucent
                backgroundColor="transparent"
                barStyle="light-content"
            />

            <View
                className="absolute left-0 right-0 top-0"
                style={{
                    height: heroHeight
                }}
            >
                {/* <TouchableOpacity
                    activeOpacity={0.95}
                    onPress={() => router.back()}
                    className="absolute top-0 left-3 z-30 rounded-full bg-white items-center justify-center"
                    style={{
                        height: scale(42),
                        width: scale(42),
                        marginTop: insets.top + verticalScale(12)
                    }}
                >
                    <ArrowLeft width={scale(22)} height={scale(22)} color={"#1F1F1F"} strokeWidth={2} style={{ marginRight: scale(3) }} />
                </TouchableOpacity> */}

                <ImageBackground
                    source={require("@/assets/images/backgroundImage.png")}
                    resizeMode="cover"
                    className="h-full w-full"
                >

                <View className="absolute inset-0 bg-black/15" />

                <LinearGradient
                    colors={[
                        "transparent",
                        hexToRgba(COLORS.primaryBackgroundColor, 0.08),
                        hexToRgba(COLORS.primaryBackgroundColor, 0.25),
                        hexToRgba(COLORS.primaryBackgroundColor, 0.55),
                        hexToRgba(COLORS.primaryBackgroundColor, 0.85),
                        COLORS.primaryBackgroundColor
                    ]}
                    locations={[0, 0.25, 0.48, 0.68, 0.86, 1]}
                    style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: "100%"
                    }}
                />
                </ImageBackground>
            </View>

            <SafeAreaView edges={["top","bottom"]} className="flex-1 z-20">
                <KeyboardAwareScrollView
                    className="flex-1"
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingTop: heroHeight * 0.58,
                        paddingBottom: verticalScale(25)
                    }}
                    bottomOffset={30}
                    extraKeyboardSpace={20}
                >
                    <View 
                        className="w-full items-center"
                        style={{
                            paddingHorizontal: scale(14),
                            borderTopEndRadius: moderateScale(22),
                            borderTopStartRadius: moderateScale(22),
                            backgroundColor: COLORS.primaryBackgroundColor
                        }}
                    >
                        <Animated.View
                            className="overflow-hidden"
                            style={{
                                width: logoSize,
                                height: logoSize,
                                borderRadius: moderateScale(32),
                                borderWidth: moderateScale(2),
                                borderColor: COLORS.primaryBackgroundColor,
                                marginTop: -logoSize * 0.35,
                                transform: [{ scale: logoScale }],
                                shadowColor: COLORS.primaryBackgroundColor,
                                shadowOffset: {
                                    width: 0,
                                    height: verticalScale(14)
                                },
                                shadowOpacity: 0.35,
                                shadowRadius: moderateScale(32),
                                elevation: 8
                            }}
                        >
                            <LinearGradient
                                colors={[
                                    COLORS.brandGradientStart,
                                    COLORS.brandGradientEnd
                                ]}
                                locations={[0, 1]}
                                style={{
                                    flex: 1,
                                    alignItems: "center",
                                    justifyContent: "center"
                                }}
                            >
                                <Image
                                    source={require("@/assets/images/Transparent_Logo.png")}
                                    contentFit="cover"
                                    style={{
                                        width: moderateScale(95),
                                        height: moderateScale(95)
                                    }}
                                />

                                {/* <View className="flex-row items-center justify-center">
                                    <Text
                                        className="font-bold text-[#CEAB3D] text-[80%]"
                                        style={{
                                            fontSize: logoTextSize,
                                            letterSpacing: scale(0.25)
                                        }}
                                    >
                                        BR
                                    </Text>

                                    <View style={{ marginBottom: verticalScale(2) }}>
                                        <LocationIcon color={"#CEAB3D"} width={iconSize} height={iconSize}/>
                                    </View>

                                    <Text
                                        className="font-bold text-[#CEAB3D]"
                                        style={{
                                            fontSize: logoTextSize,
                                            letterSpacing: scale(0.25)
                                        }}
                                    >
                                        THERS
                                    </Text>
                                </View>

                                <View 
                                    className="flex-row items-center justify-center"
                                    style={{ marginTop: -verticalScale(0.6) }}
                                >
                                    <View className="bg-[#E8B93F]/85 rounded-full"
                                        style={{
                                            width: scale(5.4),
                                            height: verticalScale(1),
                                            marginRight: scale(2.5)
                                        }}
                                    />

                                    <Text
                                        className="font-medium text-center text-[#E8B93F]/85"
                                        style={{
                                            fontSize: taglineTextSize,
                                            letterSpacing: scale(0.25)
                                        }}
                                        numberOfLines={1}
                                        adjustsFontSizeToFit
                                        minimumFontScale={0.7}
                                    >
                                        FOOD DELIVERY
                                    </Text>

                                    <View className="bg-[#E8B93F]/85 rounded-full"
                                        style={{
                                            width: scale(5.4),
                                            height: verticalScale(1),
                                            marginLeft: scale(1.25)
                                        }}
                                    />
                                </View> */}
                            </LinearGradient>
                        </Animated.View>

                        <Text
                            className="font-extrabold"
                            style={{
                                marginTop: verticalScale(14),
                                fontSize: moderateScale(21),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Enter Verification Code
                        </Text>

                        <Text
                            className="font-mediu text-center"
                            style={{
                                marginTop: verticalScale(3),
                                fontSize: moderateScale(11),
                                color: hexToRgba(COLORS.primaryTextColor, 0.65)
                            }}
                        >
                            Enter the 6-digit code sent to your mobile number
                        </Text>

                        <View
                            className="flex-row items-center justify-center"
                            style={{ marginTop: verticalScale(2) }}
                        >
                            <Text
                                className="font-semibold"
                                style={{
                                    fontSize: moderateScale(11),
                                    color: COLORS.primaryTextColor
                                }}
                            >
                                +91 {formattedNumber}
                            </Text>

                            <Pressable
                                style={{ marginLeft: scale(6) }}
                                onPress={() => router.back()}
                            >
                                <Text
                                    className="font-semibold"
                                    style={{
                                        fontSize: moderateScale(13),
                                        color: COLORS.accentColor
                                    }}
                                >
                                    Change
                                </Text>
                            </Pressable>
                        </View>

                        <View className="relative w-full" style={{ marginTop: verticalScale(28) }}>
                            <TextInput
                                ref={otpInputRef}
                                value={otp}
                                onChangeText={handleOtpChange}
                                keyboardType="number-pad"
                                maxLength={6}
                                autoFocus
                                caretHidden
                                pointerEvents={loading ? "none" : "auto"}
                                className="absolute inset-0 z-10 opacity-0"
                                editable={!loading}
                                returnKeyType="done"
                                onSubmitEditing={() => Keyboard.dismiss()}
                            />

                            <View className="flex-row justify-center" style={{ gap: scale(4) }}>
                                {Array.from({ length: 6 }).map((_, index) => {
                                    const digit = otp[index]
                                    const isActive = index === Math.min(otp.length, 5)

                                    return (
                                        <View
                                            key={index}
                                            className="items-center justify-center"
                                            style={{
                                                backgroundColor: COLORS.secondaryBackgroundColor,
                                                borderWidth: moderateScale(0.7),
                                                borderColor: hasError ? COLORS.errorBorderColor
                                                    : isActive ? hexToRgba(COLORS.accentColor, 0.75) : hexToRgba(COLORS.primaryTextColor, 0.1),
                                                height: scale(50),
                                                width: scale(50),
                                                borderRadius: moderateScale(18)
                                            }}
                                        >
                                            <Text
                                                className="font-semibold"
                                                style={{
                                                    fontSize: moderateScale(18),
                                                    color: COLORS.inputTextColor
                                                }}
                                            >
                                                {digit || ""}
                                            </Text>
                                        </View>
                                    )
                                })}
                            </View>
                        </View>

                        {otpError && (
                            <Text
                                className="self-start font-medium]"
                                style={{
                                    marginTop: verticalScale(6),
                                    marginLeft: scale(8),
                                    fontSize: moderateScale(11),
                                    color: COLORS.errorTextColor
                                }}
                            >
                                {otpError}
                            </Text>
                        )}

                        <View
                            className="flex-row items-center w-full"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderWidth: moderateScale(0.5),
                                padding: scale(12),
                                marginTop: verticalScale(24),
                                gap: scale(10),
                                borderRadius: moderateScale(18)
                            }}
                        >
                            <View
                                className="items-center justify-center rounded-full"
                                style={{
                                    width: scale(40),
                                    height: scale(40),
                                    backgroundColor: hexToRgba(COLORS.primaryColor, 0.15)
                                }}
                            >
                                <RefreshIcon width={moderateScale(20)} height={moderateScale(20)} color={COLORS.primaryColor} strokeWidth={2.2} />
                            </View>

                            <View className="flex-1 justify-center">
                                <Text
                                    className="font-semibold"
                                    style={{
                                        fontSize: moderateScale(12.5),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    Didn't receive the code?
                                </Text>

                                <Text
                                    className="font-semibold"
                                    style={{
                                        color: hexToRgba(COLORS.primaryTextColor, 0.6),
                                        marginTop: verticalScale(4),
                                        fontSize: moderateScale(11)
                                    }}
                                >
                                    {canResend ? (
                                        "You can request a new code now"
                                    ) : (
                                        <>
                                            You can request a new code in{" "}
                                            <Text
                                                className="font-semibold"
                                                style={{
                                                    fontSize: moderateScale(11),
                                                    color: COLORS.primaryTextColor
                                                }}
                                            >
                                                {formatTimer(resendTimer)}
                                            </Text>
                                        </>
                                    )}
                                </Text>
                            </View>

                            <Pressable
                                onPress={handleResend}
                                disabled={!canResend || resending}
                                hitSlop={8}
                            >
                                <Text
                                    className="font-semibold"
                                    style={{
                                        color: canResend ? COLORS.accentColor : hexToRgba(COLORS.primaryTextColor, 0.3),
                                        fontSize: moderateScale(13),
                                        marginRight: scale(3)
                                    }}
                                >
                                    {"Resend"}
                                </Text>
                            </Pressable>
                        </View>

                        <GradientButton title="Verify & Continue" onPress={handleVerify} loading={loading} />
                    </View>
                </KeyboardAwareScrollView>
            </SafeAreaView>
        </View>
    )                
}