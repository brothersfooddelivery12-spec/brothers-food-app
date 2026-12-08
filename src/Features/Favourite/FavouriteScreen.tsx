import HeartFilledIcon from '@/assets/icon/FavouriteFilledIcon.svg'
import SearchBar from "@/components/SearchBar"
import { FavoriteMenuItemResponse, FavoriteRestaurantResponse, getFavoriteMenuItems, getFavoriteRestaurants, removeMenuItemFromFavorites, removeRestaurantFromFavorites } from '@/Services/favorite-service'
import { useFavouriteStore } from '@/Stores/favourite-store'
import { useLocationStore } from '@/Stores/locationStore'
import { hexToRgba } from '@/utils/hexToRgba'
import { measureApi } from '@/utils/measureApiRes'
import { router, useLocalSearchParams } from 'expo-router'
import LottieView from 'lottie-react-native'
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { StatusBar, Text, useWindowDimensions, View } from "react-native"
import { RefreshControl } from 'react-native-gesture-handler'
import Animated, { Extrapolation, interpolate, scrollTo, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { useCartStore } from '../../Stores/useCartStore'
import { MenuItem } from '../Home/components/FoodCard'
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'
import { usePreventDoublePress } from '../hook/usePreventDoublePress'
import FavFoodCard, { FavFood } from "./Components/FavFoodCard"
import FavouriteTabs from './Components/FavouriteTabs'
import FavRestaurantCard, { FavRestaurant } from "./Components/FavRestaurantCard"

const TITLE_HEIGHT = verticalScale(48)
const SEARCH_BAR_HEIGHT = verticalScale(46) 

export default function FavouritesScreen() {
    const { COLORS, isDark } = useAppTheme()
    const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions()
    const insets = useSafeAreaInsets()
    const preventDoublePress = usePreventDoublePress()
    const params = useLocalSearchParams<{tab?: "restaurants" | "food"}>()
    const {showToast} = useToast()
    const location = useLocationStore(state => state.location)

    const [search, setsearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [activeTab, setActiveTab] = useState<"restaurants" | "food">("restaurants")
    const [favRestaurants, setFavRestaurants] = useState<FavRestaurant[]>([])
    const [favFoods, setFavFoods] = useState<FavFood[]>([])
    const [loadingFavourites, setLoadingFavourites] = useState(true)
    const [refreshing, setRefreshing] = useState(false)

    const isFetchingRef = useRef(false)

    type FavouriteItem = FavRestaurant | FavFood

    const favouriteData = useMemo<FavouriteItem[]>(() => {
        return activeTab === "restaurants" ? favRestaurants : favFoods
    }, [activeTab, favRestaurants, favFoods])

    const fetchFavouritesByTab = useCallback(async (
        tab: "restaurants" | "food",
        latitude: number,
        longitude: number,
        isRefresh = false
    ) => {
        if (isFetchingRef.current) return

        isFetchingRef.current = true

        try {
            if (isRefresh) {
                setRefreshing(true)
            } else {
                setLoadingFavourites(true)
            }

            if (tab === "restaurants") {
                const res = await measureApi(
                    "Favourite Restaurants",
                    () => getFavoriteRestaurants(latitude, longitude)
                )

                if (!res.data.success) {
                    showToast(
                        res.data.message || "Unable to fetch favourite restaurants",
                        "warning"
                    )
                    return
                }

                const data = res.data.data ?? []

                const mapped = data.map(
                    (item: FavoriteRestaurantResponse) =>
                        mapFavoriteRestaurant(item)
                )

                setFavRestaurants(mapped)
            } else {
                const res = await measureApi(
                    "Favourite Foods",
                    () => getFavoriteMenuItems(latitude, longitude)
                )

                if (!res.data.success) {
                    showToast(
                        res.data.message || "Unable to fetch favourite foods",
                        "warning"
                    )
                    return
                }

                const data = res.data.data ?? []

                const mapped = data.map(
                    (item: FavoriteMenuItemResponse) =>
                        mapFavoriteMenuItem(item)
                )

                setFavFoods(mapped)
            }
        } catch (error: any) {
            console.log("Fetch favourites error:", error)

            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to fetch favourites",
                "warning"
            )
        } finally {
            isFetchingRef.current = false
            setLoadingFavourites(false)
            setRefreshing(false)
        }
    }, [])

    const mapFavoriteRestaurant = (item: FavoriteRestaurantResponse): FavRestaurant => ({
        id: item.id,
        name: item.name,
        description: item.description ?? "",
        imageUrl: item.cover_image_url ?? item.logo_url ?? null,
        rating: Number(item.rating ?? 0),
        deliveryFee: item.delivery_fee != null ? Number(item.delivery_fee) : null,
        deliveryTime: item.estimated_time_minutes ?? null,
        openingTime: item.opening_time,
        closingTime: item.closing_time,
        isOpen: item.is_open,
        isFavourite: true
    })

    const mapFavoriteMenuItem = (item: FavoriteMenuItemResponse): FavFood => {
        return {
            id: item.id,

            restaurant: {
                id: item.restaurant.id,
                name: item.restaurant.name,
                LogoUrl: item.restaurant.logo_url,
                isOpen: item.restaurant.is_open
            },
            name: item.name,
            imageUrl: item.image_url,
            description: item.description ?? "",
            category: item.category_name,
            price: Number(item.price ?? 0),
            preparationTime:
                item.estimated_time_minutes ??
                undefined,
            deliveryFee: item.delivery_fee != null
                ? String(item.delivery_fee)
                : undefined,
            isAvailable: item.is_available, 
            isVeg: item.is_veg,
            isFavourite: true
        }
    }

    useEffect(() => {
        if (!location) {
            return
        }

        scrollY.value = 0
        
        requestAnimationFrame(() => {
            scrollTo(animatedRef, 0, 0, false)
        })

        fetchFavouritesByTab(
            activeTab,
            location.latitude,
            location.longitude
        )
    }, [activeTab, location, fetchFavouritesByTab])

    const filteredFavouriteData = useMemo<FavouriteItem[]>(() => {
        const query = debouncedSearch.trim().toLowerCase()

        if (!query) return favouriteData

        if (activeTab === "restaurants") {
            return (favouriteData as FavRestaurant[]).filter(restaurant =>
                restaurant.name?.toLowerCase().includes(query) ||
                restaurant.description?.toLowerCase().includes(query)
            )
        }

        return (favouriteData as FavFood[]).filter(food =>
            food.name?.toLowerCase().includes(query) ||
            food.restaurant.name?.toLowerCase().includes(query) ||
            food.description?.toLowerCase().includes(query) ||
            food.category?.toLowerCase().includes(query)
        )
    }, [favouriteData, activeTab, debouncedSearch])
    
    const handleRefresh = useCallback(async () => {
        if (!location || isFetchingRef.current) return

        await fetchFavouritesByTab(
            activeTab,
            location.latitude,
            location.longitude,
            true
        )
    }, [activeTab, location, fetchFavouritesByTab])

    const {addRestaurant, removeRestaurant} = useFavouriteStore()

    const handleFavRestaurantPress = useCallback(async (id: string) => {
        const removedItem = favRestaurants.find(item => item.id === id)

        // Optimistically remove from screen
        setFavRestaurants(prev => prev.filter(item => item.id !== id))

        // Keep Zustand in sync
        removeRestaurant(id)

        try {
            const res = await removeRestaurantFromFavorites(id)

            console.log("Remove restaurant favourite:", res.data)

            if (!res.data.success) {
                throw new Error(res.data.message || "Unable to remove favourite.")
            }

            showToast("Removed from favourites.", "success")
        } catch (error: any) {
            console.log("Remove restaurant favourite error:", error)

            // Rollback Zustand
            addRestaurant(id)

            // Rollback UI
            if (removedItem) {
                setFavRestaurants(
                    prev => {
                        const alreadyExists = prev.some(item => item.id === id)

                        if (alreadyExists) {
                            return prev
                        }

                        return [
                            removedItem,
                            ...prev
                        ]
                    }
                )
            }

            showToast(error?.message || "Unable to remove favourite.","info")
        }
    },[
        favRestaurants,
        removeRestaurant,
        addRestaurant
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

    const addToCart = useCartStore((state) => state.addToCart)

    const {addMenuItem, removeMenuItem} = useFavouriteStore() 
    
    const handleMenuFavouritePress = useCallback(async (id: string) => {
        const removedItem = favFoods.find(item => item.id === id)

        // Optimistically remove from screen
        setFavFoods(prev => prev.filter(item => item.id !== id))

        // Keep global favourite store in sync
        removeMenuItem(id)

        try {
            const res = await removeMenuItemFromFavorites(id)

            console.log("Remove menu favourite:", res.data)

            if (!res.data.success) {
                throw new Error(res.data.message || "Unable to remove favourite.")
            }

            showToast("Removed from favourites.", "success")
        } catch (error: any) {
            console.log("Remove menu favourite error:", error)

            // Rollback Zustand
            addMenuItem(id)

            // Rollback UI
            if (removedItem) {
                setFavFoods(prev => {
                    const alreadyExists = prev.some(item => item.id === id)

                    if (alreadyExists) {
                        return prev
                    }

                    return [
                        removedItem,
                        ...prev
                    ]
                })
            }

            showToast(error?.message || "Unable to remove favourite.", "info")
        }
    },[
        favFoods,
        removeMenuItem,
        addMenuItem
    ])

    const handleAddToCart = useCallback((item: MenuItem) => {
        if (!item.isAvailable) {
            showToast("This menu is currently unavailable", "info")

            return
        }

        if (!item.restaurant) {
            showToast("Restaurant not found", "info")

            return
        }

        if (!item.restaurant.isOpen) {
            showToast("Restaurant is currently closed", "info")

            return
        }

        addToCart({
            restaurant: {
                id: item.restaurant.id,
                restaurantName: item.restaurant.name,
                restaurantLogoUrl: item.restaurant.LogoUrl,
                deliveryFee: Number(item.deliveryFee) || 0,
                isOpen: item.restaurant.isOpen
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
    },[addToCart])

    const handleFoodPress = useCallback(
        (menuId: string) => {
            preventDoublePress(() => {
                router.push({
                    pathname: "/food-details",
                    params: {
                        menuId
                    }
                })
            })
        },
        [preventDoublePress, router]
    )

    useEffect(() => {
        if(
            params.tab === "restaurants" || params.tab === "food"
        ) {
            setActiveTab(params.tab)
        }
    },[params.tab])

    const horizontalPadding = scale(28)
    const gap = scale(12)
    const cardWidth = (SCREEN_WIDTH - horizontalPadding - gap) / 2

    const animatedRef = useAnimatedRef<Animated.FlatList<any>>()

    const [titleHeight, setTitleHeight] = useState(TITLE_HEIGHT)
    const [searchBarHeight, setSearchBarHeight] = useState(SEARCH_BAR_HEIGHT)
    const scrollY = useSharedValue(0)

    const scrollHandler = useAnimatedScrollHandler({
        onScroll: (event) => {
            scrollY.value = event.contentOffset.y
        },
        onMomentumEnd: (event) => {
            const y = event.contentOffset.y

            if (y > 0 && y < titleHeight) {
                const shouldOpen = y < titleHeight / 2

                scrollTo(
                    animatedRef,
                    0,
                    shouldOpen ? 0 : titleHeight,
                    true
                )
            }
        },
    })

    const headerContainerStyle = useAnimatedStyle(() => {
        const translateY = interpolate(
            scrollY.value,
            [0, titleHeight],
            [0, -titleHeight],
            Extrapolation.CLAMP
        )
        return { transform: [{ translateY }] }
    })

    const headerTitleStyle = useAnimatedStyle(() => ({
        opacity: interpolate(
            scrollY.value,
            [0, titleHeight * 0.6],
            [1, 0],
            Extrapolation.CLAMP
        ),
    }))

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search)
        }, 400)

        return () => clearTimeout(timer)
    }, [search])

    const renderFavouriteItem = useCallback(({ item }: {item: FavouriteItem}) => {
        if (activeTab === "restaurants") {
            const restaurant = item as FavRestaurant

            return (
                <View style={{ marginTop: moderateScale(14) }} >
                    <FavRestaurantCard
                        restaurant={restaurant}
                        isFavourite={true}
                        onPress={() => handleRestaurantPress(restaurant.id, restaurant.isOpen)}
                        onFavouritePress={() => handleFavRestaurantPress(restaurant.id)}
                    />
                </View>
            )
        }

        const food = item as FavFood

        return (
            <View style={{ marginTop: moderateScale(14), width: cardWidth }}>
                <FavFoodCard
                    item={food}
                    isFavourite={true}
                    onPress={() => handleFoodPress(food.id)}
                    onAddPress={() => handleAddToCart(food)}
                    onFavouritePress={() => handleMenuFavouritePress(food.id)}
                />
            </View>
        )
    },[
        activeTab, cardWidth,
        handleRestaurantPress,
        handleFavRestaurantPress,
        handleFoodPress,
        handleAddToCart,
        handleMenuFavouritePress
    ])

    const savedCount = activeTab === "restaurants"
        ? favRestaurants.length
        : favFoods.length

    const availableCount = activeTab === "restaurants"
        ? favRestaurants.filter(restaurant => restaurant.isOpen).length
        : favFoods.filter(food => food.isAvailable && food.restaurant.isOpen).length

    const loaderHeight = Math.max(
        verticalScale(250),
        SCREEN_HEIGHT - insets.top -
        titleHeight - searchBarHeight - verticalScale(180)
    )

    return (
        <SafeAreaView
            className="flex-1"
            style={{ backgroundColor: COLORS.primaryBackgroundColor }}    
        >
            <StatusBar
                translucent
                backgroundColor={COLORS.primaryBackgroundColor}
                barStyle="dark-content"
            />

            <Animated.View
                className="w-full absolute left-0 right-0"
                style={[
                    {
                        top: insets.top,
                        paddingHorizontal: moderateScale(14),
                        zIndex: 10,
                        backgroundColor: COLORS.primaryBackgroundColor
                    },
                    headerContainerStyle,
                ]}
            >
                <Animated.View
                    style={headerTitleStyle}
                    onLayout={(e) => {
                        const h = e.nativeEvent.layout.height
                        if (h > 0 && Math.abs(h - titleHeight) > 1) {
                            setTitleHeight(h)
                        }
                    }}
                >
                    <View className="gap-1">
                        <Text
                            className="font-extrabold self-start"
                            style={{
                                color: COLORS.primaryTextColor,
                                fontSize: moderateScale(18),
                                marginTop: verticalScale(10)
                            }}
                        >
                            Favourites
                        </Text>

                        <Text
                            className="font-medium self-start"
                            style={{
                                fontSize: moderateScale(12),
                                color: hexToRgba(COLORS.primaryTextColor, 0.65)
                            }}
                        >
                            Your favourite restaurants & foods
                        </Text>
                    </View>
                </Animated.View>

                <View
                    onLayout={(e) => {
                        const h = e.nativeEvent.layout.height
                        if (h > 0 && Math.abs(h - searchBarHeight) > 1) {
                            setSearchBarHeight(h)
                        }
                    }}
                    style={{
                        paddingTop: verticalScale(8),
                        paddingBottom: verticalScale(8)
                    }}
                >
                    <SearchBar
                        value={search}
                        onChangeText={setsearch}
                        placeholder={
                            activeTab === "restaurants"
                                ? "Search restaurants..."
                                : "Search food or restaurant..."
                        }
                        showClear
                        onClear={() => setDebouncedSearch("")}
                    />
                </View>
            </Animated.View>

            <Animated.FlatList
                ref={animatedRef}
                key={activeTab}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                data={loadingFavourites ? [] : filteredFavouriteData}
                numColumns={activeTab === "restaurants" ? 1 : 2}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderFavouriteItem}
                columnWrapperStyle={activeTab === "food" ? { gap } : undefined}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="none"
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        progressViewOffset={searchBarHeight + verticalScale(25)}
                        tintColor={COLORS.primaryColor}
                        colors={[COLORS.primaryColor]}
                        progressBackgroundColor={COLORS.secondaryBackgroundColor}
                    />
                }
                contentContainerStyle={{
                    paddingHorizontal: scale(14),
                    paddingTop: titleHeight + searchBarHeight,
                    paddingBottom: verticalScale(88),
                    flexGrow: 1
                }}
                ListEmptyComponent={
                    !loadingFavourites ? (
                        <View
                            className="flex-1 w-full items-center justify-center"
                            style={{ paddingVertical: verticalScale(20) }}
                        >
                            <View
                                className=" w-full items-center justify-center mx-2"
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
                                    className='rounded-full items-center justify-center'
                                    style={{
                                        backgroundColor: hexToRgba(COLORS.accentColor, 0.15),
                                        width: moderateScale(46),
                                        height: moderateScale(46)
                                    }}
                                >
                                    <HeartFilledIcon width={moderateScale(24)} height={moderateScale(24)} color={COLORS.secondaryColor} />
                                </View>

                                <Text
                                    className="font-semibold"
                                    style={{
                                        color: COLORS.primaryTextColor,
                                        fontSize: moderateScale(14),
                                        marginTop: verticalScale(8)
                                    }}
                                >
                                    {debouncedSearch.trim()
                                        ? "No Favourites Found"
                                        : activeTab === "restaurants"
                                            ? "No Favourite Restaurants"
                                            : "No Favourite Foods"
                                    }
                                </Text>

                                <Text
                                    className="font-medium text-center"
                                    style={{
                                        color: hexToRgba(COLORS.primaryTextColor, 0.75),
                                        fontSize: moderateScale(11),
                                        marginTop: verticalScale(3)
                                    }}
                                >
                                    {debouncedSearch.trim()
                                        ? `No results found for "${debouncedSearch}". Try another search.`
                                        : activeTab === "restaurants"
                                            ? "Restaurants you save will appear here."
                                            : "Food items you save will appear here."
                                    }
                                </Text>
                            </View>
                        </View>
                    ) : null
                }
                ListHeaderComponent={
                    <View style={{ marginTop: verticalScale(4) }}>
                         <View className="flex-row items-center gap-3 mb-5">
                            <View
                                className="justify-center py-4 px-5 gap-1"
                                style={{
                                    backgroundColor: COLORS.secondaryBackgroundColor,
                                    borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                    borderWidth: moderateScale(0.5),
                                    width: cardWidth,
                                    height: moderateScale(95),
                                    borderRadius: moderateScale(22)
                                }}
                            >
                                <Text
                                    className="font-medium"
                                    style={{
                                        fontSize: moderateScale(14),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    Saved
                                </Text>

                                <Text
                                    className="font-bold"
                                    style={{
                                        fontSize: moderateScale(18),
                                        color: COLORS.primaryTextColor
                                    }}
                                >
                                    {savedCount}
                                </Text>

                                <Text
                                    className="font-medium"
                                    style={{
                                        fontSize: moderateScale(13),
                                        color: hexToRgba(COLORS.primaryTextColor, 0.75)
                                    }}
                                >
                                    {activeTab == "food" ? "Foods" : "Restaurants"}
                                </Text>
                            </View>

                            <View
                                className="py-4 px-5 gap-1 justify-center"
                                style={{
                                    backgroundColor: COLORS.primaryColor,
                                    width: cardWidth,
                                    height: moderateScale(95),
                                    borderRadius: moderateScale(22)
                                }}
                            >
                                <Text
                                    className="font-medium"
                                    style={{
                                        fontSize: moderateScale(14),
                                        color: hexToRgba(COLORS.primaryBackgroundColor, 0.95)
                                    }}
                                >
                                    Available
                                </Text>

                                <Text
                                    className="font-bold"
                                    style={{
                                        fontSize: moderateScale(18),
                                        color: COLORS.primaryBackgroundColor
                                    }}
                                >
                                    {availableCount}
                                </Text>

                                <Text
                                    className="font-medium"
                                    style={{
                                        fontSize: moderateScale(13),
                                        color: hexToRgba(COLORS.primaryBackgroundColor, 0.75)
                                    }}
                                >
                                    {activeTab === "food" ? "Foods Now" : "Restaurants Now"}
                                </Text>
                            </View>
                        </View>

                        <FavouriteTabs activeTab={activeTab} onChange={(tab) => {
                            setActiveTab(tab)
                            setsearch("")
                            setDebouncedSearch("")
                        }} />

                        {loadingFavourites && (
                            <View
                                className="items-center justify-center"
                                style={{ height: loaderHeight }}
                            >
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
                        )}
                    </View>
                }
            />
        </SafeAreaView>
    )
}