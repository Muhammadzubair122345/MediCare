import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const MINT = '#00C9A7';
const WHITE = '#FFFFFF';

const StatsCard = ({ percent, takenCount, totalCount, streak }) => {
    const ringColor = percent >= 75 ? MINT : percent >= 50 ? '#FF9F43' : '#FF5252';
    const pending = totalCount - takenCount;

    return (
        <View style={styles.card}>

            {/* Left: Circular ring */}
            <View style={[styles.ring, { borderColor: ringColor }]}>
                <Text style={styles.ringPercent}>{percent}%</Text>
            </View>

            {/* Middle: Info */}
            <View style={styles.info}>
                <Text style={styles.infoLabel}>Weekly Adherence</Text>
                <Text style={styles.infoMain}>
                    {takenCount} of {totalCount} taken{'\n'}today
                </Text>
                {pending > 0 && (
                    <Text style={styles.infoPending}>{pending} dose pending</Text>
                )}
            </View>

            {/* Right: Streak box */}
            <View style={styles.streakBox}>
                <Text style={styles.streakFire}>🔥</Text>
                <Text style={styles.streakNum}>{streak}</Text>
                <Text style={styles.streakLabel}>Day Streak</Text>
            </View>

        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 20,
        padding: 16,
        gap: 14,
    },
    ring: {
        width: 76,
        height: 76,
        borderRadius: 38,
        borderWidth: 5,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        flexShrink: 0,
    },
    ringPercent: {
        fontSize: 17,
        fontWeight: '800',
        color: WHITE,
    },
    info: {
        flex: 1,
    },
    infoLabel: {
        fontSize: 12,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.55)',
        letterSpacing: 0.4,
        marginBottom: 4,
    },
    infoMain: {
        fontSize: 14,
        fontWeight: '800',
        color: WHITE,
        lineHeight: 24,
    },
    infoPending: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.5)',
        marginTop: 4,
        fontWeight: '500',
    },
    streakBox: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,201,167,0.18)',
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 14,
        flexShrink: 0,
    },
    streakFire: { fontSize: 22 },
    streakNum: { fontSize: 26, fontWeight: '900', color: '#FF9F43', marginTop: 2 },
    streakLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.65)', marginTop: 2 },
});

export default StatsCard;
