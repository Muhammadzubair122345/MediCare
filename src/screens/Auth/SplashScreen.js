
import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Easing,
    Dimensions,
    Image,
    StatusBar,
    Platform,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

const { width, height } = Dimensions.get('window');

// ─── Brand tokens ─────────────────────────────────────────────
const MINT = '#00C9A7';
const MINT_DARK = '#00A88C';
const NAVY = '#0D1B2A';
const NAVY_MID = '#1B2E42';
const WHITE = '#FFFFFF';
// ──────────────────────────────────────────────────────────────

const SplashScreen = ({ navigation }) => {

    // ── Animation refs ────────────────────────────────────────
    const logoScale = useRef(new Animated.Value(0)).current;
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const logoGlow = useRef(new Animated.Value(0)).current;   // ring pulse

    const textOpacity = useRef(new Animated.Value(0)).current;
    const textSlide = useRef(new Animated.Value(40)).current;

    const tagOpacity = useRef(new Animated.Value(0)).current;
    const tagSlide = useRef(new Animated.Value(20)).current;

    const shimmerX = useRef(new Animated.Value(-80)).current; // loading bar

    const blob1Y = useRef(new Animated.Value(0)).current;   // bg blobs float
    const blob2Y = useRef(new Animated.Value(0)).current;
    // ──────────────────────────────────────────────────────────

    useEffect(() => {

        // ── 1. Background blobs slow float (infinite) ──────────
        const floatBlob = (anim, duration, toPos) => {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(anim, {
                        toValue: toPos,
                        duration,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: true,
                    }),
                    Animated.timing(anim, {
                        toValue: 0,
                        duration,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        };
        floatBlob(blob1Y, 3500, -16);
        floatBlob(blob2Y, 4300, 16);

        // ── 2. Logo spring pop-in ──────────────────────────────
        Animated.parallel([
            Animated.spring(logoScale, {
                toValue: 1,
                tension: 52,
                friction: 5,
                useNativeDriver: true,
            }),
            Animated.timing(logoOpacity, {
                toValue: 1,
                duration: 500,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start();

        // ── 3. Logo glow ring pulse loop ──────────────────────
        setTimeout(() => {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(logoGlow, {
                        toValue: 1,
                        duration: 950,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                    Animated.timing(logoGlow, {
                        toValue: 0,
                        duration: 950,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        }, 500);

        // ── 4. Title + subtitle slide up ──────────────────────
        Animated.parallel([
            Animated.timing(textOpacity, {
                toValue: 1,
                duration: 600,
                delay: 400,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(textSlide, {
                toValue: 0,
                duration: 600,
                delay: 400,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start();

        // ── 5. Tagline pill fade up ────────────────────────────
        Animated.parallel([
            Animated.timing(tagOpacity, {
                toValue: 1,
                duration: 500,
                delay: 750,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(tagSlide, {
                toValue: 0,
                duration: 500,
                delay: 750,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();

        // ── 6. Shimmer bar loop ────────────────────────────────
        const runShimmer = () => {
            shimmerX.setValue(-80);
            Animated.timing(shimmerX, {
                toValue: 80,
                duration: 1200,
                delay: 180,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
            }).start(() => runShimmer());
        };
        const shimmerTimer = setTimeout(runShimmer, 1000);

        // ── 7. Navigate away ───────────────────────────────────
        const navTimer = setTimeout(() => {
            navigation.replace('Onboarding');
        }, 3300);

        return () => {
            clearTimeout(shimmerTimer);
            clearTimeout(navTimer);
        };
    }, []);

    // ── Derived interpolations ─────────────────────────────
    const glowScale = logoGlow.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.40],
    });
    const glowOpacity = logoGlow.interpolate({
        inputRange: [0, 0.4, 1],
        outputRange: [0.55, 0.18, 0],
    });

    // ── Render ─────────────────────────────────────────────
    return (
        <View style={styles.root}>

            <StatusBar barStyle="light-content" backgroundColor={NAVY} />

            {/* Full-screen gradient */}
            <LinearGradient
                colors={[NAVY, '#0F2035', NAVY_MID]}
                start={{ x: 0.25, y: 0 }}
                end={{ x: 0.75, y: 1 }}
                style={StyleSheet.absoluteFill}
            />

            {/* Blob — top right */}
            <Animated.View
                style={[styles.blobTR, { transform: [{ translateY: blob1Y }] }]}
            />

            {/* Blob — bottom left */}
            <Animated.View
                style={[styles.blobBL, { transform: [{ translateY: blob2Y }] }]}
            />

            {/* Blob — center ambient */}
            <View style={styles.blobCenter} />

            {/* ══════ MAIN CONTENT ══════ */}
            <View style={styles.content}>

                {/* Logo + glow ring */}
                <View style={styles.logoSection}>

                    {/* Animated glow ring behind logo */}
                    <Animated.View
                        style={[
                            styles.glowRing,
                            { opacity: glowOpacity, transform: [{ scale: glowScale }] },
                        ]}
                    />

                    {/* Logo box */}
                    <Animated.View
                        style={[
                            styles.logoWrapper,
                            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
                        ]}
                    >
                        {/* Outer frosted circle */}
                        <View style={styles.logoOuterCircle}>
                            {/* Inner gradient circle */}
                            <LinearGradient
                                colors={['#0F3D38', '#0A2A27']}
                                style={styles.logoInnerCircle}
                            >
                                <Image
                                    source={require('../../assets/images/Logo.png')}
                                    style={styles.logoImage}
                                    resizeMode="contain"
                                />
                            </LinearGradient>
                        </View>
                    </Animated.View>

                </View>

                {/* App name */}
                <Animated.View
                    style={[
                        styles.textBlock,
                        { opacity: textOpacity, transform: [{ translateY: textSlide }] },
                    ]}
                >
                    <View style={styles.titleRow}>
                        <Text style={styles.titleWhite}>Medi</Text>
                        <Text style={styles.titleMint}>Care</Text>
                    </View>
                    <Text style={styles.subtitle}>Your smart medication companion</Text>
                </Animated.View>

                {/* Tagline pill */}
                <Animated.View
                    style={[
                        styles.tagWrap,
                        { opacity: tagOpacity, transform: [{ translateY: tagSlide }] },
                    ]}
                >
                    <View style={styles.tagPill}>
                        <Text style={styles.tagIcon}>💊</Text>
                        <Text style={styles.tagText}>Never miss a dose</Text>
                    </View>
                </Animated.View>

            </View>
            {/* ══════════════════════════ */}

            {/* Shimmer loading bar */}
            <View style={styles.shimmerWrap}>
                <View style={styles.shimmerTrack}>
                    <Animated.View
                        style={[styles.shimmerFill, { transform: [{ translateX: shimmerX }] }]}
                    />
                </View>
            </View>

            {/* Version */}
            <Text style={styles.version}>v1.0.0</Text>

        </View>
    );
};

export default SplashScreen;

// ─── StyleSheet ───────────────────────────────────────────────
const LOGO_OUTER = 148;
const LOGO_INNER = 114;
const LOGO_IMG = 70;

const styles = StyleSheet.create({

    root: {
        flex: 1,
        backgroundColor: NAVY,
    },

    // Blobs
    blobTR: {
        position: 'absolute',
        top: -(height * 0.13),
        right: -(width * 0.2),
        width: width * 0.68,
        height: width * 0.68,
        borderRadius: width * 0.34,
        backgroundColor: MINT,
        opacity: 0.075,
    },
    blobBL: {
        position: 'absolute',
        bottom: -(height * 0.1),
        left: -(width * 0.22),
        width: width * 0.74,
        height: width * 0.74,
        borderRadius: width * 0.37,
        backgroundColor: MINT,
        opacity: 0.06,
    },
    blobCenter: {
        position: 'absolute',
        top: height * 0.36,
        left: width * 0.18,
        width: width * 0.64,
        height: width * 0.64,
        borderRadius: width * 0.32,
        backgroundColor: MINT_DARK,
        opacity: 0.038,
    },

    // Content
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
    },

    // Logo
    logoSection: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 44,
    },
    glowRing: {
        position: 'absolute',
        width: LOGO_OUTER + 44,
        height: LOGO_OUTER + 44,
        borderRadius: (LOGO_OUTER + 44) / 2,
        backgroundColor: MINT,
    },
    logoWrapper: {
        alignItems: 'center',
        justifyContent: 'center',
        // Shadow
        ...Platform.select({
            ios: {
                shadowColor: MINT,
                shadowOffset: { width: 0, height: 14 },
                shadowOpacity: 0.5,
                shadowRadius: 28,
            },
            android: { elevation: 20 },
        }),
    },
    logoOuterCircle: {
        width: LOGO_OUTER,
        height: LOGO_OUTER,
        borderRadius: LOGO_OUTER / 2,
        backgroundColor: 'rgba(0,201,167,0.16)',
        borderWidth: 1.5,
        borderColor: 'rgba(0,201,167,0.32)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoInnerCircle: {
        width: LOGO_INNER,
        height: LOGO_INNER,
        borderRadius: LOGO_INNER / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(0,201,167,0.18)',
    },
    logoImage: {
        width: LOGO_IMG,
        height: LOGO_IMG,
    },

    // Text
    textBlock: {
        alignItems: 'center',
        marginBottom: 20,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: 10,
    },
    titleWhite: {
        fontSize: 44,
        fontWeight: '800',
        color: WHITE,
        letterSpacing: -0.8,
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    },
    titleMint: {
        fontSize: 44,
        fontWeight: '800',
        color: MINT,
        letterSpacing: -0.8,
        fontStyle: 'italic',
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    },
    subtitle: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.42)',
        fontWeight: '500',
        letterSpacing: 0.25,
        textAlign: 'center',
    },

    // Tagline
    tagWrap: {
        marginTop: 4,
    },
    tagPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        backgroundColor: 'rgba(0,201,167,0.11)',
        borderWidth: 1,
        borderColor: 'rgba(0,201,167,0.28)',
        borderRadius: 100,
        paddingHorizontal: 20,
        paddingVertical: 9,
    },
    tagIcon: {
        fontSize: 14,
    },
    tagText: {
        fontSize: 13,
        color: MINT,
        fontWeight: '700',
        letterSpacing: 0.35,
    },

    // Shimmer bar
    shimmerWrap: {
        position: 'absolute',
        bottom: 72,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    shimmerTrack: {
        width: 80,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.1)',
        overflow: 'hidden',
    },
    shimmerFill: {
        width: 40,
        height: '100%',
        borderRadius: 2,
        backgroundColor: MINT,
    },

    // Version
    version: {
        position: 'absolute',
        bottom: 28,
        alignSelf: 'center',
        fontSize: 11,
        color: 'rgba(255,255,255,0.18)',
        fontWeight: '500',
        letterSpacing: 0.5,
    },
});
