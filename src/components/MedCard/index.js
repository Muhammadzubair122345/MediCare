import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const WHITE = '#FFFFFF';

const MedCard = ({ item, onTake }) => (
    <View style={[styles.card, item.taken && styles.cardTaken]}>
        {/* Left color accent */}
        <View style={[styles.bar, { backgroundColor: item.color }]} />

        {/* Info */}
        <View style={styles.info}>
            <Text style={[styles.name, item.taken && styles.nameTaken]}>
                {item.name}
            </Text>
            <Text style={styles.meta}>
                {/* Show only the number part of dose, then add 'mg' statically */}
                {(() => {
                    const match = String(item.dose).match(/\d+/);
                    return match ? `${match[0]} mg` : 'mg';
                })()}
                {'  ·  '}
                {item.customTime
                    ? item.customTime
                    : (item.times && Array.isArray(item.times) && item.times.length > 0
                        ? item.times.join(', ')
                        : item.time || '')}
            </Text>
        </View>

        {/* Take / Done button */}
        <TouchableOpacity
            style={[styles.btn, item.taken && styles.btnDone]}
            onPress={() => onTake(item.id)}
            activeOpacity={0.8}
            disabled={item.taken}
        >
            <Text style={[styles.btnText, item.taken && styles.btnTextDone]}>
                {item.taken ? '✓  Done' : 'Take'}
            </Text>
        </TouchableOpacity>
    </View>
);

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: WHITE,
        borderRadius: 16,
        marginBottom: 12,
        overflow: 'hidden',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.07,
        shadowRadius: 8,
    },
    cardTaken: { opacity: 0.5 },
    bar: { width: 5, alignSelf: 'stretch' },
    info: { flex: 1, paddingVertical: 16, paddingHorizontal: 14 },
    name: { fontSize: 15, fontWeight: '700', color: NAVY, marginBottom: 4 },
    nameTaken: { textDecorationLine: 'line-through', color: SLATE },
    meta: { fontSize: 13, color: SLATE },
    btn: {
        backgroundColor: MINT,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 12,
        marginRight: 14,
    },
    btnDone: { backgroundColor: '#E5F9F5' },
    btnText: { fontSize: 13, fontWeight: '700', color: WHITE },
    btnTextDone: { color: MINT },
});

export default MedCard;
