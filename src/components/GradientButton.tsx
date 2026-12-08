import { useAppTheme } from "@/Features/hook/use-app-theme"
import { LinearGradient } from "expo-linear-gradient"
import LottieView from "lottie-react-native"
import { Text, TouchableOpacity, View } from "react-native"
import { moderateScale, verticalScale } from "react-native-size-matters"

type GradientButtonProps = {
    title: string,
    onPress: () => void,
    loading?: boolean
}

export default function GradientButton({ title, onPress, loading = false }: GradientButtonProps) {
    const { COLORS, isDark } = useAppTheme()

    return(
        <TouchableOpacity
            activeOpacity={0.95} 
            onPress={onPress}
            disabled={loading}
            className="w-full"
        >
            <View
                style={{
                    marginTop: verticalScale(22),
                    borderRadius: moderateScale(32)
                }}
            >
                <LinearGradient
                    colors={[
                        COLORS.primaryColor,
                        COLORS.primaryColor
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{
                        height: verticalScale(48),
                        width: "100%",
                        borderRadius: moderateScale(32),
                        justifyContent: "center",
                        alignItems: "center"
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
                                width: isDark ? moderateScale(40) : moderateScale(70),
                                height: isDark ? moderateScale(40) : moderateScale(70)
                            }}
                        />
                    ) : (
                        <Text
                            className="tracking-wide font-semibold"
                            style={{
                                fontSize: moderateScale(15),
                                color: COLORS.primaryBackgroundColor
                            }}
                        >
                            {title}
                        </Text>
                    )}
                </LinearGradient>
            </View>
        </TouchableOpacity>
    )
}