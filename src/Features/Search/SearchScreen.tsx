import { PopularRestaurant, Search, SearchMenuResult } from '@/Services/api-service'
import { addMenuItemToFavorites, addRestaurantToFavorites, removeMenuItemFromFavorites, removeRestaurantFromFavorites } from '@/Services/favorite-service'
import { useFavouriteStore } from '@/Stores/favourite-store'
import ClockIcon from '@/assets/icon/ClockIcon2.svg'
import SearchIcon from '@/assets/icon/SearchFilledIcon.svg'
import RestaurantCard, { Restaurants } from "@/components/RestaurantCard"
import SearchBar from "@/components/SearchBar"
import { RESTAURANTS } from '@/constant/RESTAURANTS'
import { recommendedItems } from "@/constant/RecommendedData"
import { restaurants } from "@/constant/RestaurantData"
import { hexToRgba } from '@/utils/hexToRgba'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router, useFocusEffect } from "expo-router"
import LottieView from 'lottie-react-native'
import { useCallback, useEffect, useRef, useState } from "react"
import { FlatList, ScrollView, StatusBar, Text, TouchableOpacity, useWindowDimensions, View } from "react-native"
import Animated, { Extrapolation, interpolate, scrollTo, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { moderateScale, scale, verticalScale } from "react-native-size-matters"
import { useCartStore } from '../../Stores/useCartStore'
import { useToast } from '../hook/ToastContext'
import { useAppTheme } from '../hook/use-app-theme'
import { usePreventDoublePress } from "../hook/usePreventDoublePress"
import FoodSearchCard from './Components/FoodSearchCard'
import RecommendedCard from "./Components/RecommendedCard"

const SEARCH_CATEGORIES = [
    "All",
    "Restaurants",
    "Food",
    "Offers"
]

const TRENDING_ITEMS = [
    { id: "1", title: "Biryani" },
    { id: "2", title: "Pizza" },
    { id: "3", title: "Burger" },
    { id: "4", title: "Paneer" },
    { id: "5", title: "Momos" },
    { id: "6", title: "Dosa" },
    { id: "7", title: "Thali" },
    { id: "8", title: "Chole Bhature" },
    { id: "9", title: "Noodles" },
    { id: "10", title: "Gulab Jamun" },
]

const TITLE_HEIGHT = verticalScale(48)
const SEARCH_BAR_HEIGHT = verticalScale(46)
const PAGE_SIZE = 20

const RECENT_SEARCHES_KEY = "@brothers_recent_searches"

export default function SearchScreen() {
    const { COLORS, isDark } = useAppTheme()
    const insets = useSafeAreaInsets()
    const preventDoublePress = usePreventDoublePress()
    const { height: windowHeight } = useWindowDimensions()
    const animatedRef = useAnimatedRef<Animated.FlatList<any>>()
    const {showToast} = useToast()
    const addToCart = useCartStore((state) => state.addToCart)

    const [restaurantResults, setRestaurantResults] = useState<Restaurants[]>([])
    const [foodResults, setFoodResults] = useState<SearchMenuResult[]>([])
    const [searchLoading, setSearchLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [searchError, setSearchError] = useState(false)
    const [retryCount, setRetryCount] = useState(0)
    
    const restaurantFavouriteRequestRef = useRef<string[]>([])
    const menuFavouriteRequestRef = useRef<string[]>([])
    const activeSearchQueryRef = useRef("")
    const lastSearchRequestKeyRef = useRef("")
    const inFlightSearchRequestsRef = useRef<Set<string>>(new Set())
    const searchOffsetRef = useRef(0)
    const searchHasMoreRef = useRef(true)
    const searchRequestInProgressRef = useRef(false)
    const searchRequestIdRef = useRef(0)

    const getRestaurantById = (restaurantId: string) => {
        return RESTAURANTS.find(
            (restaurant) => restaurant.id === restaurantId
        )
    }

    const [selectedCategory, setSelectedCategory] = useState("All")
    const [search, setsearch] = useState("")
    const [debouncedSearch, setDebouncedSearch] = useState("")
    const [selectedTrending, setSelectedTrending] = useState("Trending")
    const [recentSearches, setRecentSearches] = useState<string[]>([])
    const [recentSearchesLoaded, setRecentSearchesLoaded] = useState(false)

    useEffect(() => {
        const loadRecentSearches = async () => {
            try {
                const storedSearches = await AsyncStorage.getItem(RECENT_SEARCHES_KEY)

                if (storedSearches) {
                    const parsedSearches = JSON.parse(storedSearches)

                    if (Array.isArray(parsedSearches)) {
                        setRecentSearches(parsedSearches)
                    }
                }
            } catch (error) {
                console.log("Load Recent Searches Error:", error)
            } finally {
                setRecentSearchesLoaded(true)
            }
        }

        loadRecentSearches()
    }, [])

    useEffect(() => {
        if (!recentSearchesLoaded) return

        const saveRecentSearches = async () => {
            try {
                await AsyncStorage.setItem(
                    RECENT_SEARCHES_KEY,
                    JSON.stringify(recentSearches)
                )
            } catch (error) {
                console.log("Save Recent Searches Error:", error)
            }
        }

        saveRecentSearches()
    }, [recentSearches, recentSearchesLoaded])

    const addRecentSearch = useCallback((value: string) => {
        const query = value.trim()

        if (query.length < 2) return

        setRecentSearches(prev => [
            query,
            ...prev.filter(
                item => item.toLowerCase() !== query.toLowerCase()
            )
        ].slice(0, 8))
    }, [])

    const handleRecentSearchPress = useCallback((query: string) => {
        setsearch(query)
        setSelectedTrending(query)
    }, [])

    const handleRemoveRecentSearch = useCallback((query: string) => {
        setRecentSearches(prev =>
            prev.filter(item => item !== query)
        )
    }, [])

    const handleClearRecentSearches = useCallback(() => {
        setRecentSearches([])
    }, [])

    useEffect(() => {
        const query = search.trim()

        if (query.length >= 2) {
            setSearchLoading(true)
            setSearchError(false)
        } else {
            setSearchLoading(false)
            setLoadingMore(false)
        }

        const timer = setTimeout(() => {
            setDebouncedSearch(search)
        }, 400)

        return () => clearTimeout(timer)
    }, [search])

    const fetchSearchResults = useCallback(async (
        query: string,
        reset = false
    ) => {
        const trimmedQuery = query.trim()

        if (trimmedQuery.length < 2) return

        const offset = reset ? 0 : searchOffsetRef.current
        const requestKey = `${trimmedQuery}-${offset}`

        if (inFlightSearchRequestsRef.current.has(requestKey)) {
            return
        }

        if (!reset && (searchRequestInProgressRef.current || !searchHasMoreRef.current)) {
            return
        }

        inFlightSearchRequestsRef.current.add(requestKey)

        if (reset) {
            searchRequestIdRef.current += 1

            searchOffsetRef.current = 0
            searchHasMoreRef.current = true

            setSearchError(false)
            setSearchLoading(true)
            setLoadingMore(false)

            // Clear old results only after loading has started.
            setRestaurantResults([])
            setFoodResults([])
        } else {
            setLoadingMore(true)
        }

        const requestId = searchRequestIdRef.current

        searchRequestInProgressRef.current = true
        activeSearchQueryRef.current = trimmedQuery

        try {
            const response = await Search(
                trimmedQuery,
                PAGE_SIZE,
                offset
            )

            if (requestId !== searchRequestIdRef.current) return

            if (
                !response ||
                !Array.isArray(response.restaurant) ||
                !Array.isArray(response.menu)
            ) {
                if (reset) setSearchError(true)

                showToast("Unable to search", "warning")
                return
            }

            const mappedRestaurants: Restaurants[] =
                response.restaurant.map((item: PopularRestaurant) => ({
                    id: item.id,
                    name: item.name,
                    imageUrl: item.cover_image_url || item.logo_url || null,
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
                }))

            setRestaurantResults(prev =>
                reset ? mappedRestaurants : [...prev, ...mappedRestaurants]
            )

            setFoodResults(prev =>
                reset ? response.menu : [...prev, ...response.menu]
            )

            searchOffsetRef.current = offset + PAGE_SIZE

            searchHasMoreRef.current =
                response.restaurant.length === PAGE_SIZE ||
                response.menu.length === PAGE_SIZE

            setSearchError(false)
        } catch (error: any) {
            if (requestId !== searchRequestIdRef.current) return

            console.log("Global Search Error:", error?.response?.data ?? error)

            if (reset) setSearchError(true)

            showToast(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to search",
                "warning"
            )
        } finally {
            inFlightSearchRequestsRef.current.delete(requestKey)

            if (requestId === searchRequestIdRef.current) {
                searchRequestInProgressRef.current = false
                activeSearchQueryRef.current = ""

                setSearchLoading(false)
                setLoadingMore(false)
            }
        }
    }, [])

    useEffect(() => {
        if (!recentSearchesLoaded) return

        const query = debouncedSearch.trim()

        if (query.length < 2) {
            lastSearchRequestKeyRef.current = ""

            searchRequestIdRef.current += 1
            searchRequestInProgressRef.current = false
            activeSearchQueryRef.current = ""

            searchOffsetRef.current = 0
            searchHasMoreRef.current = true

            setRestaurantResults([])
            setFoodResults([])
            setSearchLoading(false)
            setLoadingMore(false)
            setSearchError(false)

            return
        }

        const requestKey = `${query}-${retryCount}`

        if (lastSearchRequestKeyRef.current === requestKey) {
            return
        }

        lastSearchRequestKeyRef.current = requestKey

        addRecentSearch(query)

        fetchSearchResults(query, true)

    }, [
        debouncedSearch,
        retryCount,
        recentSearchesLoaded,
        addRecentSearch,
        fetchSearchResults
    ])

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

        fetchSearchResults(debouncedSearch, false)

    }, [
        search,
        debouncedSearch,
        searchLoading,
        loadingMore,
        fetchSearchResults
    ])
    
    const handleRecommendedPress = useCallback(
        (item: any) => {
            console.log("Open:", item.name)
        }, []
    )

    const handleRecommendedAdd = useCallback(
        (item: any) => {
            if (!item.isActive) {
                showToast("This item is currently unavailable", "warning")

                return
            }

            const restaurant = getRestaurantById(item.restaurantId)

            if (!restaurant) {
                showToast("Restaurant not found", "warning")

                return
            }

            if (!restaurant.isActive) {
                showToast("Restaurant is currently closed", "warning")

                return
            }

            // addToCart({
            //     restaurant: {
            //         id: restaurant.id,
            //         restaurantName: restaurant.name,
            //         restaurantLogoUrl: restaurant.imageUri,
            //         deliveryTime: restaurant.deliveryTime,
            //         deliveryFee: restaurant.deliveryFee,
            //         isOpen: restaurant.isActive
            //     },

            //     item: {
            //         id: item.id,
            //         name: item.name,
            //         imageUrl: item.imageUri,
            //         price: item.price,
            //         description: item.category,
            //         isAvailable: item.isActive
            //     }
            // })

            showToast("added to cart", "success")
        },[addToCart]
    )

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
    
    const handleResFavouritePress = useCallback(async (id: string) => {
        if (restaurantFavouriteRequestRef.current.includes(id)) return

        restaurantFavouriteRequestRef.current.push(id)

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
            restaurantFavouriteRequestRef.current = restaurantFavouriteRequestRef.current.filter(itemId => itemId !== id)
        }
    }, [addRestaurant, removeRestaurant])

    const renderRestaurant = useCallback(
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
                        handleResFavouritePress(restaurant.id)
                    }
                />
            )
        },
        [restaurantIds, handleRestaurantPress, handleResFavouritePress]
    )

    const renderRecommended = useCallback(({ item }: { item: any }) => (
        <RecommendedCard
            item={item}
            onPress={() => handleRecommendedPress(item)}
            onAddPress={() => {}}
        />
    ),[handleRecommendedPress, handleRecommendedAdd])

    const { menuItemIds, addMenuItem, removeMenuItem } = useFavouriteStore()

    const handleMenuFavouritePress = useCallback(async (id: string) => {
        if (menuFavouriteRequestRef.current.includes(id)) return

        menuFavouriteRequestRef.current.push(id)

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
            menuFavouriteRequestRef.current = menuFavouriteRequestRef.current.filter(itemId => itemId !== id)
        }
    }, [addMenuItem, removeMenuItem])

    const handleFavouritePress = useCallback((result: SearchMenuResult) => {
        handleMenuFavouritePress(result.item.id)
    }, [handleMenuFavouritePress])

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
                scrollTo(animatedRef, 0, shouldOpen ? 0 : titleHeight, true)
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

    useFocusEffect(
        useCallback(() => {
            setSelectedCategory("All")
        }, [])
    )

    const emptyStateContainerStyle = {
        width: "100%" as const,
        alignSelf: "stretch" as const,
        minHeight: Math.max(
            moderateScale(300),
            windowHeight -
                insets.top -
                insets.bottom -
                titleHeight -
                searchBarHeight -
                verticalScale(88)
        ),
        flexGrow: 1,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        paddingVertical: verticalScale(20)
    }

    const hasSearchQuery = search.trim().length >= 2
    const isSearchDebouncing = search.trim() !== debouncedSearch.trim()
    const hasSearchResults = restaurantResults.length > 0 || foodResults.length > 0

    const renderEmpty = useCallback(() => {
        // 1. Loading state
        if (searchLoading || isSearchDebouncing) {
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

        // 2. Error state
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
                            Unable to Search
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
                            Something went wrong while finding results. Please try again.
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

        // 3. Discover Restaurants state
        if (!search.trim()) {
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

        // 4. No Results Found state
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
                        No Results Found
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
                        We couldn't find any food or restaurants matching "{debouncedSearch}". Try searching with a different keyword.
                    </Text>
                </View>
            </View>
        )
    }, [
        search,
        debouncedSearch,
        searchLoading,
        isSearchDebouncing,
        searchError,
        setRetryCount,
        emptyStateContainerStyle
    ])
    
    const renderSearchResults = useCallback(() => {
        if (searchLoading || isSearchDebouncing) {
            return renderEmpty()
        }

        if (searchError) {
            return renderEmpty()
        }

        if (!hasSearchResults) {
            return renderEmpty()
        }

        return (
            <View>
                {restaurantResults.length > 0 && (
                    <View style={{ marginTop: verticalScale(6), marginBottom: moderateScale(14) }}>
                        <View className="flex-row items-center justify-between mb-4">
                            <Text
                                className="font-semibold"
                                style={{
                                    color: COLORS.primaryTextColor,
                                    fontSize: moderateScale(16)
                                }}
                            >
                                Restaurants
                            </Text>

                            <Text
                                className="font-medium"
                                style={{
                                    color: COLORS.secondaryColor,
                                    fontSize: moderateScale(11)
                                }}
                            >
                                {restaurantResults.length} found
                            </Text>
                        </View>

                        {restaurantResults.map((item, index) => (
                            <View
                                key={`restaurant-${item.id}`}
                                style={{
                                    marginBottom: index === restaurantResults.length - 1
                                        ? 0
                                        : verticalScale(12)
                                }}
                            >
                                {renderRestaurant({ item })}
                            </View>
                        ))}
                    </View>
                )}

                {foodResults.length > 0 && (
                    <View style={{ marginTop: verticalScale(6) }}>
                        <View className="flex-row items-center justify-between">
                            <Text
                                className="font-semibold"
                                style={{
                                    color: COLORS.primaryTextColor,
                                    fontSize: moderateScale(16)
                                }}
                            >
                                Food Items
                            </Text>

                            <Text
                                className="font-medium"
                                style={{
                                    color: COLORS.secondaryColor,
                                    fontSize: moderateScale(11)
                                }}
                            >
                                {foodResults.length} found
                            </Text>
                        </View>

                        {foodResults.map((item) => (
                            <View key={`food-${item.item.id}`}>
                                {renderFoodCard({ item })}
                            </View>
                        ))}
                    </View>
                )}

                {loadingMore && (
                    <View
                        className="items-center justify-center"
                        style={{
                            paddingTop: verticalScale(16),
                            paddingBottom: verticalScale(24)
                        }}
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
                                width: isDark
                                    ? moderateScale(75)
                                    : moderateScale(45),
                                height: isDark
                                    ? moderateScale(75)
                                    : moderateScale(45)
                            }}
                        />
                    </View>
                )}
            </View>
        )
    }, [
        searchLoading,
        isSearchDebouncing,
        searchError,
        hasSearchResults,
        renderEmpty,
        restaurantResults,
        foodResults,
        renderRestaurant,
        renderFoodCard,
        loadingMore
    ])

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

            <Animated.View
                className="w-full absolute left-0 right-0"
                style={[
                    {
                        top: insets.top,
                        paddingHorizontal: moderateScale(12),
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
                    <Text
                        className="font-extrabold"
                        style={{
                            color: COLORS.primaryTextColor,
                            fontSize: moderateScale(18),
                            marginTop: verticalScale(10)
                        }}
                    >
                        Search
                    </Text>

                    <Text
                        className="font-medium"
                        style={{
                            color: hexToRgba(COLORS.primaryTextColor, 0.65),
                            fontSize: moderateScale(12),
                            marginTop: verticalScale(2)
                        }}
                    >
                        Discover restaurants & cuisines
                    </Text>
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
                        showClear
                        placeholder="Search food, restaurants..."
                    />
                </View>
            </Animated.View>

            <Animated.FlatList
                ref={animatedRef}
                data={hasSearchQuery ? [] : restaurants}
                keyExtractor={(item) => item.id}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="none"
                showsVerticalScrollIndicator={false}
                onEndReached={
                    hasSearchQuery ? handleLoadMore : undefined
                }
                onEndReachedThreshold={0.4}
                contentContainerStyle={{
                    paddingHorizontal: scale(12),
                    paddingTop: titleHeight + searchBarHeight,
                    paddingBottom: verticalScale(88),
                    flexGrow: 1
                }}
                ListHeaderComponent={
                    hasSearchQuery ? (
                        renderSearchResults()
                    ) : (
                        <>
                            <View style={{ marginTop: verticalScale(4) }}>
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
                                    {SEARCH_CATEGORIES.map((category) => {
                                        const isSelected = selectedCategory === category

                                        return (
                                            <TouchableOpacity
                                                key={category}
                                                activeOpacity={0.85}
                                                onPress={() => {
                                                    setSelectedCategory(category)

                                                    if (category === "Food") {
                                                        preventDoublePress(() => {
                                                            router.push({
                                                                pathname: "/food-search",
                                                                params: { category: "Food" }
                                                            })
                                                        })
                                                    }

                                                    if (category === "Restaurants") {
                                                        preventDoublePress(() => {
                                                            router.push({
                                                                pathname: "/restaurant-search",
                                                                params: { category: "Restaurants" }
                                                            })
                                                        })
                                                    }
                                                }}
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
                            </View>

                            <Text
                                className="font-bold"
                                style={{
                                    fontSize: moderateScale(15),
                                    marginTop: verticalScale(15),
                                    color: COLORS.primaryTextColor
                                }}
                            >
                                Trending Searches
                            </Text>

                            <FlatList
                                data={TRENDING_ITEMS}
                                keyExtractor={(item) => item.id}
                                horizontal
                                nestedScrollEnabled
                                directionalLockEnabled
                                showsHorizontalScrollIndicator={false}
                                className="-mx-5 mt-2"
                                contentContainerStyle={{
                                    paddingHorizontal: scale(14),
                                    gap: scale(10),
                                    paddingVertical: verticalScale(4)
                                }}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        activeOpacity={0.85}
                                        onPress={() => {
                                            setSelectedTrending(item.title)
                                            setsearch(item.title)
                                        }}
                                        className="items-center justify-center"
                                        style={{
                                            backgroundColor: hexToRgba(COLORS.neutralSurfaceColor, 0.55),
                                            borderRadius: moderateScale(18),
                                            paddingHorizontal: scale(16),
                                            paddingVertical: verticalScale(7)
                                        }}
                                    >
                                        <Text
                                            className="font-medium"
                                            style={{
                                                fontSize: moderateScale(13),
                                                color: COLORS.primaryTextColor
                                            }}
                                        >
                                            {item.title}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            />

                            {recentSearches.length > 0 && (
                                <View style={{ marginTop: verticalScale(10) }}>
                                    <View className="flex-row items-center justify-between">
                                        <Text
                                            className="font-bold flex-1"
                                            style={{
                                                fontSize: moderateScale(15),
                                                color: COLORS.primaryTextColor
                                            }}
                                        >
                                            Recent Searches
                                        </Text>

                                        <TouchableOpacity
                                            activeOpacity={0.8}
                                            onPress={handleClearRecentSearches}
                                        >
                                            <Text
                                                className="font-semibold"
                                                style={{
                                                    fontSize: moderateScale(12),
                                                    color: COLORS.primaryColor
                                                }}
                                            >
                                                Clear All
                                            </Text>
                                        </TouchableOpacity>
                                    </View>

                                    <View
                                        className="flex-row flex-wrap"
                                        style={{
                                            gap: scale(8),
                                            marginTop: verticalScale(10)
                                        }}
                                    >
                                        {recentSearches.map((item) => (
                                            <View
                                                key={item}
                                                className="flex-row items-center"
                                                style={{
                                                    backgroundColor: COLORS.secondaryBackgroundColor,
                                                    borderColor: hexToRgba(COLORS.primaryTextColor, 0.1),
                                                    borderWidth: moderateScale(0.5),
                                                    borderRadius: moderateScale(18),
                                                    paddingLeft: scale(8),
                                                    paddingRight: scale(10),
                                                    paddingVertical: verticalScale(7),
                                                    gap: scale(7)
                                                }}
                                            >
                                                <TouchableOpacity
                                                    activeOpacity={0.75}
                                                    onPress={() => handleRecentSearchPress(item)}
                                                    className="flex-row items-center"
                                                    style={{ gap: scale(5) }}
                                                >
                                                    <ClockIcon
                                                        width={moderateScale(15)}
                                                        height={moderateScale(15)}
                                                        color={COLORS.secondaryColor}
                                                        strokeWidth={1.8}
                                                    />

                                                    <Text
                                                        className="font-medium"
                                                        numberOfLines={1}
                                                        style={{
                                                            fontSize: moderateScale(12),
                                                            color: COLORS.primaryTextColor,
                                                            maxWidth: scale(150)
                                                        }}
                                                    >
                                                        {item}
                                                    </Text>
                                                </TouchableOpacity>

                                                {/* <TouchableOpacity
                                                    activeOpacity={0.7}
                                                    onPress={() => handleRemoveRecentSearch(item)}
                                                    hitSlop={8}
                                                    className="items-center justify-center"
                                                >
                                                    <XIcon
                                                        width={moderateScale(13)}
                                                        height={moderateScale(13)}
                                                        color={COLORS.secondaryColor}
                                                        strokeWidth={2}
                                                    />
                                                </TouchableOpacity> */}
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}

                            <Text
                                className="font-bold"
                                style={{
                                    fontSize: moderateScale(15),
                                    marginTop: verticalScale(18),
                                    color: COLORS.primaryTextColor
                                }}
                            >
                                Recommended For You
                            </Text>

                            <FlatList
                                data={recommendedItems}
                                horizontal
                                nestedScrollEnabled
                                directionalLockEnabled
                                showsHorizontalScrollIndicator={false}
                                keyExtractor={(item) => item.id}
                                className="-mx-5 mt-3"
                                contentContainerStyle={{
                                    paddingHorizontal: scale(14),
                                    gap: moderateScale(12)
                                }}
                                renderItem={renderRecommended}
                            />

                            <Text
                                className="font-bold"
                                style={{
                                    fontSize: moderateScale(15),
                                    marginTop: verticalScale(20),
                                    color: COLORS.primaryTextColor
                                }}
                            >
                                Top Restaurants Near You
                            </Text>
                        </>
                    )
                }
                renderItem={renderRestaurant}
                ListEmptyComponent={
                    hasSearchQuery ? null : undefined
                }
            />
        </SafeAreaView>
    )
}