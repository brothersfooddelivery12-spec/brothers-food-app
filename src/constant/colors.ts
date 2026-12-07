export const LIGHT_COLORS = {
    primaryBackgroundColor: "#FFFFFF",
    secondaryBackgroundColor: "#fafafa",
    inactiveBackgroundColor: "#EFEFEF",
    inactiveContentColor: "#777777",
    disabledBackgroundColor: "#B5B5B5",

    primaryColor: "#3F2516",
    secondaryColor: "#5C4639",
    secondaryDarkColor: "#45352B",
    accentColor: "#E8B93F",
    accentLightColor: "#F8D56A",
    neutralSurfaceColor: "#E5E4E2",
    borderColor: "#E8DDD3",
    softBackgroundColor: "#FAF5EF",

    brandGradientStart: "#3F2516",
    brandGradientEnd: "#311707",

    primaryTextColor: "#1F1F1F",

    inputTextColor: "#151515",

    disabledTextColor: "#9CA3AF",
    placeholderTextColor: "#9A9A9A",

    selectionColor: "#79685E",
    errorBorderColor: "#f87171",
    errorTextColor: "#E05252",

    activeStatusBackgroundColor: "#E3F2E8",
    activeStatusTextColor: "#20BB59",

    dangerBackgroundColor: "#FEE2E2",
    dangerTextColor: "#DC2626",

    successColor: "#16A34A",
    warningTextColor: "#B7791F",

    progressTrackColor: "#F3EDE5",
    progressActiveColor: "#FBB52B",

    progressActiveTextColor: "#24170F",
    progressCompletedTextColor: "#756A63",
    progressInactiveTextColor: "#8F8984"
}

export const DARK_COLORS = {
    primaryBackgroundColor: "#12100F",
    secondaryBackgroundColor: "#201C19",
    inactiveBackgroundColor: "#302A26",
    inactiveContentColor: "#A49A92",
    disabledBackgroundColor: "#49413B",

    primaryColor: "#E8B93F",
    secondaryColor: "#D5B978",
    secondaryDarkColor: "#B7954C",
    accentColor: "#F8D56A",
    accentLightColor: "#FFE69A",
    neutralSurfaceColor: "#332D28",
    borderColor: "#40372F",
    softBackgroundColor: "#29231E",

    brandGradientStart: "#3F2516",
    brandGradientEnd: "#24150D",

    primaryTextColor: "#F5F1ED",
    inputTextColor: "#F5F1ED",

    disabledTextColor: "#77716C",
    placeholderTextColor: "#A49A92",

    selectionColor: "#A68B60",
    errorBorderColor: "#F87171",
    errorTextColor: "#FF7777",

    activeStatusBackgroundColor: "#183426",
    activeStatusTextColor: "#4ADE80",

    dangerBackgroundColor: "#3A1F1F",
    dangerTextColor: "#FF7777",

    successColor: "#4ADE80",
    warningTextColor: "#F5C66A",

    progressTrackColor: "#39312A",
    progressActiveColor: "#E8B93F",

    progressActiveTextColor: "#24170F",
    progressCompletedTextColor: "#B5A99E",
    progressInactiveTextColor: "#81766D"
}

export type ThemeColors = typeof LIGHT_COLORS
export type ThemeMode = "light" | "dark" | "system"

export const getThemeColors = (isDark: boolean): ThemeColors => {
    return isDark ? DARK_COLORS : LIGHT_COLORS
}