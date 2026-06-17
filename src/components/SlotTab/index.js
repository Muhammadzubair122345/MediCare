import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const MINT = '#00C9A7';
const NAVY = '#0D1B2A';
const SLATE = '#4A6070';
const WHITE = '#FFFFFF';
const BORDER = '#DDE6F0';

const SlotTab = ({ label, isActive, pending, onPress }) => (
    <TouchableOpacity
        style={[styles.tab, isActive && styles.tabActive]}
        onPress={onPress}
        activeOpacity={0.75}
    >
        <Text style={[styles.label, isActive && styles.labelActive]}>
            {label}
        </Text>
        {pending > 0 && (
            <View style={[styles.badge, isActive && styles.badgeActive]}>
                <Text style={[styles.badgeText, isActive && styles.badgeTextActive]}>
                    {pending}
                </Text>
            </View>
        )}
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    tab: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 9,
        borderRadius: 50,
        backgroundColor: WHITE,
        marginRight: 10,
        borderWidth: 1.5,
        borderColor: BORDER,
        gap: 7,
    },
    tabActive: { backgroundColor: MINT, borderColor: MINT },
    label: { fontSize: 13, fontWeight: '600', color: SLATE },
    labelActive: { color: WHITE },
    badge: {
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#EEF4FF',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    badgeActive: { backgroundColor: 'rgba(255,255,255,0.30)' },
    badgeText: { fontSize: 10, fontWeight: '700', color: NAVY },
    badgeTextActive: { color: WHITE },
});

export default SlotTab;
