import { View } from "react-native"
import { verticalScale } from "react-native-size-matters"
import RewardActionCard, { RewardActionItem } from "./RewardActionCard"

type RewardActionsListProps = {
    data: RewardActionItem[]
    brothersPlus: RewardActionItem
    hasDateOfBirth: boolean
    onPress?: (item: RewardActionItem) => void
    onUnlockBirthday?: () => void
}

const RewardActionsList = ({
    data,
    brothersPlus,
    hasDateOfBirth,
    onPress,
    onUnlockBirthday,
}: RewardActionsListProps) => {
    const normalItems = data.filter(
        item => item.id !== "brothers_plus"
    )

    return (
        <View style={{ gap: verticalScale(8) }}>
            {normalItems.map(item => (
                <RewardActionCard
                    key={item.id}
                    item={item}
                    showUnlock={
                        item.id === "birthday_bonus" && !hasDateOfBirth
                    }
                    onPress={onPress}
                    onUnlock={onUnlockBirthday}
                />
            ))}

            <RewardActionCard
                item={brothersPlus}
                isBrothersPlus
                onPress={onPress}
            />
        </View>
    )
}

export default RewardActionsList