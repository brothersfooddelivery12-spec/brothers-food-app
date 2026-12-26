import BackArrowIcon from '@/assets/icon/ArrowLeft.svg'
import SearchIcon from '@/assets/icon/SearchFilledIcon.svg'
import SearchBar from "@/components/SearchBar"
import { searchMenuItems, SearchMenuResult } from '@/Services/api-service'
import { addMenuItemToFavorites, removeMenuItemFromFavorites } from '@/Services/favorite-service'
import { useFavouriteStore } from '@/Stores/favourite-store'
import { useCartStore } from '@/Stores/useCartStore'
import { hexToRgba } from '@/utils/hexToRgba'
import { router } from "expo-router"
import LottieView from 'lottie-react-native'
import { useCallback, useEffect, useRef, useState } from "react"
import { FlatList, ScrollView, StatusBar, Text, TouchableOpacity, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'
import { usePreventDoublePress } from '../hook/usePreventDoublePress'
import FoodSearchCard from "./Components/FoodSearchCard"

const SEARCH_CATEGORIES = [
    "All",
    "Veg",
    "Non Veg",
    "Under ₹200",
]

const SIMILAR_SEARCHES = [
    { id: "1", title: "Margherita Pizza" },
    { id: "2", title: "Cheese Burst Pizza" },
    { id: "3", title: "Double Cheese Pizza" },
    { id: "4", title: "Paneer Pizza" },
]

const PAGE_SIZE = 20

export default function FoodSearchScreen() {
    const { COLORS, isDark } = useAppTheme()
    const {showToast} = useToast()
    const preventDoublePress = usePreventDoublePress()
    
    const [search, setSearch] = useState("")
    const [foodResults, setFoodResults] = useState<SearchMenuResult[]>([])
    const [searchLoading, setSearchLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [searchError, setSearchError] = useState(false)
    const [retryCount, setRetryCount] = useState(0)
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [selectedCategory, setSelectedCategory] = useState("All")

    const searchOffsetRef = useRef(0)
    const searchHasMoreRef = useRef(true)
    const searchRequestInProgressRef = useRef(false)
    const searchRequestIdRef = useRef(0)

    const addToCart = useCartStore((state) => state.addToCart)

    const handleFoodPress = useCallback((menuId: string) => {
        preventDoublePress(() => {
            router.push({
                pathname: "/food-details",
                params: {
                    menuId
                }
            })
        })
    },[preventDoublePress, router])

    const handleAddToCart = useCallback((result: SearchMenuResult) => {
        const { restaurant, item } = result

        if (!item.isAvailable) {
            showToast("This menu is currently unavailable", "info")
            return
        }

        if (!restaurant) {
            showToast("Restaurant not found", "info")
            return
        }

        if (!restaurant.isOpen) {
            showToast("Restaurant is currently closed", "info")
            return
        }

        addToCart({
            restaurant: {
                id: restaurant.id,
                restaurantName: restaurant.restaurantName,
                restaurantLogoUrl: restaurant.restaurantLogoUrl,
                deliveryFee: Number(restaurant.deliveryFee) || 0,
                isOpen: restaurant.isOpen
            },

            item: {
                id: item.id,
                imageUrl: item.imageUrl,
                name: item.name,
                description: item.description,
                price: item.price,
                preparationTime: item.preparationTime,
                isAvailable: item.isAvailable
            }
        })

        showToast("Menu added to cart", "success")
    }, [addToCart])

    const handleAddPress = useCallback((result: SearchMenuResult) => {
        handleAddToCart(result)
    }, [handleAddToCart])

    const { menuItemIds, addMenuItem, removeMenuItem } = useFavouriteStore()

    const favouriteRequestRef = useRef<string[]>([])

    const handleMenuFavouritePress = useCallback(async (id: string) => {
        if (favouriteRequestRef.current.includes(id)) return

        favouriteRequestRef.current.push(id)

        const isFavourite = useFavouriteStore.getState().menuItemIds.includes(id)

        // Optimistic update
        if (isFavourite) {
            removeMenuItem(id)
        } else {
            addMenuItem(id)
        }

        try {
            const res = isFavourite
                ? await removeMenuItemFromFavorites(id)
                : await addMenuItemToFavorites(id)

            console.log("Menu favourite response:", res.data)

            if (!res.data.success) {
                // Rollback
                if (isFavourite) {
                    addMenuItem(id)
                } else {
                    removeMenuItem(id)
                }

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
            console.log("Menu favourite error:", error)

            // Rollback
            if (isFavourite) {
                addMenuItem(id)
            } else {
                removeMenuItem(id)
            }

            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to update favourite.",
                "info"
            )

        } finally {
            favouriteRequestRef.current = favouriteRequestRef.current.filter(itemId => itemId !== id)
        }
    }, [addMenuItem, removeMenuItem])

    const handleFavouritePress = useCallback((result: SearchMenuResult) => {
        handleMenuFavouritePress(result.item.id)
    }, [handleMenuFavouritePress])

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search)
        }, 400)

        return () => clearTimeout(timer)
    }, [search])

    const fetchFoodItems = useCallback(async (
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

            setFoodResults([])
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

            const response = await searchMenuItems(
                trimmedQuery,
                PAGE_SIZE,
                offset
            )
            console.log("Search Response: ", response)

            if (requestId !== searchRequestIdRef.current) return

            const newItems: SearchMenuResult[] = response ?? []

            setFoodResults(prev =>
                reset ? newItems : [...prev, ...newItems]
            )

            searchOffsetRef.current = offset + newItems.length
            searchHasMoreRef.current = newItems.length === PAGE_SIZE

            setSearchError(false)
        } catch (error: any) {
            if (requestId !== searchRequestIdRef.current) return

            console.log("Search Menu Items Error:", error?.response?.data ?? error)

            if (reset) setSearchError(true)

            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to search food items",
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
        const query = debouncedSearch.trim()

        if (query.length < 2) {
            searchRequestIdRef.current += 1
            searchRequestInProgressRef.current = false

            searchOffsetRef.current = 0
            searchHasMoreRef.current = true

            setFoodResults([])
            setSearchLoading(false)
            setLoadingMore(false)
            setSearchError(false)

            return
        }

        fetchFoodItems(query, true)

    }, [debouncedSearch, fetchFoodItems, retryCount])

    const handleLoadMore = useCallback(() => {
        if (
            searchLoading ||
            loadingMore ||
            debouncedSearch.trim().length < 2 ||
            search.trim() !== debouncedSearch.trim() ||
            searchRequestInProgressRef.current ||
            !searchHasMoreRef.current
        ) {
            return
        }

        fetchFoodItems(debouncedSearch.trim(), false)

    }, [
        search,
        debouncedSearch,
        searchLoading,
        loadingMore,
        fetchFoodItems
    ])

    const renderEmpty = useCallback(() => {
        if (!debouncedSearch.trim()) {
            return (
                <View
                    className="flex-1 items-center justify-center"
                    style={{ paddingVertical: verticalScale(20) }}
                >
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
                            Find Your Favourite Food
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
                            Search for delicious dishes, snacks, pizzas, burgers and more.
                        </Text>
                    </View>
                </View>
            )
        }

        if (searchLoading) {
            return (
                <View className="flex-1 items-center justify-center">
                    <LottieView
                        source={
                            isDark ? require("@/assets/animations/Food_Loading.json") : require("@/assets/animations/Food_Loading2.json")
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
                <View
                    className="flex-1 items-center justify-center"
                    style={{ paddingVertical: verticalScale(20) }}
                >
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
                            Unable to Search Food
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
                            Something went wrong while searching. Please try again.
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
            <View
                className="flex-1 items-center justify-center"
                style={{ paddingVertical: verticalScale(20) }}
            >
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
                        No Food Items Found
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
                        We couldn't find any dishes matching "{debouncedSearch}". Try a different food name.
                    </Text>
                </View>
            </View>
        )
    }, [
        debouncedSearch,
        searchLoading,
        searchError
    ])

    const renderFoodCard = useCallback(
        ({ item }: { item: SearchMenuResult }) => (
            <FoodSearchCard
                id={item.item.id}
                name={item.item.name}
                description={item.item.description}
                rating={item.item.rating}
                deliveryTime={`${item.item.preparationTime} min`}
                price={item.item.price}
                image={item.item.imageUrl}
                isFavourite={menuItemIds.includes(item.item.id)}
                isVeg={item.item.isVeg}
                isActive={item.restaurant.isOpen && item.item.isAvailable}
                onPress={() => handleFoodPress(item.item.id)}
                onFavouritePress={() => handleFavouritePress(item)}
                onAddPress={() => handleAddPress(item)}
            />
        ),
        [
            menuItemIds,
            handleFoodPress,
            handleFavouritePress,
            handleAddPress
        ]
    )

    const renderHeader = useCallback(
        () => (
            <>
                <ScrollView
                    horizontal
                    nestedScrollEnabled
                    directionalLockEnabled
                    showsHorizontalScrollIndicator={false}
                    className="-mx-5"
                    contentContainerStyle={{
                        paddingHorizontal: scale(14),
                        gap: scale(10),
                        marginTop: verticalScale(2)
                    }}
                >
                    {SEARCH_CATEGORIES.map((category) => {
                        const isSelected = selectedCategory === category

                        return (
                            <TouchableOpacity
                                key={category}
                                activeOpacity={0.85}
                                onPress={() => setSelectedCategory(category)}
                                className="items-center justify-center"
                                style={{
                                    backgroundColor: isSelected
                                        ? COLORS.primaryColor
                                        : hexToRgba(COLORS.softBackgroundColor, 0.75),
                                    borderRadius: moderateScale(18),
                                    paddingHorizontal: scale(16),
                                    paddingVertical: verticalScale(7),
                                    borderWidth: 0.7,
                                    borderColor: isSelected ? COLORS.primaryColor : COLORS.softBackgroundColor
                                }}
                            >
                                <Text
                                    className="font-semibold"
                                    style={{
                                        fontSize: moderateScale(13),
                                        color: isSelected ? COLORS.primaryBackgroundColor : COLORS.secondaryColor
                                    }}
                                >
                                    {category}
                                </Text>
                            </TouchableOpacity>
                        )
                    })}
                </ScrollView>

                <Text
                    className="font-bold"
                    style={{
                        color: COLORS.primaryTextColor,
                        fontSize: moderateScale(15),
                        marginTop: verticalScale(12)
                    }}
                >
                    Results for {debouncedSearch}
                </Text>

                <Text
                    className="font-medium"
                    style={{
                        color: hexToRgba(COLORS.primaryTextColor, 0.65),
                        fontSize: moderateScale(11),
                        marginTop: verticalScale(4),
                        marginBottom: verticalScale(2)
                    }}
                >
                    {foodResults.length} dishes matching your search
                </Text>
            </>
        ),
        [
            selectedCategory,
            debouncedSearch,
            foodResults.length
        ]
    )

    const renderFooter = useCallback(
        () => (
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
                        marginTop: verticalScale(22)
                    }}
                >
                    Similar Searches
                </Text>

                <View
                    className="flex-row flex-wrap"
                    style={{
                        gap: scale(8),
                        marginTop: verticalScale(10)
                    }}
                >
                    {SIMILAR_SEARCHES.map((item) => (
                        <TouchableOpacity
                            key={item.id}
                            activeOpacity={0.85}
                            onPress={() => setSearch(item.title)}
                            className="flex-row items-center"
                            style={{
                                backgroundColor: COLORS.secondaryBackgroundColor,
                                borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                borderWidth: moderateScale(0.5),
                                borderRadius: moderateScale(18),
                                paddingHorizontal: scale(12),
                                paddingVertical: verticalScale(7)
                            }}
                        >
                            <Text
                                className="font-medium"
                                style={{
                                    fontSize: moderateScale(12),
                                    color: COLORS.primaryTextColor
                                }}
                            >
                                {item.title}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </>
        ),
        [loadingMore, setSearch]
    )

    return (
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
                    paddingHorizontal: scale(12),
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
                        height: moderateScale(46)
                    }}
                >
                    <BackArrowIcon width={moderateScale(24)} height={moderateScale(24)} color={COLORS.primaryTextColor} strokeWidth={2} style={{ marginRight: moderateScale(3) }} />
                </TouchableOpacity>

                <View className="flex-1">
                    <SearchBar
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search food"
                        showClear
                    />
                </View>
            </View>

            <FlatList
                data={foodResults}
                keyExtractor={(item) => item.item.id}
                renderItem={renderFoodCard}
                nestedScrollEnabled
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                ListHeaderComponent={renderHeader}
                ListFooterComponent={renderFooter}
                ListEmptyComponent={renderEmpty}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: scale(12),
                    paddingBottom: verticalScale(30),
                    flexGrow: 1
                }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="none"
                updateCellsBatchingPeriod={50}
                removeClippedSubviews={false}
                initialNumToRender={6}
                maxToRenderPerBatch={6}
                windowSize={7}
            />
        </SafeAreaView>
    )
}