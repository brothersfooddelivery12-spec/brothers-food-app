import GoogleIcon from '@/assets/icon/Google.svg'
import IndiaFlag from '@/assets/icon/India.svg'
import GradientButton from "@/components/GradientButton"
import { useAuthStore } from "@/Stores/auth-store"
import { tokenStorage } from "@/Stores/token-storage"
import { hexToRgba } from '@/utils/hexToRgba'
import { GoogleSignin } from "@react-native-google-signin/google-signin"
import { Image } from 'expo-image'
import { LinearGradient } from "expo-linear-gradient"
import { router } from "expo-router"
import { useEffect, useRef, useState } from "react"
import { Animated, ImageBackground, Keyboard, StatusBar, Text, TextInput, TouchableOpacity, View } from "react-native"
import { KeyboardAwareScrollView } from "react-native-keyboard-controller"
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import "../../config/googleSignIn"
import { googleSignIn, sendOtp } from "../../Services/api-service"
import { hideLoader, showLoader } from "../../Services/loader-service"
import { useToast } from "../hook/ToastContext"
import { useAppTheme } from '../hook/use-app-theme'

export default function LoginScreen() {
    const { COLORS } = useAppTheme()
    const logoScale = useRef(new Animated.Value(0.8)).current

    const [mobileNumber, setMobileNumber] = useState("")
    const [loading, setLoading] = useState(false)
    const [mobileNumberError, setMobileNumberError] = useState(false)
    const {showToast} = useToast()

    const heroHeight = verticalScale(300)
    const logoSize = moderateScale(120)
    const logoTextSize = moderateScale(16)
    const taglineTextSize = moderateScale(7)
    const iconSize = moderateScale(15)

    const formatMobileNumber = (text: string) => {
        let numbersOnly = text.replace(/\D/g, "")

        if (numbersOnly.startsWith("91") && numbersOnly.length > 10) {
            numbersOnly = numbersOnly.slice(2)
        }

        numbersOnly = numbersOnly.slice(0, 10)

        setMobileNumber(numbersOnly)
    }

    const handleLogin = async () => {
        if (mobileNumber.length !== 10) {
            setMobileNumberError(true)
            return
        }

        if (loading) return

        setMobileNumberError(false)
        setLoading(true)

        try {
            console.log("Sending OTP to:", mobileNumber)

            const res = await sendOtp({
                phone: mobileNumber,
                purpose: "LOGIN"
            })

            console.log("Send OTP response:", res.data)

            if (res.data.success) {
                showToast(res.data.message, "success")

                router.push({
                    pathname: "/verifyOtp",
                    params: {
                        mobileNumber,
                        purpose: "LOGIN"
                    }
                })

                return
            }

            showToast(res.data.message || "Unable to send OTP", "warning")
        } catch (error: any) {
            console.error("Send OTP error:", error?.response?.data || error)

            showToast(error?.response?.data?.message || "Unable to send OTP","warning")
        } finally {
            setLoading(false)
        }
    }

    const handleGoogleSignIn = async () => {
        try {
            await GoogleSignin.hasPlayServices({
                showPlayServicesUpdateDialog: true,
            })

            const response = await GoogleSignin.signIn()

            console.log("Google SignIn Response:", response)

            const idToken = response.data?.idToken

            if (!idToken) {
                showToast("Google account not found.", "warning")

                return
            }

            showLoader()

            try {
                const res = await googleSignIn({
                    id_token: idToken,
                    role: "USER",
                })

                console.log("Google Login Response:", res.data)

                if (!res.data.success) {
                    showToast(res.data.message || "Unable to sign in with Google.", "warning")

                    return
                }

                const authData = res.data.data

                await tokenStorage.setAccessToken(authData.access_token)
                await tokenStorage.setRefreshToken(authData.refresh_token)

                useAuthStore.getState().setUser({
                    id: authData.user.id,
                    name: authData.user.name,
                    dateOfBirth: authData.user.dob,
                    email: authData.user.email,
                    phone: authData.user.phone,
                    role: authData.user.role,
                    isActive: authData.user.is_active,
                    profileImage: authData.user.picture_url,
                    vegMode: true
                })

                showToast(res.data.message || "Google login successful", "success")

                router.replace("/(tabs)/home")
            } finally {
                hideLoader()
            }
        } catch (error: any) {
            console.error("Google Sign In Error:", error)

            if (error?.code === "SIGN_IN_CANCELLED") {
                return
            }

            showToast("Unable to sign in with Google.", "warning")
        } finally {
            hideLoader()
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
                style={{ height: heroHeight }}
            >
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

            <SafeAreaView edges={["top","bottom"]} className="flex-1">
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
                                fontSize: moderateScale(22),
                                color: COLORS.primaryTextColor
                            }}
                        >
                            Welcome to Brothers
                        </Text>

                        <Text
                            className="font-mediu text-center"
                            style={{
                                marginTop: verticalScale(3),
                                fontSize: moderateScale(11.5),
                                color: hexToRgba(COLORS.primaryTextColor, 0.65)
                            }}
                        >
                            Log in or create an account to order{"\n"}your favorite meals
                        </Text>

                        <Text
                            className="font-medium self-start"
                            style={{
                                fontSize: moderateScale(13),
                                marginTop: verticalScale(25),
                                marginLeft: scale(6),
                                color: hexToRgba(COLORS.primaryTextColor, 0.85)
                            }}
                        >
                            Mobile Number
                        </Text>

                        <View className="w-full flex-row overflow-hidden"
                            style={{
                                marginTop: verticalScale(6),
                                height: verticalScale(48),
                                borderRadius: moderateScale(18),
                                borderWidth: moderateScale(0.7),
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: mobileNumberError ? COLORS.errorBorderColor : hexToRgba(COLORS.primaryTextColor, 0.1)
                            }}
                        >
                            <View className="flex-row items-center justify-center relative" style={{ width: "22%" }}>
                                <IndiaFlag width={scale(20)} height={verticalScale(22)} style={{ marginRight: scale(6) }} />

                                <Text
                                    className="font-medium"
                                    style={{
                                        fontSize: moderateScale(14),
                                        color: COLORS.inputTextColor    
                                    }}
                                >
                                    +91
                                </Text>

                                <View
                                    className="absolute right-0 top-0 bottom-0"
                                    style={{
                                        width: scale(0.7),
                                        backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1)
                                    }}
                                />
                            </View>

                            <View className="flex-1 justify-center" style={{ paddingHorizontal: scale(10) }}>
                                <TextInput
                                    className="p-0 tracking-wide font-medium"
                                    style={{
                                        height: verticalScale(40),
                                        fontSize: moderateScale(13),
                                        textAlignVertical: "center",
                                        includeFontPadding: false,
                                        color: loading ? COLORS.disabledTextColor : COLORS.inputTextColor
                                    }}
                                    value={
                                        mobileNumber
                                            .replace(/(\d{5})(\d{0,5})/,"$1 $2")
                                            .trim()
                                    }
                                    onChangeText={(text) => {
                                        formatMobileNumber(text)
                                        setMobileNumberError(false)
                                    }}
                                    placeholder="Enter 10-digit mobile number"
                                    placeholderTextColor={ COLORS.placeholderTextColor }
                                    keyboardType="phone-pad"
                                    returnKeyType="done"
                                    autoCorrect={false}
                                    autoCapitalize="none"
                                    textContentType="telephoneNumber"
                                    autoComplete="tel"
                                    maxLength={16}
                                    selectionColor={ COLORS.selectionColor }
                                    editable={!loading}
                                    onSubmitEditing={() => {
                                        Keyboard.dismiss()
                                    }}
                                />
                            </View>
                        </View>

                        {mobileNumberError && (
                            <Text
                                className="self-start font-medium"
                                style={{
                                    marginTop: verticalScale(4),
                                    marginLeft: scale(8),
                                    fontSize: moderateScale(11),
                                    color: COLORS.errorTextColor
                                }}
                            >
                                Please enter a valid 10-digit mobile number
                            </Text>
                        )}

                        <GradientButton title="Login" onPress={handleLogin} loading={loading} />

                        <View
                            className="w-full flex-row items-center justify-center"
                            style={{ marginVertical: verticalScale(18) }}
                        >
                            <View
                                style={{
                                    height: verticalScale(1),
                                    width: scale(90),
                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1)
                                }}
                            />

                            <Text
                                className="font-medium"
                                style={{
                                    marginHorizontal: scale(8),
                                    fontSize: moderateScale(11),
                                    color: hexToRgba(COLORS.primaryTextColor, 0.45)
                                }}
                            >
                                Or Continue With
                            </Text>

                            <View
                                style={{
                                    height: verticalScale(1),
                                    width: scale(90),
                                    backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.1)
                                }}
                            />
                        </View>

                        <TouchableOpacity
                            disabled={loading}
                            activeOpacity={0.95}
                            onPress={handleGoogleSignIn}
                            className="w-full flex-row items-center justify-center"
                            style={{
                                borderRadius: moderateScale(32),
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                marginBottom: verticalScale(14),
                                height: verticalScale(48),
                                paddingVertical: verticalScale(12),
                                borderWidth: moderateScale(0.7)
                            }}
                        >
                            <GoogleIcon width={scale(20)} height={scale(20)} style={{ marginRight: scale(6) }} />

                            <Text
                                className="tracking-wide font-semibold"
                                style={{
                                    fontSize: moderateScale(14),
                                    color: COLORS.primaryTextColor    
                                }}
                            >
                                Continue with Google
                            </Text>
                        </TouchableOpacity>

                        {/* <View
                            className="w-full flex-row items-center justify-center"
                            style={{ marginVertical: verticalScale(8) }}
                        >
                            <Text className="font-medium text-[#1F1F1F]/60" style={{ fontSize: moderateScale(11) }}>
                                Don't have an account?
                            </Text>

                            <TouchableOpacity
                                activeOpacity={0.95}
                                onPress={() => { router.push('/signUp') }}
                            >
                                <Text
                                    className="font-semibold text-[#3F2516]"
                                    style={{ marginLeft: scale(2), fontSize: moderateScale(11) }}
                                >
                                    Sign Up
                                </Text>
                            </TouchableOpacity>
                        </View> */}
                    </View> 
                </KeyboardAwareScrollView>
            </SafeAreaView>
        </View>
    )
}