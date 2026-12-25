import { useAppTheme } from "@/Features/hook/use-app-theme"
import { hexToRgba } from "@/utils/hexToRgba"
import { Image } from "expo-image"
import { useCallback } from "react"
import { Modal, Text, TouchableOpacity, View } from "react-native"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"

type BirthdayBonusModalProps = {
    visible: boolean
    onClose: () => void
}

export default function BirthdayBonusModal({
    visible,
    onClose
}: BirthdayBonusModalProps) {
    const { COLORS } = useAppTheme()

    const handleClaimBonus = useCallback(() => {
        onClose()
        // Add your birthday bonus claim API here
    }, [])

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View
                className="flex-1 items-center justify-center bg-black/50"
                style={{ paddingHorizontal: scale(12) }}
            >
                <View
                    className="w-full"
                    style={{
                        backgroundColor: COLORS.primaryBackgroundColor,
                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                        borderWidth: moderateScale(0.7),
                        maxWidth: moderateScale(380),
                        borderRadius: moderateScale(24),
                        paddingTop: verticalScale(16),
                        paddingHorizontal: scale(20),
                        paddingBottom: verticalScale(20)
                    }}
                >
                    <View className="items-center justify-center w-full">
                        <Image
                            source={require("@/assets/images/BirthdayCake.png")}
                            contentFit="contain"
                            cachePolicy="memory-disk"
                            style={{
                                width: moderateScale(145),
                                height: moderateScale(145)
                            }}
                        />
                    </View>

                    <Text
                        className="font-extrabold text-center"
                        style={{
                            fontSize: moderateScale(20),
                            color: COLORS.primaryTextColor
                        }}
                    >
                        A Birthday Treat for You! 🎂
                    </Text>

                    <Text
                        className="text-center"
                        style={{
                            color: hexToRgba(COLORS.primaryTextColor, 0.7),
                            marginTop: verticalScale(7),
                            fontSize: moderateScale(12),
                            lineHeight: moderateScale(16)
                        }}
                    >
                        Your special day just got sweeter. Enjoy a little extra love from Brothers Food!
                    </Text>

                    <View
                        className="items-center justify-center"
                        style={{
                            backgroundColor: hexToRgba(COLORS.accentColor, 0.14),
                            borderWidth: moderateScale(0.5),
                            borderColor: hexToRgba(COLORS.accentColor, 0.4),
                            borderRadius: moderateScale(18),
                            marginTop: verticalScale(16),
                            paddingVertical: verticalScale(10)
                        }}
                    >
                        <Text
                            className="font-extrabold"
                            style={{
                                fontSize: moderateScale(24),
                                color: COLORS.primaryColor
                            }}
                        >
                            +250 Points
                        </Text>

                        <Text
                            className="font-semibold"
                            style={{
                                fontSize: moderateScale(11),
                                color: COLORS.primaryTextColor,
                                marginTop: verticalScale(2)
                            }}
                        >
                            Birthday Bonus
                        </Text>
                    </View>

                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleClaimBonus}
                        className="items-center justify-center"
                        style={{
                            backgroundColor: COLORS.primaryColor,
                            height: verticalScale(48),
                            borderRadius: moderateScale(18),
                            marginTop: verticalScale(16)
                        }}
                    >
                        <Text
                            className="font-semibold"
                            style={{
                                fontSize: moderateScale(14),
                                color: COLORS.primaryBackgroundColor
                            }}
                        >
                            Claim My Birthday Bonus
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={onClose}
                        className="items-center justify-center"
                        style={{
                            marginTop: verticalScale(12),
                            paddingVertical: verticalScale(5)
                        }}
                    >
                        <Text
                            className="font-semibold"
                            style={{
                                fontSize: moderateScale(12),
                                color: hexToRgba(COLORS.primaryTextColor, 0.6)
                            }}
                        >
                            Maybe Later
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    )
}