import BackArrowIcon from "@/assets/icon/ArrowLeft.svg"
import LocationIcon from "@/assets/icon/LocationIcon3.svg"
import SearchIcon from '@/assets/icon/SearchFilledIcon.svg'
import RestaurantCard, { Restaurants } from "@/components/RestaurantCard"
import SearchBar from "@/components/SearchBar"
import { restaurants } from "@/constant/RestaurantData"
import { PopularRestaurant, SearchRestaurants } from "@/Services/api-service"
import { addRestaurantToFavorites, removeRestaurantFromFavorites } from "@/Services/favorite-service"
import { useFavouriteStore } from "@/Stores/favourite-store"
import { hexToRgba } from "@/utils/hexToRgba"
import { Image } from "expo-image"
import { router } from "expo-router"
import LottieView from "lottie-react-native"
import { useCallback, useEffect, useRef, useState } from "react"
import { FlatList, ScrollView, StatusBar, Text, TouchableOpacity, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { useToast } from "../hook/ToastContext"
import { useAppTheme } from "../hook/use-app-theme"
import { usePreventDoublePress } from "../hook/usePreventDoublePress"

const RECENTLY_VIEWED = [
    {
        id: "1",
        name: "Joe's Pizza",
        imageUri:
            "https://i.pinimg.com/736x/9d/2f/62/9d2f62b46c1a23bd26df0d455c3a388f.jpg",
        category: "Italian",
        distance: "2.1 km",
        isActive: true,
    },
    {
        id: "2",
        name: "The Burger House",
        imageUri:
            "https://i.pinimg.com/736x/30/76/11/30761195f30846f6de07d52038d7d4cd.jpg",
        category: "Burgers",
        distance: "1.8 km",
        isActive: false
    },
    {
        id: "3",
        name: "Spice Garden",
        imageUri:
            "https://i.pinimg.com/736x/50/9c/d4/509cd4ca90c727994e5da18bc9f81472.jpg",
        category: "North Indian",
        distance: "3.4 km",
        isActive: true,
    },
    {
        id: "4",
        name: "Dosa Junction",
        imageUri:
            "https://i.pinimg.com/1200x/61/23/74/612374b37b28b6790d6fbcb2ab5e8f82.jpg",
        category: "South Indian",
        distance: "2.7 km",
        isActive: true,
    },
]

const PAGE_SIZE = 20

export default function RestaurantSearchScreen() {
    const { COLORS, isDark } = useAppTheme()
    const {showToast} = useToast()
    const preventDoublePress = usePreventDoublePress()

    const [restaurantResults, setRestaurantResults] = useState<Restaurants[]>([])
    const [searchLoading, setSearchLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [searchError, setSearchError] = useState(false)
    const [retryCount, setRetryCount] = useState(0)
    const [listHeight, setListHeight] = useState(0)
    const [search, setsearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")

    const searchOffsetRef = useRef(0)
    const favouriteRequestRef = useRef<string[]>([])
    const searchHasMoreRef = useRef(true)
    const searchRequestInProgressRef = useRef(false)
    const searchRequestIdRef = useRef(0)

    const fetchRestaurants = useCallback(async (
        query: string,
        reset = false,
        isRefresh = false
    ) => {
        const trimmedQuery = query.trim()

        if (trimmedQuery.length < 2) return

        if (reset) {
            searchRequestIdRef.current += 1
            searchRequestInProgressRef.current = false

            searchOffsetRef.current = 0
            searchHasMoreRef.current = true

            setRestaurantResults([])
            setSearchError(false)
        } else {
            if (searchRequestInProgressRef.current || !searchHasMoreRef.current) {
                return
            }
        }

        const requestId = searchRequestIdRef.current
        const offset = reset ? 0 : searchOffsetRef.current

        try {
            searchRequestInProgressRef.current = true

            if (reset && !isRefresh) {
                setSearchLoading(true)
            } else if (!reset) {
                setLoadingMore(true)
            }

            const response = await SearchRestaurants(
                trimmedQuery,
                PAGE_SIZE,
                offset
            )

            console.log("Search Response: ", response)

            if (requestId !== searchRequestIdRef.current) return

            if (!Array.isArray(response)) {
                if (reset) setSearchError(true)

                showToast("Unable to search restaurants", "warning")
                return
            }

            const newItems: PopularRestaurant[] = response

            const mappedRestaurants: Restaurants[] = newItems.map((item) => ({
                    id: item.id,
                    name: item.name,
                    imageUrl: item.cover_image_url ||
                        item.logo_url || null,
                    cuisines: item.description ?? "",
                    rating: Number(item.rating) || 0,
                    deliveryFee: item.delivery_fee != null
                        ? Number(item.delivery_fee)
                        : null,
                    deliveryTime: item.estimated_time_minutes ?? null,
                    distance: item.distance != null
                        ? `${item.distance} km`
                        : null,
                    discount: item.discount ?? null,
                    priceForTwo: item.price_for_two ?? null,
                    openingTime: item.opening_time,
                    closingTime: item.closing_time,
                    isOpen: item.is_open
                })
            )

            setRestaurantResults(prev =>
                reset ? mappedRestaurants : [...prev, ...mappedRestaurants]
            )

            searchOffsetRef.current = offset + newItems.length
            searchHasMoreRef.current = newItems.length === PAGE_SIZE

            setSearchError(false)
        } catch (error: any) {
            if (requestId !== searchRequestIdRef.current) return

            console.log("Search Restaurants Error:", error?.response?.data ?? error)

            if (reset) setSearchError(true)

            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to search restaurants",
                "warning"
            )

        } finally {
            if (requestId === searchRequestIdRef.current) {
                searchRequestInProgressRef.current = false
                setSearchLoading(false)
                setLoadingMore(false)
            }
        }
    }, [])

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim())
        }, 400)

        return () => clearTimeout(timer)
    }, [search])

    useEffect(() => {
        const query = debouncedSearch.trim()

        if (query.length < 2) {
            searchRequestIdRef.current += 1
            searchRequestInProgressRef.current = false

            searchOffsetRef.current = 0
            searchHasMoreRef.current = true

            setRestaurantResults([])
            setSearchLoading(false)
            setLoadingMore(false)
            setSearchError(false)

            return
        }

        fetchRestaurants(query, true)

    }, [debouncedSearch, fetchRestaurants, retryCount])

    const handleLoadMore = useCallback(() => {
        if (
            searchLoading ||
            loadingMore ||
            search.trim() !== debouncedSearch.trim() ||
            debouncedSearch.trim().length < 2 ||
            searchRequestInProgressRef.current ||
            !searchHasMoreRef.current
        ) {
            return
        }

        fetchRestaurants(debouncedSearch, false)
    }, [
        search,
        debouncedSearch,
        searchLoading,
        loadingMore,
        fetchRestaurants
    ])

    const handleRestaurantPress = useCallback((restaurantId: string, isOpen: boolean) => {
        // if (!isOpen) {
        //     showToast("Restaurant is currently closed", "info")

        //     return
        // }

        preventDoublePress(() => {
            router.push({
                pathname: "/restaurant-details",
                params: {
                    restaurantId: restaurantId
                }
            })
        })
    }, [preventDoublePress, router])

    const {restaurantIds, addRestaurant, removeRestaurant} = useFavouriteStore()

    const handleFavouritePress = useCallback(async (id: string) => {
        if (favouriteRequestRef.current.includes(id)) return

        favouriteRequestRef.current.push(id)

        const isFavourite = useFavouriteStore.getState().restaurantIds.includes(id)

        if (isFavourite) {
            removeRestaurant(id)
        } else {
            addRestaurant(id)
        }

        try {
            const res = isFavourite
                ? await removeRestaurantFromFavorites(id)
                : await addRestaurantToFavorites(id)

            if (!res.data.success) {
                if (isFavourite) addRestaurant(id)
                else removeRestaurant(id)

                showToast(res.data.message || "Unable to update favourite.", "info")
                return
            }

            showToast(
                isFavourite
                    ? "Removed from favourites."
                    : "Added to favourites.",
                "success"
            )
        } catch (error: any) {
            if (isFavourite) addRestaurant(id)
            else removeRestaurant(id)

            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to update favourite.",
                "info"
            )
        } finally {
            favouriteRequestRef.current = favouriteRequestRef.current.filter(itemId => itemId !== id)
        }
    }, [addRestaurant, removeRestaurant])

    const renderRestaurantSearchCard = useCallback(
        ({ item: restaurant }: { item: Restaurants }) => {
            const isFavourite = restaurantIds.includes(restaurant.id)

            return (
                <RestaurantCard
                    restaurant={restaurant}
                    isFavourite={isFavourite}
                    onPress={() =>
                        handleRestaurantPress(restaurant.id, restaurant.isOpen)
                    }
                    onFavouritePress={() =>
                        handleFavouritePress(restaurant.id)
                    }
                />
            )
        },
        [
            restaurantIds,
            handleRestaurantPress,
            handleFavouritePress
        ]
    )

    const renderResultsHeader = useCallback(() => (
        <View>
            <Text
                className="font-bold"
                style={{
                    color: COLORS.primaryTextColor,
                    fontSize: moderateScale(16),
                    marginTop: verticalScale(2)
                }}
            >
                Restaurants matching {debouncedSearch}
            </Text>

            <Text
                className="font-medium"
                style={{
                    color: hexToRgba(COLORS.primaryTextColor, 0.65),
                    fontSize: moderateScale(11.5),
                    marginTop: verticalScale(4)
                }}
            >
                {restaurantResults.length} Restaurants Found
            </Text>
        </View>
    ), [
        debouncedSearch,
        restaurantResults.length
    ])

    const emptyStateContainerStyle = {
        width: "100%" as const,
        minHeight: Math.max(0, listHeight - verticalScale(30)),
        flexGrow: 1,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        paddingVertical: verticalScale(20)
    }

    const renderEmpty = useCallback(() => {
        if (!debouncedSearch.trim()) {
            return (
                <View style={emptyStateContainerStyle}>
                    <View
                        className="items-center justify-center mx-2"
                        style={{
                            backgroundColor: COLORS.secondaryBackgroundColor,
                            borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                            borderWidth: moderateScale(0.5),
                            paddingHorizontal: scale(20),
                            paddingVertical: verticalScale(24),
                            borderRadius: moderateScale(20)
                        }}
                    >
                        <View
                            className="items-center justify-center rounded-full"
                            style={{
                                backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                width: moderateScale(52),
                                height: moderateScale(52)
                            }}
                        >
                            <SearchIcon
                                width={moderateScale(24)}
                                height={moderateScale(24)}
                                color={COLORS.secondaryColor}
                                strokeWidth={1.5}
                            />
                        </View>

                        <Text
                            className="font-bold text-center"
                            style={{
                                color: COLORS.primaryTextColor,
                                fontSize: moderateScale(15),
                                marginTop: verticalScale(12)
                            }}
                        >
                            Discover Restaurants
                        </Text>

                        <Text
                            className="font-medium text-center"
                            style={{
                                color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                fontSize: moderateScale(11),
                                lineHeight: moderateScale(15),
                                marginTop: verticalScale(4)
                            }}
                        >
                            Search for your favourite restaurants, cafes and places to enjoy delicious food.
                        </Text>
                    </View>
                </View>
            )
        }

        if (searchLoading) {
            return (
                <View style={emptyStateContainerStyle}>
                    <LottieView
                        source={
                            isDark
                                ? require("@/assets/animations/Food_Loading.json")
                                : require("@/assets/animations/Food_Loading2.json")
                        }
                        autoPlay
                        loop
                        style={{
                            width: moderateScale(125),
                            height: moderateScale(125)
                        }}
                    />
                </View>
            )
        }

        if (searchError) {
            return (
                <View style={emptyStateContainerStyle}>
                    <View
                        className="items-center justify-center mx-2"
                        style={{
                            backgroundColor: COLORS.secondaryBackgroundColor,
                            borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                            borderWidth: moderateScale(0.5),
                            paddingHorizontal: scale(20),
                            paddingVertical: verticalScale(24),
                            borderRadius: moderateScale(20)
                        }}
                    >
                        <View
                            className="items-center justify-center rounded-full"
                            style={{
                                backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                width: moderateScale(52),
                                height: moderateScale(52)
                            }}
                        >
                            <SearchIcon
                                width={moderateScale(24)}
                                height={moderateScale(24)}
                                color={COLORS.secondaryColor}
                                strokeWidth={1.5}
                            />
                        </View>

                        <Text
                            className="font-bold text-center"
                            style={{
                                color: COLORS.primaryTextColor,
                                fontSize: moderateScale(15),
                                marginTop: verticalScale(12)
                            }}
                        >
                            Unable to Search Restaurants
                        </Text>

                        <Text
                            className="font-medium text-center"
                            style={{
                                color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                fontSize: moderateScale(11),
                                lineHeight: moderateScale(15),
                                marginTop: verticalScale(4)
                            }}
                        >
                            Something went wrong while finding restaurants. Please try again.
                        </Text>

                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => setRetryCount(prev => prev + 1)}
                            style={{
                                backgroundColor: COLORS.primaryColor,
                                paddingHorizontal: scale(20),
                                paddingVertical: verticalScale(9),
                                borderRadius: moderateScale(12),
                                marginTop: verticalScale(14)
                            }}
                        >
                            <Text
                                className="font-semibold"
                                style={{
                                    color: COLORS.primaryBackgroundColor,
                                    fontSize: moderateScale(12)
                                }}
                            >
                                Try Again
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )
        }

        return (
            <View style={emptyStateContainerStyle}>
                <View
                    className="items-center justify-center mx-2"
                    style={{
                        backgroundColor: COLORS.secondaryBackgroundColor,
                        borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                        borderWidth: moderateScale(0.5),
                        paddingHorizontal: scale(20),
                        paddingVertical: verticalScale(24),
                        borderRadius: moderateScale(20)
                    }}
                >
                    <View
                        className="items-center justify-center rounded-full"
                        style={{
                            backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                            width: moderateScale(52),
                            height: moderateScale(52)
                        }}
                    >
                        <SearchIcon
                            width={moderateScale(24)}
                            height={moderateScale(24)}
                            color={COLORS.secondaryColor}
                            strokeWidth={1.5}
                        />
                    </View>

                    <Text
                        className="font-bold text-center"
                        style={{
                            color: COLORS.primaryTextColor,
                            fontSize: moderateScale(15),
                            marginTop: verticalScale(12)
                        }}
                    >
                        No Restaurants Found
                    </Text>

                    <Text
                        className="font-medium text-center"
                        style={{
                            color: hexToRgba(COLORS.primaryTextColor, 0.75),
                            fontSize: moderateScale(11),
                            lineHeight: moderateScale(15),
                            marginTop: verticalScale(4)
                        }}
                    >
                        We couldn't find any restaurants matching "{debouncedSearch}". Try searching with a different restaurant name.
                    </Text>
                </View>
            </View>
        )
    }, [
        debouncedSearch,
        searchLoading,
        searchError,
        setRetryCount
    ])

    const renderFooter = useCallback(() => (
            <>
                {loadingMore && (
                    <View
                        className="items-center justify-center"
                        style={{ paddingTop: verticalScale(16) }}
                    >
                        <LottieView
                            source={
                                isDark
                                    ? require("@/assets/animations/Loading.json")
                                    : require("@/assets/animations/Loading3.json")
                            }
                            autoPlay
                            loop
                            style={{
                                width: isDark ? moderateScale(75) : moderateScale(45),
                                height: isDark ? moderateScale(75) : moderateScale(45)
                            }}
                        />
                    </View>
                )}

                <Text
                    className="font-bold"
                    style={{
                        color: COLORS.primaryTextColor,
                        fontSize: moderateScale(15),
                        marginTop: verticalScale(14)
                    }}
                >
                    Nearby Favourites
                </Text>

                <Text
                    className="font-medium"
                    style={{
                        color: hexToRgba(COLORS.primaryTextColor, 0.65),
                        fontSize: moderateScale(11),
                        marginTop: verticalScale(2)
                    }}
                >
                    Similar to your search for{" "}
                    {search || "Burger King"}
                </Text>

                <View
                    style={{
                        marginTop: moderateScale(12),
                        gap: moderateScale(15)
                    }}
                >
                    {restaurants.map(
                        (restaurant) => (
                            <RestaurantCard
                                key={restaurant.id}
                                restaurant={restaurant}
                                onPress={() => {}}
                                onFavouritePress={() => {}}
                            />
                        )
                    )}
                </View>

                <Text
                    className="font-bold"
                    style={{
                        color: COLORS.primaryTextColor,
                        fontSize: moderateScale(15),
                        marginTop: verticalScale(18)
                    }}
                >
                    Recently Viewed
                </Text>

                <ScrollView
                    horizontal
                    nestedScrollEnabled
                    directionalLockEnabled
                    showsHorizontalScrollIndicator={false}
                    className="-mx-5"
                    contentContainerStyle={{
                        paddingHorizontal: scale(14),
                        gap: scale(10)
                    }}
                >
                    {RECENTLY_VIEWED.map((item) => {
                        const isInactive = !item.isActive

                        return (
                            <TouchableOpacity
                                key={item.id}
                                activeOpacity={item.isActive ? 0.9 : 1}
                                onPress={() => {
                                    if (isInactive) return

                                    console.log("Recently viewed:", item.name)
                                }}
                                className="flex-row mt-3 items-center"
                                style={{
                                    borderWidth: moderateScale(0.5),
                                    gap: moderateScale(7),
                                    width: moderateScale(235),
                                    borderRadius: moderateScale(20),
                                    paddingHorizontal: moderateScale(7),
                                    paddingVertical: moderateScale(7),
                                    backgroundColor: isInactive ? COLORS.inactiveBackgroundColor : COLORS.secondaryBackgroundColor,
                                    borderColor: isInactive 
                                        ? hexToRgba(COLORS.primaryTextColor, 0.08)
                                        : hexToRgba(COLORS.primaryTextColor, 0.10)
                                }}
                            >
                                <View
                                    className="items-center justify-center overflow-hidden relative"
                                    style={{
                                        width: moderateScale(62),
                                        height: moderateScale(62),
                                        borderRadius: moderateScale(16)
                                    }}
                                >
                                    <Image
                                        source={{
                                            uri: item.imageUri
                                        }}
                                        contentFit="cover"
                                        cachePolicy="memory-disk"
                                        transition={200}
                                        style={{
                                            width: "100%",
                                            height: "100%",
                                            opacity: isInactive ? 0.45 : 1
                                        }}
                                    />

                                    {isInactive && (
                                        <View
                                            pointerEvents="none"
                                            className="absolute inset-0"
                                            style={{ backgroundColor: hexToRgba(COLORS.primaryTextColor, 0.25) }}
                                        />
                                    )}
                                </View>

                                <View className="justify-center flex-1">
                                    <Text
                                        numberOfLines={1}
                                        className="font-bold mt-1"
                                        style={{
                                            fontSize: moderateScale(13),
                                            color: isInactive ? hexToRgba(COLORS.primaryTextColor, 0.52) : COLORS.primaryTextColor
                                        }}
                                    >
                                        {item.name}
                                    </Text>

                                    <Text
                                        numberOfLines={1}
                                        className="font-medium"
                                        style={{
                                            fontSize: moderateScale(10),
                                            marginTop: moderateScale(3),
                                            color: isInactive
                                                ? hexToRgba(COLORS.primaryTextColor, 0.38)
                                                : hexToRgba(COLORS.primaryTextColor, 0.65)
                                        }}
                                    >
                                        {isInactive ? "Currently unavailable" : item.category}
                                    </Text>

                                    <View
                                        className="flex-row items-center self-start"
                                        style={{
                                            marginTop: moderateScale(6),
                                            gap: moderateScale(3),
                                            paddingHorizontal: moderateScale(6),
                                            paddingVertical: moderateScale(4),
                                            borderRadius: moderateScale(12),
                                            backgroundColor: isInactive
                                                ? hexToRgba(COLORS.primaryTextColor, 0.1)
                                                : hexToRgba(COLORS.accentColor, 0.15)
                                        }}
                                    >
                                        <LocationIcon
                                            width={moderateScale(14)}
                                            height={moderateScale(14)}
                                            color={isInactive ? COLORS.inactiveContentColor : COLORS.secondaryColor}
                                        />

                                        <Text
                                            className="font-semibold"
                                            style={{
                                                fontSize: moderateScale(11),
                                                color: isInactive ? COLORS.inactiveContentColor : COLORS.secondaryColor
                                            }}
                                        >
                                            {item.distance}
                                        </Text>
                                    </View>
                                </View>

                                {/* {isInactive && (
                                    <View
                                        className="absolute"
                                        style={{
                                            right: scale(8),
                                            top: verticalScale(8),
                                            paddingHorizontal: scale(6),
                                            paddingVertical: verticalScale(3),
                                            borderRadius: moderateScale(8),
                                            backgroundColor: "rgba(31,31,31,0.08)"
                                        }}
                                    >
                                        <Text
                                            className="font-semibold uppercase"
                                            style={{
                                                fontSize: moderateScale(7.5),
                                                color: "rgba(31,31,31,0.50)"
                                            }}
                                        >
                                            Unavailable
                                        </Text>
                                    </View>
                                )} */}
                            </TouchableOpacity>
                        )
                    })}
                </ScrollView>
            </>
        ),
        [
            search,
            handleRestaurantPress,
            handleFavouritePress,
        ]
    )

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
                    marginTop: verticalScale(10),
                    marginBottom: verticalScale(10),
                    gap: scale(10)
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
                        width: moderateScale(46),
                        height: moderateScale(46),
                        flexShrink: 0
                    }}
                >
                    <BackArrowIcon width={moderateScale(24)} height={moderateScale(24)} color={COLORS.primaryTextColor} strokeWidth={2} style={{ marginRight: moderateScale(3) }} />
                </TouchableOpacity>

                <View
                    className="flex-1 -mr-1"
                    style={{ minWidth: 0 }}
                >
                    <SearchBar
                        value={search}
                        onChangeText={setsearch}
                        placeholder="Search restaurant"
                        showClear
                    />
                </View>
            </View>

            <FlatList
                data={restaurantResults}
                onLayout={(event) => {
                    setListHeight(event.nativeEvent.layout.height)
                }}
                nestedScrollEnabled
                renderItem={renderRestaurantSearchCard}
                keyExtractor={(item) => String(item.id)}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                ItemSeparatorComponent={() => (
                    <View style={{ height: verticalScale(12) }} />
                )}
                ListHeaderComponent={renderResultsHeader}
                ListFooterComponent={renderFooter}
                ListEmptyComponent={renderEmpty}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="none"
                updateCellsBatchingPeriod={50}
                removeClippedSubviews={false}
                initialNumToRender={6}
                maxToRenderPerBatch={6}
                windowSize={7}
                contentContainerStyle={{
                    paddingHorizontal: scale(14),
                    paddingBottom: verticalScale(30),
                    flexGrow: 1
                }}
            />
        </SafeAreaView>
    )
}