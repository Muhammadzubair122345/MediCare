

import React, { useRef, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Image,
    TouchableOpacity,
    Dimensions,
    Animated,
    Platform,
} from 'react-native';
import SafeFlexView from '../../components/SafeFlexView/SafeFlexView';

const { width, height } = Dimensions.get('window');

const MINT = '#00C9A7';
const MINT_DARK = '#00A88C';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const WHITE = '#FFFFFF';

const slides = [
    {
        id: '1',
        bgColor: '#E6FAF7',
        accentColor: '#00C9A7',
        title: 'Track Your\nMedications',
        subtitle: 'Never miss a dose again. MediCare reminds you exactly when it\'s time to take your medicine.',
        image: require('../../assets/images/slide1.png'),
    },
    {
        id: '2',
        bgColor: '#EBF3FF',
        accentColor: '#3B82F6',
        title: 'Stay on\nSchedule',
        subtitle: 'Set personalized reminders for morning, afternoon, evening and night doses — all in one place.',
        image: require('../../assets/images/slide2.png'),
    },
    {
        id: '3',
        bgColor: '#FFF4E6',
        accentColor: '#FF9F43',
        title: 'Monitor Your\nHealth',
        subtitle: 'Track your adherence, view history and get deep insights about your medication journey.',
        image: require('../../assets/images/slide3.png'),
    },
];

const OnboardingScreen = ({ navigation }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef(null);
    const scrollX = useRef(new Animated.Value(0)).current;

    const contentOpacity = useRef(new Animated.Value(1)).current;
    const contentTranslateY = useRef(new Animated.Value(0)).current;
    const btnScale = useRef(new Animated.Value(1)).current;

    // ── Slide change animation ─────────────────────────────────
    const animateSlideChange = useCallback((newIndex) => {
        Animated.parallel([
            Animated.timing(contentOpacity, {
                toValue: 0, duration: 150, useNativeDriver: true,
            }),
            Animated.timing(contentTranslateY, {
                toValue: 16, duration: 150, useNativeDriver: true,
            }),
        ]).start(() => {
            setCurrentIndex(newIndex);
            contentTranslateY.setValue(-16);
            Animated.parallel([
                Animated.timing(contentOpacity, {
                    toValue: 1, duration: 260, useNativeDriver: true,
                }),
                Animated.timing(contentTranslateY, {
                    toValue: 0, duration: 260, useNativeDriver: true,
                }),
            ]).start();
        });
    }, []);

    // ── Button press ──────────────────────────────────────────
    const onPressIn = () => Animated.spring(btnScale, { toValue: 0.96, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
    const onPressOut = () => Animated.spring(btnScale, { toValue: 1, useNativeDriver: true, speed: 50, bounciness: 4 }).start();

    // ── Next handler ──────────────────────────────────────────
    const handleNext = () => {
        if (currentIndex < slides.length - 1) {
            const next = currentIndex + 1;
            flatListRef.current?.scrollToIndex({ index: next, animated: true });
            animateSlideChange(next);
        } else {
            navigation.replace('Login');
        }
    };

    // ── Viewability ───────────────────────────────────────────
    const onViewableItemsChanged = useRef(({ viewableItems }) => {
        if (viewableItems.length > 0) {
            const idx = viewableItems[0].index ?? 0;
            if (idx !== currentIndex) animateSlideChange(idx);
        }
    }).current;

    const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

    // ── Render slide ──────────────────────────────────────────
    const renderSlide = ({ item }) => (
        <View style={styles.slide}>
            <View style={[styles.illustrationArea, { backgroundColor: item.bgColor }]}>
                {/* decorative bg circles */}
                <View style={[styles.decLarge, { backgroundColor: item.accentColor }]} />
                <View style={[styles.decSmall, { backgroundColor: item.accentColor }]} />
                {/* full illustration image */}
                <Image
                    source={item.image}
                    style={styles.slideImage}
                    resizeMode="contain"
                />
            </View>
        </View>
    );

    // ── Dots ──────────────────────────────────────────────────
    const renderDots = () => (
        <View style={styles.dotsRow}>
            {slides.map((_, i) => {
                const range = [(i - 1) * width, i * width, (i + 1) * width];
                const dotW = scrollX.interpolate({ inputRange: range, outputRange: [7, 24, 7], extrapolate: 'clamp' });
                const op = scrollX.interpolate({ inputRange: range, outputRange: [0.3, 1, 0.3], extrapolate: 'clamp' });
                return (
                    <Animated.View
                        key={i}
                        style={[styles.dot, {
                            width: dotW, opacity: op,
                            backgroundColor: slides[i].accentColor
                        }]}
                    />
                );
            })}
        </View>
    );

    const isLast = currentIndex === slides.length - 1;
    const slide = slides[currentIndex];

    return (
        <SafeFlexView
            containerStyle={styles.root}
            statusBarStyle="dark-content"
            statusBarColor={WHITE}
            safeBottom={false}
        >

            {/* ── Illustration FlatList ── */}
            <Animated.FlatList
                ref={flatListRef}
                data={slides}
                renderItem={renderSlide}
                keyExtractor={(item) => item.id}
                horizontal pagingEnabled
                showsHorizontalScrollIndicator={false}
                bounces={false}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                    { useNativeDriver: false }
                )}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={viewabilityConfig}
                scrollEventThrottle={16}
                style={styles.flatList}
            />

            {/* ── Animated text block ── */}
            <Animated.View
                style={[
                    styles.textBlock,
                    { opacity: contentOpacity, transform: [{ translateY: contentTranslateY }] },
                ]}
            >
                {/* Accent label pill */}
                <View style={[styles.labelPill, {
                    backgroundColor: slide.accentColor + '18',
                    borderColor: slide.accentColor + '50',
                }]}>
                    <View style={[styles.labelDot, { backgroundColor: slide.accentColor }]} />
                    <Text style={[styles.labelText, { color: slide.accentColor }]}>
                        {['Medications', 'Schedule', 'Analytics'][currentIndex]}
                    </Text>
                </View>

                <Text style={styles.title}>{slide.title}</Text>
                <Text style={styles.subtitle}>{slide.subtitle}</Text>
            </Animated.View>

            {/* ── Bottom: dots + button ── */}
            <View style={styles.bottom}>
                {renderDots()}

                <Animated.View style={{ width: '100%', transform: [{ scale: btnScale }] }}>
                    <TouchableOpacity
                        style={[styles.btn, { backgroundColor: isLast ? MINT_DARK : MINT }]}
                        onPress={handleNext}
                        onPressIn={onPressIn}
                        onPressOut={onPressOut}
                        activeOpacity={1}
                    >
                        <Text style={styles.btnText}>
                            {isLast ? 'Get Started' : 'Next'}
                        </Text>
                        <View style={styles.btnArrow}>
                            <Text style={styles.btnArrowText}>→</Text>
                        </View>
                    </TouchableOpacity>
                </Animated.View>
            </View>

        </SafeFlexView>
    );
};

export default OnboardingScreen;

// ─── Styles ───────────────────────────────────────────────────
const ILLUS_HEIGHT = height * 0.48;

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: WHITE,
    },

    // Illustration
    flatList: {
        flexGrow: 0,
        height: ILLUS_HEIGHT,
    },
    slide: {
        width,
        height: ILLUS_HEIGHT,
        paddingTop: Platform.OS === 'android' ? 16 : 52,
    },
    illustrationArea: {
        flex: 1,
        marginHorizontal: 18,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    decLarge: {
        position: 'absolute',
        width: 280, height: 280,
        borderRadius: 140,
        top: -70, right: -70,
        opacity: 0.10,
    },
    decSmall: {
        position: 'absolute',
        width: 150, height: 150,
        borderRadius: 75,
        bottom: -35, left: -35,
        opacity: 0.14,
    },
    slideImage: {
        width: '88%',
        height: '88%',
    },

    // Text block
    textBlock: {
        flex: 1,
        paddingHorizontal: 28,
        paddingTop: 24,
        paddingBottom: 6,
    },
    labelPill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderRadius: 100,
        paddingHorizontal: 12,
        paddingVertical: 5,
        marginBottom: 14,
        gap: 7,
    },
    labelDot: {
        width: 7, height: 7,
        borderRadius: 4,
    },
    labelText: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.4,
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        color: NAVY,
        letterSpacing: -0.6,
        lineHeight: 38,
        marginBottom: 12,
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    },
    subtitle: {
        fontSize: 15,
        color: SLATE,
        lineHeight: 24,
        fontWeight: '400',
    },

    // Bottom
    bottom: {
        paddingHorizontal: 28,
        paddingBottom: Platform.OS === 'android' ? 34 : 46,
        gap: 18,
        alignItems: 'center',
    },
    dotsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        height: 18,
    },
    dot: {
        height: 6,
        borderRadius: 3,
    },

    // Button
    btn: {
        width: '100%',
        height: 56,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        ...Platform.select({
            ios: {
                shadowColor: MINT,
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.32,
                shadowRadius: 16,
            },
            android: { elevation: 8 },
        }),
    },
    btnText: {
        fontSize: 17,
        fontWeight: '800',
        color: WHITE,
        letterSpacing: 0.2,
    },
    btnArrow: {
        width: 28, height: 28,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.22)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnArrowText: {
        fontSize: 15,
        color: WHITE,
        fontWeight: '800',
    },
});